import { existsSync, statSync, readFileSync, writeFileSync, unlinkSync, mkdirSync, openSync } from "node:fs";
import { spawn } from "node:child_process";
import { resolve, join } from "node:path";
import express, { type Request, type Response, type NextFunction } from "express";
import type { MirrorStore } from "./mirror-store.js";

export const LOCAL_MIRROR_PATH = "/local-mirror";

function isDirectLoopback(req: Request): boolean {
  const remote = req.socket.remoteAddress || "";
  const isLoopback = remote === "127.0.0.1" || remote === "::1" || remote === "::ffff:127.0.0.1";
  if (!isLoopback) return false;
  // Block any request proxied from Cloudflare Tunnel / CF Pages
  if (
    req.header("cf-connecting-ip")
    || req.header("cf-ray")
    || req.header("x-forwarded-for")
    || req.header("x-forwarded-host")
  ) {
    return false;
  }
  return true;
}

export function createLocalMirrorRouter(store: MirrorStore): express.Router {
  const router = express.Router();

  router.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    if (!isDirectLoopback(req)) {
      res.status(403).json({ ok: false, error: "Loopback access only" });
      return;
    }
    next();
  });

  router.get("/conversations", (req: Request, res: Response) => {
    const limit = Number(req.query.limit ?? 50);
    res.json({
      ok: true,
      activeConvId: store.getActiveConvId() ?? null,
      conversations: store.listConversations(Number.isFinite(limit) ? limit : 50),
    });
  });

  router.get("/conversations/:id", (req: Request, res: Response) => {
    const id = String(req.params.id || "");
    const data = store.getConversation(id);
    if (!data) {
      res.status(404).json({ ok: false, error: "Not found" });
      return;
    }
    res.json({ ok: true, ...data });
  });

  router.delete("/conversations/:id", (req: Request, res: Response) => {
    const id = String(req.params.id || "");
    const deleted = store.deleteConversation(id);
    res.json({ ok: true, deleted });
  });

  router.post("/conversations/:id/lock", (req: Request, res: Response) => {
    const id = String(req.params.id || "");
    const locked = Boolean((req.body as { locked?: unknown } | undefined)?.locked);
    const updated = store.setInputLocked(id, locked);
    if (!updated) {
      res.status(404).json({ ok: false, error: "Not found" });
      return;
    }
    res.json({ ok: true, conversation: updated });
  });

  router.post("/sync-native", (_req: Request, res: Response) => {
    try {
      const results = store.syncAllToNativeDb();
      res.json({ ok: true, results });
    } catch (e) {
      res.status(500).json({ ok: false, error: String(e) });
    }
  });

  router.post("/control/:action", (req: Request, res: Response) => {
    const action = String(req.params.action || "");
    const scriptMap: Record<string, string> = {
      restart: "restart-space",
      "start-mcp": "start-mcp",
    };
    const scriptName = scriptMap[action];
    if (!scriptName) {
      res.status(400).json({ ok: false, error: "Unsupported action" });
      return;
    }
    const homeDir = process.env.HOME || "/data/user/0/com.agy/files";
    const scriptPath = join(homeDir, scriptName);
    const bashBin = join(homeDir, "usr/bin/bash");
    if (!existsSync(scriptPath)) {
      res.status(404).json({ ok: false, error: `Script not found: ${scriptPath}` });
      return;
    }
    const logDir = join(homeDir, ".local/share/devspace/logs");
    const logFile = join(logDir, "ui-ctl.log");
    try {
      mkdirSync(logDir, { recursive: true });
      const outFd = openSync(logFile, "a");
      const currentPid = process.pid;
      res.json({ ok: true, action, previousPid: currentPid, logFile });
      setTimeout(() => {
        try {
          const child = spawn(existsSync(bashBin) ? bashBin : "/system/bin/sh", [scriptPath], {
            cwd: homeDir,
            env: {
              ...process.env,
              HOME: homeDir,
              PATH: `${join(homeDir, "usr/bin")}:${process.env.PATH || ""}`,
            },
            detached: true,
            stdio: ["ignore", outFd, outFd],
          });
          child.unref();
        } catch {
          // ignore detached spawn errors after response sent
        }
      }, 120);
    } catch (e) {
      res.status(500).json({ ok: false, error: String(e) });
    }
  });

  router.get("/file", (req: Request, res: Response) => {
    const rawPath = String(req.query.path || "").trim();
    if (!rawPath) {
      res.status(400).json({ ok: false, error: "Missing path" });
      return;
    }
    const abs = resolve(rawPath);
    const allowed = abs.startsWith("/data/user/0/com.agy/files/") || abs.startsWith("/sdcard/") || abs.startsWith("/storage/emulated/0/");
    if (!allowed) {
      res.status(403).json({ ok: false, error: "Forbidden path" });
      return;
    }
    if (!existsSync(abs) && existsSync(abs + ".b64")) {
      try {
        const b64 = readFileSync(abs + ".b64", "utf8").trim();
        writeFileSync(abs, Buffer.from(b64, "base64"));
        unlinkSync(abs + ".b64");
      } catch {
        // ignore decode error
      }
    }
    if (!existsSync(abs) || !statSync(abs).isFile()) {
      res.status(404).json({ ok: false, error: "File not found" });
      return;
    }
    res.sendFile(abs, { dotfiles: "allow" });
  });

  router.get("/stream", (req: Request, res: Response) => {
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const send = (payload: unknown) => {
      try {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      } catch {
        // ignore
      }
    };

    send({ type: "hello", activeConvId: store.getActiveConvId() ?? null });

    const unsubscribe = store.subscribe((payload) => {
      send(payload);
    });

    const heartbeat = setInterval(() => {
      try {
        res.write(": ping\n\n");
      } catch {
        // ignore
      }
    }, 20_000);

    req.on("close", () => {
      clearInterval(heartbeat);
      unsubscribe();
    });
  });

  return router;
}
