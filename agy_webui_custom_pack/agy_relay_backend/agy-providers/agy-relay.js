#!/data/user/0/com.agyru.t2/files/runtime/bin/node
"use strict";

/**
 * Antigravity Local Multi-Provider Relay (v2.0)
 * - Listens on 127.0.0.1:48159 (auto-takeover on EADDRINUSE so cold restarts/sidecars never collide)
 * - Routes `__agyr__<connId>__<realModel>` to the exact connection & API key in providers.json
 * - Auto-prefers native OpenAI `/v1/chat/completions` when dual-stack upstream supports it (fixes AMD
 *   Anthropic tool hangs/thinking errors) with seamless fallback to Eta-compatible Anthropic `/v1/messages`
 * - Normalizes `delta.reasoning` / `message.reasoning` -> `reasoning_content` (and strips null placeholders)
 *   so liblanguage_server.so renders Thought Process chains reliably
 * - Clamps/remaps `reasoning_effort` per model capabilities and parses server "Supported types" errors
 * - Intercepts HTTP 200 SSE `event: error` before committing response headers, with 429/5xx exponential backoff
 */

const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const HOST = "127.0.0.1";
const PORT = parseInt(process.env.AGY_RELAY_PORT || "48159", 10);
const HOME_DIR = process.env.HOME || "/data/user/0/com.agyru.t2/files";
const PROVIDERS_FILE = path.join(HOME_DIR, "agy-providers", "providers.json");
const PID_FILE = path.join(HOME_DIR, "agy-providers", "agy-relay.pid");
const LOG_FILE = path.join(HOME_DIR, "logs", "relay.log");
const ROUTE_RE = /^__agyr__([a-zA-Z0-9_-]+)__(.+)$/;

const MAX_RETRIES = 5;
const RETRY_BASE_MS = parseInt(process.env.AGY_RELAY_RETRY_BASE_MS || "1000", 10);
// 429 / 并发限流持续等待参数：基础 5 秒，最高每 30 秒重试一次（带随机抖动），默认一直尝试直到成功或客户端断开
const RATE_LIMIT_WAIT_BASE_MS = parseInt(process.env.AGY_RELAY_429_BASE_MS || "5000", 10);
const RATE_LIMIT_WAIT_MAX_MS = parseInt(process.env.AGY_RELAY_429_MAX_MS || "30000", 10);
const RATE_LIMIT_MAX_WAIT_MS = parseInt(process.env.AGY_RELAY_429_MAX_WAIT_MS || "0", 10);
const RETRYABLE_HTTP = new Set([408, 429, 500, 502, 503, 504, 524, 529]);
const CAPACITY_HTTP = new Set([429, 529]);
const TRANSIENT_ERR_CODES = new Set([
  "rate_limit_exceeded",
  "rate_limit_error",
  "model_concurrency_rate_limit_exceeded",
  "overloaded_error",
  "server_error",
  "api_error",
  "internal_error",
  "provider_unavailable",
  "service_unavailable",
  "stream_error",
  "empty_stream",
]);
const RATE_LIMIT_ERR_CODES = new Set([
  "rate_limit_exceeded",
  "rate_limit_error",
  "model_concurrency_rate_limit_exceeded",
  "overloaded_error",
  "429",
  "529",
]);
const PERMANENT_KEYWORDS = [
  "insufficient_quota",
  "quota_exceeded",
  "quota exceeded",
  "out of budget",
  "billing_error",
  "usage_limit_reached",
  "usage limit",
];

const EFFORT_RANK = ["none", "off", "disabled", "minimal", "low", "medium", "high", "xhigh", "max", "auto"];
const KNOWN_EFFORT_WORDS = new Set(EFFORT_RANK.concat(["enabled", "default"]));
const ANTHROPIC_BUDGET = {
  minimal: 1024,
  low: 2048,
  medium: 4096,
  high: 8192,
  xhigh: 16384,
  max: 32768,
};
const TOP_LEVEL_COMBINATORS = ["oneOf", "anyOf", "allOf"];

// Per-connection/model learned runtime capabilities
const thinkingModeCache = new Map();     // connId::model -> "adaptive" | "budget"
const dualStackCache = new Map();        // connId -> "openai" | "anthropic"
const supportedEffortsCache = new Map(); // connId::model -> string[]

function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}\n`;
  try { process.stdout.write(line); } catch (_) {}
  try {
    fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true });
    fs.appendFileSync(LOG_FILE, line);
  } catch (_) {}
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sleepAbortable(ms, isAborted) {
  if (typeof isAborted !== "function") return sleep(ms).then(() => true);
  if (isAborted()) return Promise.resolve(false);
  return new Promise((resolve) => {
    const end = Date.now() + ms;
    const step = () => {
      if (isAborted()) return resolve(false);
      const rem = end - Date.now();
      if (rem <= 0) return resolve(true);
      setTimeout(step, Math.min(rem, 400));
    };
    setTimeout(step, Math.min(ms, 400));
  });
}

function readProviders() {
  try {
    const raw = fs.readFileSync(PROVIDERS_FILE, "utf8");
    const cfg = JSON.parse(raw);
    return Array.isArray(cfg.connections) ? cfg : { connections: [] };
  } catch (e) {
    return { connections: [] };
  }
}

function findConnection(connId) {
  const cfg = readProviders();
  return cfg.connections.find((c) => c && c.id === connId && c.id !== "__agy_relay__") || null;
}

function normalizeEffortList(efforts) {
  if (!Array.isArray(efforts)) return [];
  const rankMap = new Map(EFFORT_RANK.map((x, idx) => [x, idx]));
  return Array.from(new Set(efforts.map((x) => String(x || "").trim().toLowerCase()).filter(Boolean)))
    .sort((a, b) => (rankMap.has(a) ? rankMap.get(a) : 99) - (rankMap.has(b) ? rankMap.get(b) : 99));
}

function persistLearnedEfforts(connId, realModel, efforts) {
  if (!connId || !realModel || !Array.isArray(efforts) || !efforts.length) return;
  try {
    const cfg = readProviders();
    const conn = cfg.connections.find((c) => c && c.id === connId && c.id !== "__agy_relay__");
    if (!conn) return;
    const norm = normalizeEffortList(efforts);
    if (!norm.length) return;
    conn.modelMeta = conn.modelMeta || {};
    conn.modelMeta[realModel] = conn.modelMeta[realModel] || {};
    const prev = conn.modelMeta[realModel].efforts;
    if (Array.isArray(prev) && prev.length === norm.length && prev.every((v, i) => v === norm[i])) {
      return;
    }
    conn.modelMeta[realModel].efforts = norm;
    const tmp = `${PROVIDERS_FILE}.tmp.${process.pid}`;
    fs.writeFileSync(tmp, JSON.stringify(cfg, null, 2));
    fs.renameSync(tmp, PROVIDERS_FILE);
    log(`learned efforts for ${realModel}: [${norm.join(", ")}]`);
  } catch (e) {
    log(`persistLearnedEfforts failed: ${e && e.message ? e.message : e}`);
  }
}

function trimBaseUrl(base, type) {
  let u = String(base || "").trim().replace(/\/+$/, "");
  u = u.replace(/\/responses$/, "").replace(/\/chat\/completions$/, "");
  if (type === "anthropic") {
    u = u.replace(/\/v1$/, "");
    return u || "https://api.anthropic.com";
  }
  if (type === "gemini") {
    return u || "https://generativelanguage.googleapis.com/v1beta";
  }
  if (!u) return "https://api.openai.com/v1";
  if (!/\/v\d+(?:alpha|beta)?$/i.test(u)) u += "/v1";
  return u;
}

function applyCustomHeaders(headers, custom) {
  if (!custom || typeof custom !== "object") return;
  for (const [k, v] of Object.entries(custom)) {
    if (k && v != null && String(v).trim() !== "") {
      headers[k] = String(v);
    }
  }
}

function corsHeaders(extra) {
  return Object.assign(
    {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, x-api-key, anthropic-version",
    },
    extra || {}
  );
}

function writeJson(res, status, obj) {
  const body = Buffer.from(JSON.stringify(obj), "utf8");
  res.writeHead(
    status,
    corsHeaders({
      "Content-Type": "application/json; charset=utf-8",
      "Content-Length": body.length,
      "Connection": "close",
    })
  );
  res.end(body);
}

function writeErr(res, status, message) {
  writeJson(res, status, { error: { message: `agy-relay: ${message}` } });
}

function openAIChunk(model, delta, finishReason) {
  return JSON.stringify({
    id: "chatcmpl-agyrelay",
    object: "chat.completion.chunk",
    model,
    choices: [
      {
        index: 0,
        delta: delta || {},
        finish_reason: finishReason === undefined ? null : finishReason,
      },
    ],
  });
}

function openAIResp(model, content, reasoningContent, toolCalls, finishReason) {
  const msg = { role: "assistant", content: content || null };
  if (reasoningContent) msg.reasoning_content = reasoningContent;
  if (toolCalls && toolCalls.length) msg.tool_calls = toolCalls;
  if (msg.content === null && !toolCalls?.length) msg.content = "";
  return {
    id: "chatcmpl-agyrelay",
    object: "chat.completion",
    model,
    choices: [
      {
        index: 0,
        message: msg,
        finish_reason: finishReason || "stop",
      },
    ],
  };
}

function isPermanentErrorText(text) {
  const low = String(text || "").toLowerCase();
  return PERMANENT_KEYWORDS.some((kw) => low.includes(kw));
}

function isRateLimitErrorObj(errObj) {
  if (!errObj || typeof errObj !== "object") return false;
  const inner = errObj.detail && errObj.detail.error ? errObj.detail.error : errObj;
  const msg = String(inner.message || errObj.message || "");
  if (isPermanentErrorText(msg)) return false;
  const codes = [inner.type, inner.code, inner.status, errObj.type, errObj.code, errObj.status]
    .filter(Boolean)
    .map((c) => String(c).toLowerCase());
  if (codes.some((c) => RATE_LIMIT_ERR_CODES.has(c))) return true;
  return /rate[\s_-]?limit|too many requests|at capacity|model_concurrency|overloaded/i.test(msg);
}

function isRetryableErrorObj(errObj) {
  if (!errObj || typeof errObj !== "object") return false;
  if (isRateLimitErrorObj(errObj)) return true;
  const inner = errObj.detail && errObj.detail.error ? errObj.detail.error : errObj;
  const msg = String(inner.message || errObj.message || "");
  if (isPermanentErrorText(msg)) return false;
  if (/aborted|econnreset|socket hang up|etimedout|premature close/i.test(msg)) return true;
  const codes = [inner.type, inner.code, inner.status, errObj.type, errObj.code, errObj.status]
    .filter(Boolean)
    .map(String);
  return codes.some((c) => TRANSIENT_ERR_CODES.has(c) || RETRYABLE_HTTP.has(Number(c)));
}

function parseRetryAfterMs(res) {
  const raw = res && res.headers && (res.headers["retry-after"] || res.headers["Retry-After"]);
  if (!raw) return 0;
  const s = String(raw).trim();
  const sec = Number(s);
  if (Number.isFinite(sec) && sec > 0) {
    return Math.min(Math.max(sec * 1000, RATE_LIMIT_WAIT_BASE_MS), 60000);
  }
  const at = Date.parse(s);
  if (!Number.isNaN(at)) {
    const diff = at - Date.now();
    if (diff > 0) return Math.min(Math.max(diff, RATE_LIMIT_WAIT_BASE_MS), 60000);
  }
  return 0;
}

function computeRateLimitDelay(attempt, res) {
  const ra = parseRetryAfterMs(res);
  if (ra > 0) {
    return Math.round(ra * (0.9 + Math.random() * 0.2));
  }
  const exp = Math.min(RATE_LIMIT_WAIT_MAX_MS, Math.round(RATE_LIMIT_WAIT_BASE_MS * Math.pow(1.6, Math.max(0, attempt - 1))));
  const jittered = Math.round(exp * (0.85 + Math.random() * 0.3));
  return Math.max(RATE_LIMIT_WAIT_BASE_MS, Math.min(jittered, RATE_LIMIT_WAIT_MAX_MS + 5000));
}

function upstreamRequest(targetUrl, method, headers, bodyStr, timeoutMs) {
  return new Promise((resolve, reject) => {
    const u = new URL(targetUrl);
    const mod = u.protocol === "http:" ? http : https;
    const req = mod.request(
      {
        protocol: u.protocol,
        hostname: u.hostname,
        port: u.port || (u.protocol === "http:" ? 80 : 443),
        path: u.pathname + u.search,
        method,
        headers,
        agent: false,
        timeout: timeoutMs || 300000,
      },
      (upRes) => resolve(upRes)
    );
    req.on("timeout", () => {
      req.destroy(new Error("upstream timeout"));
    });
    req.on("error", reject);
    if (bodyStr != null) req.write(bodyStr);
    req.end();
  });
}

function readStreamAll(stream) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    stream.on("data", (c) => chunks.push(c));
    stream.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    stream.on("error", reject);
  });
}

async function requestWithRetry(targetUrl, method, headers, bodyStr, label, opts) {
  const options = opts || {};
  const isAborted = typeof options.isAborted === "function" ? options.isAborted : null;
  let attempt = 0;
  let capacityAttempt = 0;
  let capacitySince = 0;
  while (true) {
    if (isAborted && isAborted()) {
      return { upRes: null, status: 499, errText: "client aborted", aborted: true };
    }
    try {
      const upRes = await upstreamRequest(targetUrl, method, headers, bodyStr);
      const status = upRes.statusCode || 502;
      if (CAPACITY_HTTP.has(status)) {
        const errText = await readStreamAll(upRes);
        if (isPermanentErrorText(errText)) {
          return { upRes: null, status, errText };
        }
        // 若存在备用连接且还没进入 SSE keepalive 提交，前 2 次快速试探失败后允许切到备用节点
        if (options.allowFastFailover && capacityAttempt >= 1) {
          return { upRes: null, status, errText };
        }
        const now = Date.now();
        if (!capacitySince) capacitySince = now;
        const elapsed = now - capacitySince;
        if (RATE_LIMIT_MAX_WAIT_MS > 0 && elapsed >= RATE_LIMIT_MAX_WAIT_MS) {
          return { upRes: null, status, errText };
        }
        if (typeof options.onRateLimitWait === "function") {
          options.onRateLimitWait();
        }
        capacityAttempt += 1;
        const delay = computeRateLimitDelay(capacityAttempt, upRes);
        if (capacityAttempt <= 5 || capacityAttempt % 3 === 0) {
          log(`${label} HTTP ${status} capacity wait #${capacityAttempt} (${Math.round(elapsed / 1000)}s elapsed); retry in ${delay}ms`);
        }
        const ok = await sleepAbortable(delay, isAborted);
        if (!ok) {
          log(`${label} HTTP ${status} wait cancelled (client disconnected)`);
          return { upRes: null, status: 499, errText: "client aborted", aborted: true };
        }
        continue;
      }
      if (!RETRYABLE_HTTP.has(status) || attempt >= MAX_RETRIES) {
        return { upRes, status, errText: null };
      }
      const errText = await readStreamAll(upRes);
      if (isPermanentErrorText(errText)) {
        return { upRes: null, status, errText };
      }
      attempt += 1;
      const delay = RETRY_BASE_MS * Math.pow(2, attempt - 1);
      log(`${label} transient HTTP ${status}; retry ${attempt}/${MAX_RETRIES} in ${delay}ms`);
      const ok = await sleepAbortable(delay, isAborted);
      if (!ok) {
        return { upRes: null, status: 499, errText: "client aborted", aborted: true };
      }
    } catch (err) {
      if (isAborted && isAborted()) {
        return { upRes: null, status: 499, errText: "client aborted", aborted: true };
      }
      if (attempt >= MAX_RETRIES) throw err;
      attempt += 1;
      const delay = RETRY_BASE_MS * Math.pow(2, attempt - 1);
      log(`${label} transport error (${err.message}); retry ${attempt}/${MAX_RETRIES} in ${delay}ms`);
      const ok = await sleepAbortable(delay, isAborted);
      if (!ok) {
        return { upRes: null, status: 499, errText: "client aborted", aborted: true };
      }
    }
  }
}

function sanitizeInputSchema(parameters) {
  if (!parameters || typeof parameters !== "object") {
    return { type: "object", properties: {} };
  }
  let hasCombinator = false;
  for (const k of TOP_LEVEL_COMBINATORS) {
    if (Object.prototype.hasOwnProperty.call(parameters, k)) {
      hasCombinator = true;
      break;
    }
  }
  if (!hasCombinator) return parameters;
  const copy = Object.assign({}, parameters);
  for (const k of TOP_LEVEL_COMBINATORS) delete copy[k];
  return copy;
}

function sanitizeOpenAITools(tools) {
  if (!Array.isArray(tools) || !tools.length) return undefined;
  return tools.map((t) => {
    if (!t || typeof t !== "object") return t;
    if (t.type === "function" && t.function && t.function.parameters) {
      return Object.assign({}, t, {
        function: Object.assign({}, t.function, {
          parameters: sanitizeInputSchema(t.function.parameters),
        }),
      });
    }
    return t;
  });
}

/**
 * Repairs OpenAI chat history before forwarding upstream:
 * - Backfills missing `role: "tool"` messages for any pending `assistant.tool_calls[].id`
 *   (e.g. failed/cancelled/interrupted steps or cross-model handoffs) so upstream never throws 400.
 * - Drops orphan/duplicate `role: "tool"` entries that have no matching `assistant.tool_calls`.
 */
function sanitizeOpenAIMessages(messages) {
  if (!Array.isArray(messages)) return { messages: [], backfilled: 0, droppedOrphans: 0 };
  const out = [];
  let pendingIds = [];
  const pendingSet = new Set();
  const answeredInTurn = new Set();
  let backfilled = 0;
  let droppedOrphans = 0;

  const flushPending = () => {
    if (!pendingIds.length) return;
    for (const id of pendingIds) {
      if (!answeredInTurn.has(id)) {
        out.push({
          role: "tool",
          tool_call_id: id,
          content: "[Tool execution failed, was cancelled, or produced no output]",
        });
        backfilled += 1;
      }
    }
    pendingIds = [];
    pendingSet.clear();
    answeredInTurn.clear();
  };

  for (let i = 0; i < messages.length; i++) {
    const m = messages[i];
    if (!m || typeof m !== "object") continue;

    if (m.role === "tool") {
      const tid = m.tool_call_id ? String(m.tool_call_id) : "";
      if (tid && pendingSet.has(tid) && !answeredInTurn.has(tid)) {
        answeredInTurn.add(tid);
        const textContent =
          typeof m.content === "string"
            ? m.content
            : Array.isArray(m.content)
            ? m.content.map((p) => (p && typeof p.text === "string" ? p.text : JSON.stringify(p))).join("\n")
            : m.content == null
            ? ""
            : String(m.content);
        out.push(Object.assign({}, m, { tool_call_id: tid, content: textContent }));
      } else {
        droppedOrphans += 1;
      }
      continue;
    }

    // Any non-tool role closes any preceding pending assistant.tool_calls block
    flushPending();

    if (m.role === "assistant") {
      const copy = Object.assign({}, m);
      if (Array.isArray(copy.tool_calls)) {
        const cleanCalls = [];
        for (let j = 0; j < copy.tool_calls.length; j++) {
          const tc = copy.tool_calls[j];
          if (!tc || typeof tc !== "object") continue;
          const fn = tc.function && typeof tc.function === "object" ? tc.function : null;
          if (!fn || !fn.name) continue;
          const id = tc.id ? String(tc.id) : `call_fix_${i}_${j}`;
          const argsStr =
            typeof fn.arguments === "string"
              ? fn.arguments
              : fn.arguments == null
              ? "{}"
              : JSON.stringify(fn.arguments);
          cleanCalls.push({
            id,
            type: "function",
            function: { name: String(fn.name), arguments: argsStr },
          });
          if (!pendingSet.has(id)) {
            pendingSet.add(id);
            pendingIds.push(id);
          }
        }
        if (cleanCalls.length) {
          copy.tool_calls = cleanCalls;
          if (copy.content === undefined) copy.content = "";
        } else {
          delete copy.tool_calls;
        }
      }
      out.push(copy);
      continue;
    }

    out.push(m);
  }

  flushPending();
  return { messages: out, backfilled, droppedOrphans };
}

function resolveEffort(conn, realModel, reqBody) {
  if (reqBody && typeof reqBody.reasoning_effort === "string" && reqBody.reasoning_effort) {
    return reqBody.reasoning_effort.toLowerCase();
  }
  const custom = conn && conn.customEffort && conn.customEffort[realModel];
  if (typeof custom === "string" && custom) return custom.toLowerCase();
  const meta = (conn && conn.modelMeta && conn.modelMeta[realModel]) || {};
  return typeof meta.effort === "string" && meta.effort ? meta.effort.toLowerCase() : null;
}

function mapToSupportedEffort(desired, supportedList) {
  if (!desired) return desired;
  const d = String(desired).toLowerCase();
  if (d === "off" || d === "none" || d === "disabled") {
    if (Array.isArray(supportedList) && supportedList.length) {
      const norm = supportedList.map((s) => String(s).toLowerCase());
      if (norm.includes(d)) return d;
      if (norm.includes("none")) return "none";
      if (norm.includes("off")) return "off";
      if (norm.includes("disabled")) return "disabled";
    }
    return d === "disabled" ? "disabled" : (d === "off" ? "off" : "none");
  }
  if (!Array.isArray(supportedList) || !supportedList.length) return d;
  const norm = supportedList.map((s) => String(s).toLowerCase()).filter(Boolean);
  if (!norm.length) return d;
  if (norm.includes(d)) return d;
  const pool = norm.filter((c) => c !== "none" && c !== "off" && c !== "disabled");
  const candidates = pool.length ? pool : norm;
  const dIdx = EFFORT_RANK.indexOf(d);
  if (dIdx < 0) return candidates[0];
  let best = candidates[0];
  let bestDist = 999;
  for (const candidate of candidates) {
    const cIdx = EFFORT_RANK.indexOf(candidate);
    const dist = cIdx < 0 ? 100 : Math.abs(cIdx - dIdx);
    if (dist < bestDist || (dist === bestDist && cIdx > EFFORT_RANK.indexOf(best))) {
      bestDist = dist;
      best = candidate;
    }
  }
  return best;
}

function parseSupportedEffortsFromError(text) {
  const s = String(text || "");
  if (!s) return null;

  // 1) 优先从结构化 JSON（如 ZodError issues[].options / enum / allowed_values）提取
  if (s.trim().startsWith("{") || s.trim().startsWith("[")) {
    try {
      const obj = JSON.parse(s);
      const found = [];
      const OPTION_KEYS = new Set([
        "options", "enum", "allowed_values", "supported_values",
        "supported_efforts", "valid_values", "reasoning_efforts", "effort_levels",
      ]);
      const visit = (node, depth) => {
        if (!node || typeof node !== "object" || depth > 8) return;
        if (Array.isArray(node)) {
          for (const it of node) visit(it, depth + 1);
          return;
        }
        for (const k of Object.keys(node)) {
          const val = node[k];
          if (OPTION_KEYS.has(k) && Array.isArray(val)) {
            const strs = val
              .map((x) => String(x == null ? "" : x).trim().toLowerCase())
              .filter((x) => /^[a-z0-9_-]{1,24}$/.test(x));
            if (strs.some((x) => KNOWN_EFFORT_WORDS.has(x))) {
              for (const x of strs) found.push(x);
            }
          } else if (val && typeof val === "object") {
            visit(val, depth + 1);
          }
        }
      };
      visit(obj, 0);
      const norm = normalizeEffortList(found);
      if (norm.length) return norm;
    } catch (_) {}
  }

  // 2) 从常见英文错误提示文本中解析
  const patterns = [
    /supported\s+(?:types|values|efforts|levels)\s*(?:are|is|:)\s*([^."}\]\n]+)/i,
    /(?:valid|allowed|accepted|available)\s+(?:reasoning[_\s]*)?(?:efforts?|values?|types?|levels?)\s*(?:are|is|:)\s*([^."}\]\n]+)/i,
    /must\s+be\s+one\s+of\s*[:\[]?\s*([^."}\]\n]+)/i,
    /Expected\s+((?:['"`][a-z0-9_-]+['"`]\s*\|\s*)+['"`][a-z0-9_-]+['"`])/i,
  ];
  let rawList = null;
  for (const re of patterns) {
    const m = re.exec(s);
    if (m && m[1]) {
      rawList = m[1]
        .replace(/\([^)]*\)/g, "")
        .replace(/['"`\[\]]/g, "")
        .replace(/\b(?:and|or)\b/gi, ",")
        .split(/[|,;\s]+/);
      break;
    }
  }
  if (!rawList) return null;
  const filtered = rawList
    .map((x) => x.trim().toLowerCase())
    .filter((x) => x && /^[a-z0-9_-]{1,24}$/.test(x) && (KNOWN_EFFORT_WORDS.has(x) || rawList.some((r) => KNOWN_EFFORT_WORDS.has(r.trim().toLowerCase()))));
  const norm = normalizeEffortList(filtered);
  return norm.length ? norm : null;
}

function parseXmlScalar(raw) {
  const v = String(raw || "").trim();
  if (v === "true") return true;
  if (v === "false") return false;
  if (/^-?\d+(\.\d+)?$/.test(v) && v.length < 16) return Number(v);
  if ((v.startsWith("{") && v.endsWith("}")) || (v.startsWith("[") && v.endsWith("]"))) {
    try { return JSON.parse(v); } catch (_) {}
  }
  return raw.replace(/^\r?\n|\r?\n$/g, "");
}

function parseTextToolCallPayload(rawBody) {
  const txt = String(rawBody || "").trim();
  if (!txt) return null;
  if (txt.startsWith("{")) {
    try {
      const obj = JSON.parse(txt);
      const name = obj.name || (obj.function && obj.function.name);
      if (name) {
        const rawArgs = obj.arguments !== undefined ? obj.arguments : (obj.parameters !== undefined ? obj.parameters : (obj.input || {}));
        const argStr = typeof rawArgs === "string" ? rawArgs : JSON.stringify(rawArgs);
        return { name: String(name), arguments: argStr };
      }
    } catch (_) {}
  }
  const fnMatch = /<function\s*=\s*([^\s>]+)\s*>([\s\S]*?)<\/function>/i.exec(txt);
  if (fnMatch) {
    const name = fnMatch[1].trim();
    const inner = fnMatch[2];
    const args = {};
    const paramRe = /<parameter\s*=\s*([^\s>]+)\s*>([\s\S]*?)<\/parameter>/gi;
    let pm;
    while ((pm = paramRe.exec(inner)) !== null) {
      args[pm[1].trim()] = parseXmlScalar(pm[2]);
    }
    return { name, arguments: JSON.stringify(args) };
  }
  return null;
}

/**
 * Incremental streaming extractor that promotes inline `<think>/<thought>` blocks into
 * `reasoning_content` and inline `<tool_call>` XML/JSON blocks into native OpenAI `tool_calls`.
 */
function createContentTagExtractor() {
  const TAGS = [
    { open: "<think>", close: "</think>", kind: "think" },
    { open: "<thought>", close: "</thought>", kind: "think" },
    { open: "<tool_call>", close: "</tool_call>", kind: "tool" },
  ];
  const MAX_PREFIX = 12;
  let buf = "";
  let mode = "text"; // "text" | "think" | "tool"
  let activeClose = "";

  const tailPrefixLen = (str, candidates) => {
    const low = str.toLowerCase();
    let maxKeep = 0;
    for (const c of candidates) {
      const lim = Math.min(c.length - 1, low.length);
      for (let len = 1; len <= lim; len++) {
        if (c.startsWith(low.slice(low.length - len))) {
          if (len > maxKeep) maxKeep = len;
        }
      }
    }
    return Math.min(maxKeep, MAX_PREFIX);
  };

  const step = (isFlush) => {
    let content = "";
    let reasoning = "";
    const toolCalls = [];

    while (buf.length > 0) {
      if (mode === "text") {
        let bestIdx = -1;
        let bestTag = null;
        const low = buf.toLowerCase();
        for (const t of TAGS) {
          const idx = low.indexOf(t.open);
          if (idx >= 0 && (bestIdx < 0 || idx < bestIdx)) {
            bestIdx = idx;
            bestTag = t;
          }
        }
        if (bestIdx >= 0) {
          content += buf.slice(0, bestIdx);
          buf = buf.slice(bestIdx + bestTag.open.length);
          mode = bestTag.kind;
          activeClose = bestTag.close;
          continue;
        }
        const hold = isFlush ? 0 : tailPrefixLen(buf, TAGS.map((t) => t.open));
        const emitLen = buf.length - hold;
        if (emitLen > 0) {
          content += buf.slice(0, emitLen);
          buf = buf.slice(emitLen);
        }
        break;
      }

      // inside "think" or "tool"
      const low = buf.toLowerCase();
      const closeIdx = low.indexOf(activeClose);
      if (closeIdx >= 0) {
        const inner = buf.slice(0, closeIdx);
        buf = buf.slice(closeIdx + activeClose.length);
        if (mode === "think") {
          reasoning += inner;
        } else {
          const parsed = parseTextToolCallPayload(inner);
          if (parsed) toolCalls.push(parsed);
          else content += `<tool_call>${inner}</tool_call>`;
        }
        mode = "text";
        activeClose = "";
        continue;
      }

      if (mode === "think") {
        const hold = isFlush ? 0 : tailPrefixLen(buf, [activeClose]);
        const emitLen = buf.length - hold;
        if (emitLen > 0) {
          reasoning += buf.slice(0, emitLen);
          buf = buf.slice(emitLen);
        }
        break;
      } else {
        // mode === "tool": wait for </tool_call> unless flushing
        if (isFlush) {
          const parsed = parseTextToolCallPayload(buf);
          if (parsed) toolCalls.push(parsed);
          else content += `<tool_call>${buf}`;
          buf = "";
        }
        break;
      }
    }

    return { content, reasoning, toolCalls };
  };

  return {
    push(chunkText) {
      if (!chunkText) return { content: "", reasoning: "", toolCalls: [] };
      buf += String(chunkText);
      return step(false);
    },
    flush() {
      return step(true);
    },
  };
}

function normalizeOpenAIDelta(delta) {
  if (!delta || typeof delta !== "object") return delta;
  const out = Object.assign({}, delta);
  // Promote `reasoning` / `reasoning_text` / `thinking` to `reasoning_content`
  if (typeof out.reasoning_content !== "string" || out.reasoning_content === "") {
    const r =
      typeof out.reasoning === "string" && out.reasoning
        ? out.reasoning
        : typeof out.reasoning_text === "string" && out.reasoning_text
        ? out.reasoning_text
        : typeof out.thinking === "string" && out.thinking
        ? out.thinking
        : null;
    if (r !== null) {
      out.reasoning_content = r;
    } else if (out.reasoning_content === null) {
      delete out.reasoning_content;
    }
  }
  delete out.reasoning;
  delete out.reasoning_text;
  delete out.thinking;
  if (out.content === null) delete out.content;

  if (Array.isArray(out.tool_calls)) {
    out.tool_calls = out.tool_calls.map((tc, i) => {
      if (!tc || typeof tc !== "object") return tc;
      const cleanTc = Object.assign({}, tc);
      if (typeof cleanTc.index !== "number") cleanTc.index = i;
      if (cleanTc.id == null || cleanTc.id === "") delete cleanTc.id;
      if (cleanTc.type == null || cleanTc.type === "") delete cleanTc.type;
      if (cleanTc.id && !cleanTc.type) cleanTc.type = "function";
      if (cleanTc.function && typeof cleanTc.function === "object") {
        const fn = Object.assign({}, cleanTc.function);
        if (fn.name == null || fn.name === "") delete fn.name;
        if (fn.arguments == null) fn.arguments = "";
        cleanTc.function = fn;
      }
      return cleanTc;
    });
  }
  return out;
}

function normalizeOpenAIChunkObj(obj) {
  if (!obj || typeof obj !== "object" || !Array.isArray(obj.choices)) return obj;
  obj.choices = obj.choices.map((ch) => {
    if (!ch || typeof ch !== "object") return ch;
    const copy = Object.assign({}, ch);
    if (copy.finish_reason === "function_call") copy.finish_reason = "tool_calls";
    if (copy.delta) copy.delta = normalizeOpenAIDelta(copy.delta);
    if (copy.message) {
      copy.message = normalizeOpenAIDelta(copy.message);
      if (typeof copy.message.content === "string" && /<(?:think|thought|tool_call)>/i.test(copy.message.content)) {
        const ext = createContentTagExtractor();
        const p1 = ext.push(copy.message.content);
        const p2 = ext.flush();
        const rAll = p1.reasoning + p2.reasoning;
        const cAll = p1.content + p2.content;
        const tAll = p1.toolCalls.concat(p2.toolCalls);
        if (rAll) copy.message.reasoning_content = (copy.message.reasoning_content || "") + rAll;
        copy.message.content = cAll;
        if (tAll.length) {
          copy.message.tool_calls = (copy.message.tool_calls || []).concat(
            tAll.map((tc, idx) => ({
              id: `call_tc_${idx}`,
              type: "function",
              function: { name: tc.name, arguments: tc.arguments },
            }))
          );
          if (copy.finish_reason === "stop" || !copy.finish_reason) copy.finish_reason = "tool_calls";
        }
      }
    }
    return copy;
  });
  return obj;
}

function isPureAnthropicHost(baseUrl, model) {
  const b = String(baseUrl || "").toLowerCase();
  const m = String(model || "").toLowerCase();
  if (b.includes("api.anthropic.com")) return true;
  if (m.startsWith("claude-") && !b.includes("amd.com") && !b.includes("tokenlab")) return true;
  return false;
}

/**
 * Buffers initial SSE lines until the first JSON payload proves non-error.
 * Allows transparent retry/fallback/HTTP error surfacing before committing 200 OK downstream.
 */
function consumeSseStreamWithPrecheck(upRes, callbacks) {
  const { onEarlyError, onCommit, onKeepalive, onPayloadLine, onEnd } = callbacks;
  let buf = "";
  let committed = false;
  let sawRealChunk = false;
  let sawDoneOrFinish = false;
  let settled = false;
  let firstHeaderTimer = null;
  let keepaliveInterval = null;

  const clearTimers = () => {
    if (firstHeaderTimer) { clearTimeout(firstHeaderTimer); firstHeaderTimer = null; }
    if (keepaliveInterval) { clearInterval(keepaliveInterval); keepaliveInterval = null; }
  };

  const commitIfNeeded = () => {
    if (!committed) {
      committed = true;
      if (firstHeaderTimer) { clearTimeout(firstHeaderTimer); firstHeaderTimer = null; }
      onCommit();
    }
  };

  firstHeaderTimer = setTimeout(() => {
    if (settled) return;
    commitIfNeeded();
    if (onKeepalive) onKeepalive();
    if (!keepaliveInterval) {
      keepaliveInterval = setInterval(() => {
        if (!settled && committed && onKeepalive) onKeepalive();
      }, 8000);
    }
  }, 3500);

  const failOrFinish = (reason, errObj) => {
    if (settled) return;
    settled = true;
    clearTimers();
    if (!sawRealChunk) {
      try { upRes.destroy(); } catch (_) {}
      onEarlyError(errObj || { type: "stream_error", message: reason }, committed);
      return;
    }
    onEnd(reason);
  };

  const state = {
    isSettled: () => settled,
    hasRealChunk: () => sawRealChunk,
    markRealChunk: () => { sawRealChunk = true; },
    markFinished: () => { sawDoneOrFinish = true; },
    commit: commitIfNeeded,
    abortWithError: (errObj) => {
      if (settled) return;
      settled = true;
      clearTimers();
      try { upRes.destroy(); } catch (_) {}
      onEarlyError(errObj, committed);
    },
  };

  upRes.setEncoding("utf8");
  upRes.on("data", (chunk) => {
    if (settled) return;
    buf += chunk;
    let idx;
    while (!settled && (idx = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line.startsWith("data:")) continue;
      onPayloadLine(line.slice(5).trim(), state);
    }
  });
  upRes.on("end", () => {
    if (settled) return;
    if (buf.trim().startsWith("data:")) {
      onPayloadLine(buf.trim().slice(5).trim(), state);
    }
    if (settled) return;
    if (!sawRealChunk) {
      failOrFinish("upstream ended SSE stream with no data", {
        type: "empty_stream",
        message: "upstream ended SSE stream with no data",
      });
      return;
    }
    settled = true;
    clearTimers();
    const truncated = !sawDoneOrFinish && !upRes.complete;
    onEnd(truncated ? "upstream closed before completion" : null);
  });
  upRes.on("aborted", () => {
    failOrFinish("aborted", { type: "stream_error", message: "aborted" });
  });
  upRes.on("error", (err) => {
    const msg = err && err.message ? err.message : "upstream stream error";
    failOrFinish(msg, { type: "stream_error", message: msg });
  });
}

function consumeOpenAISseWithPrecheck(upRes, callbacks) {
  const { onEarlyError, onCommit, onKeepalive, onChunkObj, onEnd } = callbacks;
  consumeSseStreamWithPrecheck(upRes, {
    onEarlyError,
    onCommit,
    onKeepalive,
    onEnd,
    onPayloadLine: (dataStr, state) => {
      if (!dataStr) return;
      if (dataStr === "[DONE]") {
        state.markFinished();
        state.commit();
        return;
      }
      let obj;
      try { obj = JSON.parse(dataStr); } catch (_) { return; }
      if (!state.hasRealChunk() && (obj.error || obj.type === "error" || (obj.detail && obj.detail.error))) {
        state.abortWithError(obj.error || (obj.detail && obj.detail.error) || obj);
        return;
      }
      state.markRealChunk();
      if (obj.choices && obj.choices[0] && obj.choices[0].finish_reason) {
        state.markFinished();
      }
      state.commit();
      onChunkObj(obj);
    },
  });
}

const OUTER_KEEPALIVE_MS = parseInt(process.env.AGY_RELAY_OUTER_KEEPALIVE_MS || "15000", 10);

function createSseSession(res, stream) {
  let committed = false;
  let guardTimer = null;
  let guardInterval = null;

  const commit = () => {
    if (committed) return;
    committed = true;
    stopGuard();
    res.writeHead(
      200,
      corsHeaders({
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "close",
      })
    );
    if (typeof res.flushHeaders === "function") res.flushHeaders();
  };

  const stopGuard = () => {
    if (guardTimer) { clearTimeout(guardTimer); guardTimer = null; }
    if (guardInterval) { clearInterval(guardInterval); guardInterval = null; }
  };

  const startGuard = (enabled) => {
    if (!stream || !enabled || committed || guardTimer) return;
    guardTimer = setTimeout(() => {
      guardTimer = null;
      if (committed || res.writableEnded) return;
      commit();
      try { res.write(": keepalive\n\n"); } catch (_) {}
      guardInterval = setInterval(() => {
        if (res.writableEnded) { stopGuard(); return; }
        try { res.write(": keepalive\n\n"); } catch (_) { stopGuard(); }
      }, 8000);
    }, OUTER_KEEPALIVE_MS);
  };

  return {
    isCommitted: () => committed,
    markCommitted: () => { committed = true; stopGuard(); },
    commit,
    startGuard,
    stopGuard,
  };
}

async function handleOpenAI(reqBody, conn, realModel, res, options) {
  const opts = options || {};
  const isAborted = typeof opts.isAborted === "function" ? opts.isAborted : () => !!(res.destroyed || res.writableEnded);
  const reqT0 = Date.now();
  const base = trimBaseUrl(conn.baseUrl, "openai");
  const target = `${base}/chat/completions`;
  const stream = !!reqBody.stream;
  const cacheKey = `${conn.id}::${realModel}`;

  const rawDesiredEffort = resolveEffort(conn, realModel, reqBody);
  const metaEfforts = conn.modelMeta && conn.modelMeta[realModel] && conn.modelMeta[realModel].efforts;
  let knownSupported = supportedEffortsCache.get(cacheKey) || (Array.isArray(metaEfforts) && metaEfforts.length ? metaEfforts : null);

  let effectiveEffort = mapToSupportedEffort(rawDesiredEffort, knownSupported);
  let omitEffort = false;
  let transientAttempt = 0;
  let rateLimitAttempt = 0;
  const sse = createSseSession(res, stream);

  for (let effortPass = 0; effortPass < 4; effortPass++) {
    if (isAborted()) return { handled: true, aborted: true };
    const payload = Object.assign({}, reqBody, { model: realModel });
    if (payload.tools) payload.tools = sanitizeOpenAITools(payload.tools);

    if (omitEffort || !effectiveEffort) {
      delete payload.reasoning_effort;
    } else if (effectiveEffort === "off" && (!knownSupported || !knownSupported.includes("off"))) {
      payload.reasoning_effort = "none";
    } else {
      payload.reasoning_effort = effectiveEffort;
    }

    const bodyStr = JSON.stringify(payload);
    const sentEffort = payload.reasoning_effort || "default";
    log(`openai:${realModel} start inEffort=${rawDesiredEffort || "none-set"} sentEffort=${sentEffort} bytes=${Buffer.byteLength(bodyStr)} tools=${Array.isArray(payload.tools) ? payload.tools.length : 0}`);

    const headers = {
      "Content-Type": "application/json",
      "Content-Length": Buffer.byteLength(bodyStr),
      "Accept": stream ? "text/event-stream" : "application/json",
    };
    if (conn.apiKey) headers["Authorization"] = `Bearer ${String(conn.apiKey).trim()}`;
    applyCustomHeaders(headers, conn.headers);

    sse.startGuard(!opts.allowAnthropicFallback || dualStackCache.get(conn.id) === "openai");
    let upRes, status, errText, aborted;
    try {
      ({ upRes, status, errText, aborted } = await requestWithRetry(target, "POST", headers, bodyStr, `openai:${realModel}`, {
        isAborted,
        allowFastFailover: !!(opts.allow429Failover && !sse.isCommitted()),
        onRateLimitWait: () => {
          if (!opts.allow429Failover) sse.startGuard(true);
        },
      }));
    } catch (netErr) {
      sse.stopGuard();
      const msg = netErr && netErr.message ? netErr.message : "upstream network error";
      if (sse.isCommitted()) {
        try {
          res.write(`data: ${openAIChunk(realModel, { content: `\n\n[Upstream error: ${msg}]` }, "stop")}\n\n`);
          res.write("data: [DONE]\n\n");
          res.end();
        } catch (_) {}
      } else if (!isAborted()) {
        writeErr(res, 502, msg);
      }
      return { handled: true };
    } finally {
      sse.stopGuard();
    }

    if (aborted || isAborted()) {
      return { handled: true, aborted: true };
    }

    if (!upRes) {
      if (!sse.isCommitted() && CAPACITY_HTTP.has(status) && opts.allow429Failover) {
        return { failover429: true, status, errBody: errText };
      }
      if (!sse.isCommitted() && opts.allowAnthropicFallback && (status === 404 || status === 405 || status === 501)) {
        return { fallbackToAnthropic: true };
      }
      if (sse.isCommitted()) {
        res.write(`data: ${openAIChunk(realModel, { content: `\n\n[Upstream HTTP ${status}: ${errText || "rate limited or unavailable"}]` }, "stop")}\n\n`);
        res.write("data: [DONE]\n\n");
        res.end();
      } else {
        res.writeHead(status, corsHeaders({ "Content-Type": "application/json; charset=utf-8", "Connection": "close" }));
        res.end(errText || JSON.stringify({ error: { message: `upstream HTTP ${status}` } }));
      }
      return { handled: true };
    }

    if (status < 200 || status >= 300) {
      const errBody = await readStreamAll(upRes);
      if (!sse.isCommitted() && opts.allowAnthropicFallback && (status === 404 || status === 405 || status === 501)) {
        return { fallbackToAnthropic: true };
      }
      if (!sse.isCommitted() && CAPACITY_HTTP.has(status) && opts.allow429Failover) {
        return { failover429: true, status, errBody };
      }
      const parsedEfforts = parseSupportedEffortsFromError(errBody);
      if (status === 400 && (/reasoning.?effort|unexpected.*effort|unsupported.*effort|invalid_enum_value/i.test(errBody) || parsedEfforts)) {
        if (parsedEfforts) {
          knownSupported = parsedEfforts;
          supportedEffortsCache.set(cacheKey, parsedEfforts);
          persistLearnedEfforts(conn.id, realModel, parsedEfforts);
          const next = mapToSupportedEffort(rawDesiredEffort, parsedEfforts);
          if (next !== effectiveEffort) {
            effectiveEffort = next;
            omitEffort = !next;
            log(`openai:${realModel} HTTP 400 remapping effort -> ${effectiveEffort || "omitted"}`);
            continue;
          }
        }
        if (!omitEffort) {
          omitEffort = true;
          log(`openai:${realModel} HTTP 400 omitting unsupported reasoning_effort`);
          continue;
        }
      }
      if (sse.isCommitted()) {
        res.write(`data: ${openAIChunk(realModel, { content: `\n\n[Upstream HTTP ${status}: ${errBody.slice(0, 200)}]` }, "stop")}\n\n`);
        res.write("data: [DONE]\n\n");
        res.end();
      } else {
        res.writeHead(status, corsHeaders({ "Content-Type": "application/json; charset=utf-8", "Connection": "close" }));
        res.end(errBody || JSON.stringify({ error: { message: `upstream HTTP ${status}` } }));
      }
      return { handled: true };
    }

    if (opts.onOpenAIConfirmed) opts.onOpenAIConfirmed();

    if (!stream) {
      const raw = await readStreamAll(upRes);
      try {
        const obj = JSON.parse(raw);
        if (obj && (obj.error || obj.type === "error")) {
          const msg = (obj.error && obj.error.message) || JSON.stringify(obj);
          const parsedEfforts = parseSupportedEffortsFromError(raw) || parseSupportedEffortsFromError(msg);
          if (/reasoning.?effort|unexpected.*effort|unsupported.*effort|invalid_enum_value/i.test(raw) || parsedEfforts) {
            if (parsedEfforts) {
              knownSupported = parsedEfforts;
              supportedEffortsCache.set(cacheKey, parsedEfforts);
              persistLearnedEfforts(conn.id, realModel, parsedEfforts);
              const next = mapToSupportedEffort(rawDesiredEffort, parsedEfforts);
              if (next !== effectiveEffort) {
                effectiveEffort = next;
                omitEffort = !next;
                continue;
              }
            }
            if (!omitEffort) {
              omitEffort = true;
              continue;
            }
          }
          const errObj = obj.error || obj;
          if (isRateLimitErrorObj(errObj)) {
            if (opts.allow429Failover && rateLimitAttempt >= 1) {
              return { failover429: true, status: 429, errBody: raw };
            }
            rateLimitAttempt += 1;
            const delay = computeRateLimitDelay(rateLimitAttempt, null);
            if (rateLimitAttempt <= 5 || rateLimitAttempt % 3 === 0) {
              log(`openai:${realModel} JSON rate-limit wait #${rateLimitAttempt} in ${delay}ms: ${msg.slice(0, 120)}`);
            }
            const ok = await sleepAbortable(delay, isAborted);
            if (!ok) return { handled: true, aborted: true };
            effortPass--;
            continue;
          }
          if (isRetryableErrorObj(errObj) && transientAttempt < MAX_RETRIES) {
            transientAttempt += 1;
            const delay = RETRY_BASE_MS * Math.pow(2, transientAttempt - 1);
            log(`openai:${realModel} JSON error retry ${transientAttempt}/${MAX_RETRIES} in ${delay}ms`);
            const ok = await sleepAbortable(delay, isAborted);
            if (!ok) return { handled: true, aborted: true };
            effortPass--;
            continue;
          }
          writeJson(res, 400, { error: errObj });
          return { handled: true };
        }
        writeJson(res, 200, normalizeOpenAIChunkObj(obj));
      } catch (e) {
        writeErr(res, 502, `bad openai json: ${e.message}`);
      }
      return { handled: true };
    }

    // Streaming SSE with precheck, keepalive, tag extraction & normalization
    let ttftMs = null;
    let rLen = 0;
    let cLen = 0;
    let tcCount = 0;
    let finishReason = null;
    const tagExtractor = createContentTagExtractor();
    let maxNativeToolIdx = -1;
    let synthSeq = 0;

    const toOpenAIToolDeltas = (parsedCalls) => {
      if (!parsedCalls || !parsedCalls.length) return [];
      return parsedCalls.map((tc) => {
        maxNativeToolIdx += 1;
        synthSeq += 1;
        tcCount += 1;
        return {
          index: maxNativeToolIdx,
          id: `call_tc_${synthSeq}_${Date.now().toString(36).slice(-4)}`,
          type: "function",
          function: { name: tc.name, arguments: tc.arguments },
        };
      });
    };

    const flushExtractorChunk = () => {
      const tail = tagExtractor.flush();
      const td = {};
      if (tail.reasoning) { td.reasoning_content = tail.reasoning; rLen += tail.reasoning.length; }
      if (tail.content) { td.content = tail.content; cLen += tail.content.length; }
      if (tail.toolCalls.length) td.tool_calls = toOpenAIToolDeltas(tail.toolCalls);
      if (Object.keys(td).length > 0) {
        res.write(`data: ${openAIChunk(realModel, td, null)}\n\n`);
      }
    };

    const outcome = await new Promise((resolve) => {
      let sentDone = false;
      const finish = (interruptReason) => {
        if (sentDone) return;
        sentDone = true;
        sse.commit();
        try {
          flushExtractorChunk();
          if (interruptReason && cLen === 0 && tcCount === 0) {
            res.write(`data: ${openAIChunk(realModel, { content: `\n\n[Upstream stream interrupted: ${interruptReason}]` }, "stop")}\n\n`);
          }
          res.write("data: [DONE]\n\n");
          res.end();
        } catch (_) {}
        log(`openai:${realModel} done ttft=${ttftMs}ms total=${Date.now() - reqT0}ms rLen=${rLen} cLen=${cLen} tools=${tcCount} finish=${finishReason} interrupted=${interruptReason || "no"}`);
        resolve({ done: true });
      };

      consumeOpenAISseWithPrecheck(upRes, {
        onEarlyError: (earlyErr, committedNow) => {
          if (committedNow) sse.markCommitted();
          resolve({ earlyError: earlyErr });
        },
        onCommit: sse.commit,
        onKeepalive: () => {
          try { if (sse.isCommitted() && !sentDone) res.write(": keepalive\n\n"); } catch (_) {}
        },
        onChunkObj: (obj) => {
          if (ttftMs === null) ttftMs = Date.now() - reqT0;
          if (obj.error || obj.type === "error") {
            const msg = (obj.error && obj.error.message) || JSON.stringify(obj);
            log(`openai:${realModel} mid-stream SSE error: ${msg}`);
            flushExtractorChunk();
            res.write(`data: ${openAIChunk(realModel, { content: `\n\n[Upstream error: ${msg}]` }, "stop")}\n\n`);
            finish(null);
            return;
          }
          normalizeOpenAIChunkObj(obj);
          const ch = obj.choices && obj.choices[0];
          if (ch) {
            const d = ch.delta || (ch.delta = {});
            if (Array.isArray(d.tool_calls)) {
              for (const tc of d.tool_calls) {
                if (tc && typeof tc.index === "number" && tc.index > maxNativeToolIdx) {
                  maxNativeToolIdx = tc.index;
                }
                if (tc && tc.id) tcCount += 1;
              }
            }
            if (typeof d.content === "string" && d.content) {
              const ext = tagExtractor.push(d.content);
              if (ext.reasoning) {
                d.reasoning_content = (d.reasoning_content || "") + ext.reasoning;
              }
              if (ext.content) {
                d.content = ext.content;
              } else {
                delete d.content;
              }
              if (ext.toolCalls.length) {
                const extraTcs = toOpenAIToolDeltas(ext.toolCalls);
                d.tool_calls = (d.tool_calls || []).concat(extraTcs);
              }
            }
            if (ch.finish_reason) {
              flushExtractorChunk();
              if (tcCount > 0 && ch.finish_reason === "stop") {
                ch.finish_reason = "tool_calls";
              }
              finishReason = ch.finish_reason;
            }
            if (typeof d.reasoning_content === "string") rLen += d.reasoning_content.length;
            if (typeof d.content === "string") cLen += d.content.length;
            if (!ch.finish_reason && !obj.usage && Object.keys(d).length === 0) {
              return;
            }
          }
          res.write(`data: ${JSON.stringify(obj)}\n\n`);
        },
        onEnd: finish,
      });
    });

    if (outcome.done) return { handled: true };

    const earlyErr = outcome.earlyError || {};
    const errRaw = JSON.stringify(earlyErr);
    const errMsg = String(earlyErr.message || errRaw);
    const parsedEfforts = parseSupportedEffortsFromError(errRaw) || parseSupportedEffortsFromError(errMsg);
    if (/reasoning.?effort|unexpected.*effort|unsupported.*effort|invalid_enum_value/i.test(errRaw) || parsedEfforts) {
      if (parsedEfforts) {
        knownSupported = parsedEfforts;
        supportedEffortsCache.set(cacheKey, parsedEfforts);
        persistLearnedEfforts(conn.id, realModel, parsedEfforts);
        const next = mapToSupportedEffort(rawDesiredEffort, parsedEfforts);
        if (next !== effectiveEffort) {
          effectiveEffort = next;
          omitEffort = !next;
          log(`openai:${realModel} SSE error remapping effort -> ${effectiveEffort || "omitted"}`);
          if (sse.isCommitted()) {
            try { res.write(": retry-effort\n\n"); } catch (_) {}
          }
          continue;
        }
      }
      if (!omitEffort) {
        omitEffort = true;
        log(`openai:${realModel} SSE error omitting unsupported reasoning_effort`);
        if (sse.isCommitted()) {
          try { res.write(": retry-omit-effort\n\n"); } catch (_) {}
        }
        continue;
      }
    }
    if (isRateLimitErrorObj(earlyErr)) {
      if (!sse.isCommitted() && opts.allow429Failover && rateLimitAttempt >= 1) {
        return { failover429: true, status: 429, errBody: errRaw };
      }
      if (!opts.allow429Failover) sse.startGuard(true);
      rateLimitAttempt += 1;
      const delay = computeRateLimitDelay(rateLimitAttempt, null);
      if (rateLimitAttempt <= 5 || rateLimitAttempt % 3 === 0) {
        log(`openai:${realModel} SSE rate-limit wait #${rateLimitAttempt} in ${delay}ms: ${errMsg.slice(0, 120)}`);
      }
      if (sse.isCommitted()) {
        try { res.write(": retry-keepalive\n\n"); } catch (_) {}
      }
      const ok = await sleepAbortable(delay, isAborted);
      sse.stopGuard();
      if (!ok) return { handled: true, aborted: true };
      effortPass--;
      continue;
    }
    if (isRetryableErrorObj(earlyErr) && transientAttempt < MAX_RETRIES) {
      transientAttempt += 1;
      const delay = RETRY_BASE_MS * Math.pow(2, transientAttempt - 1);
      log(`openai:${realModel} SSE error retry ${transientAttempt}/${MAX_RETRIES} in ${delay}ms: ${errMsg}`);
      if (sse.isCommitted()) {
        try { res.write(": retry-keepalive\n\n"); } catch (_) {}
      }
      const ok = await sleepAbortable(delay, isAborted);
      if (!ok) return { handled: true, aborted: true };
      effortPass--;
      continue;
    }

    log(`openai:${realModel} SSE error failed: ${errMsg}`);
    if (sse.isCommitted()) {
      res.write(`data: ${openAIChunk(realModel, { content: `\n\n[Upstream error: ${errMsg}]` }, "stop")}\n\n`);
      res.write("data: [DONE]\n\n");
      res.end();
    } else {
      const outStatus = earlyErr.type === "rate_limit_error" || earlyErr.code === 429 ? 429 : 400;
      writeJson(res, outStatus, { error: earlyErr });
    }
    return { handled: true };
  }

  if (sse.isCommitted()) {
    res.write(`data: ${openAIChunk(realModel, { content: `\n\n[Upstream error: openai:${realModel} exhausted retry attempts]` }, "stop")}\n\n`);
    res.write("data: [DONE]\n\n");
    res.end();
  } else {
    writeErr(res, 502, `openai:${realModel} exhausted retry attempts`);
  }
  return { handled: true };
}

function convertUserContentToBlocks(content) {
  if (typeof content === "string") {
    return [{ type: "text", text: content }];
  }
  if (!Array.isArray(content)) {
    return [{ type: "text", text: "" }];
  }
  const out = [];
  for (const part of content) {
    if (!part || typeof part !== "object") continue;
    if (part.type === "text") {
      if (part.text != null && String(part.text) !== "") {
        out.push({ type: "text", text: String(part.text) });
      }
    } else if (part.type === "image_url") {
      const url = typeof part.image_url === "string" ? part.image_url : (part.image_url && part.image_url.url) || "";
      if (url.startsWith("data:image/")) {
        const semi = url.indexOf(";");
        const comma = url.indexOf(",");
        if (semi > 5 && comma > semi) {
          let mediaType = url.slice(5, semi).toLowerCase();
          if (mediaType === "image/jpg") mediaType = "image/jpeg";
          const data = url.slice(comma + 1);
          out.push({ type: "image", source: { type: "base64", media_type: mediaType, data } });
        }
      } else if (url.startsWith("https://") || url.startsWith("http://")) {
        out.push({ type: "image", source: { type: "url", url } });
      }
    }
  }
  return out.length ? out : [{ type: "text", text: "" }];
}

function appendAnthropicTurn(target, role, blocks) {
  if (!Array.isArray(blocks) || !blocks.length) return;
  const prev = target[target.length - 1];
  if (prev && prev.role === role && Array.isArray(prev.content)) {
    for (const b of blocks) prev.content.push(b);
  } else {
    target.push({ role, content: blocks.slice() });
  }
}

function convertOpenAIToolsToAnthropic(tools) {
  if (!Array.isArray(tools) || !tools.length) return undefined;
  const out = [];
  for (const t of tools) {
    if (!t) continue;
    const fn = t.type === "function" && t.function ? t.function : t;
    if (!fn.name) continue;
    out.push({
      name: fn.name,
      description: fn.description || "",
      input_schema: sanitizeInputSchema(fn.parameters),
    });
  }
  return out.length ? out : undefined;
}

function initialThinkingMode(conn, realModel) {
  const key = `${conn.id}::${realModel}`;
  if (thinkingModeCache.has(key)) return thinkingModeCache.get(key);
  const low = String(realModel || "").toLowerCase();
  if (low.startsWith("claude-3-7") || low.startsWith("claude-sonnet-4-0") || low.startsWith("claude-opus-4-0")) {
    return "budget";
  }
  return "adaptive";
}

function applyAnthropicThinking(out, effort, mode) {
  delete out.thinking;
  delete out.output_config;
  if (!effort) return;
  if (effort === "off" || effort === "none") {
    out.thinking = { type: "disabled" };
    return;
  }
  if (mode === "budget") {
    const budget = ANTHROPIC_BUDGET[effort] || 4096;
    out.thinking = { type: "enabled", budget_tokens: budget };
    if (out.max_tokens <= budget) {
      out.max_tokens = budget + 4096;
    }
    return;
  }
  out.thinking = { type: "adaptive", display: "summarized" };
  out.output_config = { effort };
  if (effort === "xhigh" || effort === "max") {
    out.max_tokens = Math.max(out.max_tokens, 65536);
  }
}

function shouldFallbackThinkingMode(errMsg, currentMode) {
  const low = String(errMsg || "").toLowerCase();
  if (!low.includes("thinking") && !low.includes("output_config") && !low.includes("adaptive")) {
    return null;
  }
  if (currentMode === "adaptive") {
    if (low.includes("adaptive") || low.includes("output_config") || low.includes("display")) {
      return "budget";
    }
  } else if (currentMode === "budget") {
    if (low.includes("not supported") || low.includes("invalid")) {
      return "adaptive";
    }
  }
  return null;
}

function buildAnthropicPayload(reqBody, conn, realModel, thinkingMode) {
  const stream = !!reqBody.stream;
  const systemParts = [];
  const messages = [];

  for (const m of reqBody.messages || []) {
    if (!m || typeof m !== "object") continue;
    if (m.role === "system") {
      if (typeof m.content === "string" && m.content.trim()) {
        systemParts.push(m.content);
      } else if (Array.isArray(m.content)) {
        for (const p of m.content) {
          if (p && p.type === "text" && p.text) systemParts.push(String(p.text));
        }
      }
      continue;
    }
    if (m.role === "tool") {
      const contentVal = typeof m.content === "string" ? m.content : JSON.stringify(m.content || "");
      appendAnthropicTurn(messages, "user", [
        {
          type: "tool_result",
          tool_use_id: m.tool_call_id || "tool_0",
          content: contentVal,
        },
      ]);
      continue;
    }
    if (m.role === "assistant") {
      const blocks = [];
      if (typeof m.content === "string" && m.content) {
        blocks.push({ type: "text", text: m.content });
      } else if (Array.isArray(m.content)) {
        for (const p of m.content) {
          if (p && p.type === "text" && p.text) blocks.push({ type: "text", text: String(p.text) });
        }
      }
      if (Array.isArray(m.tool_calls)) {
        for (const tc of m.tool_calls) {
          if (!tc || !tc.function) continue;
          let input = {};
          try {
            input = typeof tc.function.arguments === "string" ? JSON.parse(tc.function.arguments || "{}") : (tc.function.arguments || {});
          } catch (_) {
            input = { raw: String(tc.function.arguments || "") };
          }
          blocks.push({
            type: "tool_use",
            id: tc.id || `call_${blocks.length}`,
            name: tc.function.name,
            input,
          });
        }
      }
      appendAnthropicTurn(messages, "assistant", blocks.length ? blocks : [{ type: "text", text: " " }]);
      continue;
    }
    appendAnthropicTurn(messages, "user", convertUserContentToBlocks(m.content));
  }

  const out = {
    model: realModel,
    stream,
    max_tokens: Number(reqBody.max_tokens) > 0 ? Number(reqBody.max_tokens) : 8192,
    messages,
  };
  if (systemParts.length) out.system = systemParts.join("\n\n");
  if (typeof reqBody.temperature === "number") out.temperature = reqBody.temperature;

  const tools = convertOpenAIToolsToAnthropic(reqBody.tools);
  if (tools) out.tools = tools;

  const effort = reqBody.__agyOmitEffort
    ? null
    : (typeof reqBody.__agyEffortOverride === "string"
        ? reqBody.__agyEffortOverride
        : resolveEffort(conn, realModel, reqBody));
  applyAnthropicThinking(out, effort, thinkingMode);
  return { out, effort };
}

function consumeAnthropicSseWithPrecheck(upRes, callbacks) {
  const { onEarlyError, onCommit, onKeepalive, onEvent, onEnd } = callbacks;
  consumeSseStreamWithPrecheck(upRes, {
    onEarlyError,
    onCommit,
    onKeepalive,
    onEnd,
    onPayloadLine: (dataStr, state) => {
      if (!dataStr || dataStr === "[DONE]") return;
      let ev;
      try { ev = JSON.parse(dataStr); } catch (_) { return; }
      if (!state.hasRealChunk() && ev.type === "error") {
        state.abortWithError(ev.error || { message: dataStr });
        return;
      }
      state.markRealChunk();
      if (ev.type === "message_stop") state.markFinished();
      state.commit();
      onEvent(ev);
    },
  });
}

async function handleAnthropic(reqBody, conn, realModel, res, options) {
  const opts = options || {};
  const isAborted = typeof opts.isAborted === "function" ? opts.isAborted : () => !!(res.destroyed || res.writableEnded);
  const reqT0 = Date.now();
  const base = trimBaseUrl(conn.baseUrl, "anthropic");
  const target = `${base}/v1/messages`;
  const stream = !!reqBody.stream;
  const cacheKey = `${conn.id}::${realModel}`;

  const rawDesiredEffort = resolveEffort(conn, realModel, reqBody);
  const metaEfforts = conn.modelMeta && conn.modelMeta[realModel] && conn.modelMeta[realModel].efforts;
  let knownSupported = supportedEffortsCache.get(cacheKey) || (Array.isArray(metaEfforts) && metaEfforts.length ? metaEfforts : null);
  let effectiveEffort = mapToSupportedEffort(rawDesiredEffort, knownSupported);
  let omitEffort = false;

  let mode = initialThinkingMode(conn, realModel);
  const triedModes = new Set();
  let transientAttempt = 0;
  let rateLimitAttempt = 0;
  const sse = createSseSession(res, stream);

  while (true) {
    if (isAborted()) return { handled: true, aborted: true };
    triedModes.add(mode);
    const reqForBuild = Object.assign({}, reqBody);
    if (omitEffort) reqForBuild.__agyOmitEffort = true;
    else if (effectiveEffort) reqForBuild.__agyEffortOverride = effectiveEffort;
    const { out, effort } = buildAnthropicPayload(reqForBuild, conn, realModel, mode);
    const bodyStr = JSON.stringify(out);
    const headers = {
      "Content-Type": "application/json",
      "Content-Length": Buffer.byteLength(bodyStr),
      "Accept": stream ? "text/event-stream" : "application/json",
      "anthropic-version": String(conn.anthropicVersion || "2023-06-01"),
      "User-Agent": "Eta",
    };
    if (conn.apiKey) headers["x-api-key"] = String(conn.apiKey).trim();
    applyCustomHeaders(headers, conn.headers);

    sse.startGuard(true);
    let upRes, status, errText, aborted;
    try {
      ({ upRes, status, errText, aborted } = await requestWithRetry(target, "POST", headers, bodyStr, `anthropic:${realModel}`, {
        isAborted,
        allowFastFailover: !!(opts.allow429Failover && !sse.isCommitted()),
        onRateLimitWait: () => sse.startGuard(true),
      }));
    } catch (netErr) {
      sse.stopGuard();
      const msg = netErr && netErr.message ? netErr.message : "upstream network error";
      if (sse.isCommitted()) {
        try {
          res.write(`data: ${openAIChunk(realModel, { content: `\n\n[Upstream error: ${msg}]` }, "stop")}\n\n`);
          res.write("data: [DONE]\n\n");
          res.end();
        } catch (_) {}
      } else if (!isAborted()) {
        writeErr(res, 502, msg);
      }
      return { handled: true };
    } finally {
      sse.stopGuard();
    }

    if (aborted || isAborted()) {
      return { handled: true, aborted: true };
    }

    if (!upRes) {
      if (!sse.isCommitted() && CAPACITY_HTTP.has(status) && opts.allow429Failover) {
        return { failover429: true, status, errBody: errText };
      }
      if (sse.isCommitted()) {
        res.write(`data: ${openAIChunk(realModel, { content: `\n\n[Upstream HTTP ${status}: ${errText || "unavailable"}]` }, "stop")}\n\n`);
        res.write("data: [DONE]\n\n");
        res.end();
      } else {
        res.writeHead(status, corsHeaders({ "Content-Type": "application/json; charset=utf-8", "Connection": "close" }));
        res.end(errText || JSON.stringify({ error: { message: `upstream HTTP ${status}` } }));
      }
      return { handled: true };
    }

    if (status < 200 || status >= 300) {
      const errBody = await readStreamAll(upRes);
      if (!sse.isCommitted() && CAPACITY_HTTP.has(status) && opts.allow429Failover) {
        return { failover429: true, status, errBody };
      }
      const parsedEfforts = parseSupportedEffortsFromError(errBody);
      if (status === 400 && (/effort|invalid_enum_value/i.test(errBody) || parsedEfforts)) {
        if (parsedEfforts) {
          knownSupported = parsedEfforts;
          supportedEffortsCache.set(cacheKey, parsedEfforts);
          persistLearnedEfforts(conn.id, realModel, parsedEfforts);
          const next = mapToSupportedEffort(rawDesiredEffort, parsedEfforts);
          if (next !== effectiveEffort) {
            effectiveEffort = next;
            omitEffort = !next;
            log(`anthropic:${realModel} HTTP 400 remapping effort -> ${effectiveEffort || "omitted"}`);
            continue;
          }
        }
        if (!omitEffort && /output_config.*effort|reasoning.?effort/i.test(errBody)) {
          omitEffort = true;
          log(`anthropic:${realModel} HTTP 400 omitting unsupported effort`);
          continue;
        }
      }
      const fallback = effort ? shouldFallbackThinkingMode(errBody, mode) : null;
      if (fallback && !triedModes.has(fallback)) {
        log(`anthropic:${realModel} HTTP ${status} switching thinking mode ${mode} -> ${fallback}`);
        mode = fallback;
        thinkingModeCache.set(`${conn.id}::${realModel}`, mode);
        continue;
      }
      log(`anthropic:${realModel} HTTP ${status} err=${errBody.slice(0, 300)}`);
      if (sse.isCommitted()) {
        res.write(`data: ${openAIChunk(realModel, { content: `\n\n[Upstream HTTP ${status}: ${errBody.slice(0, 200)}]` }, "stop")}\n\n`);
        res.write("data: [DONE]\n\n");
        res.end();
      } else {
        res.writeHead(status, corsHeaders({ "Content-Type": "application/json; charset=utf-8", "Connection": "close" }));
        res.end(errBody || JSON.stringify({ error: { message: `upstream HTTP ${status}` } }));
      }
      return { handled: true };
    }

    if (!stream) {
      const raw = await readStreamAll(upRes);
      try {
        const obj = JSON.parse(raw);
        if (obj && obj.type === "error" && obj.error) {
          const errRaw = raw;
          const parsedEfforts = parseSupportedEffortsFromError(errRaw) || parseSupportedEffortsFromError(obj.error.message);
          if (/effort|invalid_enum_value/i.test(errRaw) || parsedEfforts) {
            if (parsedEfforts) {
              knownSupported = parsedEfforts;
              supportedEffortsCache.set(cacheKey, parsedEfforts);
              persistLearnedEfforts(conn.id, realModel, parsedEfforts);
              const next = mapToSupportedEffort(rawDesiredEffort, parsedEfforts);
              if (next !== effectiveEffort) {
                effectiveEffort = next;
                omitEffort = !next;
                continue;
              }
            }
            if (!omitEffort && /output_config.*effort|reasoning.?effort/i.test(errRaw)) {
              omitEffort = true;
              continue;
            }
          }
          const fallback = effort ? shouldFallbackThinkingMode(obj.error.message, mode) : null;
          if (fallback && !triedModes.has(fallback)) {
            mode = fallback;
            thinkingModeCache.set(`${conn.id}::${realModel}`, mode);
            continue;
          }
          if (isRateLimitErrorObj(obj.error)) {
            if (opts.allow429Failover && rateLimitAttempt >= 1) {
              return { failover429: true, status: 429, errBody: errRaw };
            }
            rateLimitAttempt += 1;
            const delay = computeRateLimitDelay(rateLimitAttempt, null);
            if (rateLimitAttempt <= 5 || rateLimitAttempt % 3 === 0) {
              log(`anthropic:${realModel} JSON rate-limit wait #${rateLimitAttempt} in ${delay}ms`);
            }
            const ok = await sleepAbortable(delay, isAborted);
            if (!ok) return { handled: true, aborted: true };
            continue;
          }
          if (isRetryableErrorObj(obj.error) && transientAttempt < MAX_RETRIES) {
            transientAttempt += 1;
            const delay = RETRY_BASE_MS * Math.pow(2, transientAttempt - 1);
            const ok = await sleepAbortable(delay, isAborted);
            if (!ok) return { handled: true, aborted: true };
            continue;
          }
          writeJson(res, 400, { error: obj.error });
          return { handled: true };
        }
        thinkingModeCache.set(`${conn.id}::${realModel}`, mode);
        let text = "";
        let reasoning = "";
        const toolCalls = [];
        for (const blk of obj.content || []) {
          if (!blk) continue;
          if (blk.type === "text") text += blk.text || "";
          else if (blk.type === "thinking") reasoning += blk.thinking || "";
          else if (blk.type === "tool_use") {
            toolCalls.push({
              id: blk.id || `call_${toolCalls.length}`,
              type: "function",
              function: { name: blk.name, arguments: JSON.stringify(blk.input || {}) },
            });
          }
        }
        const fin = obj.stop_reason === "tool_use" ? "tool_calls" : obj.stop_reason === "max_tokens" ? "length" : "stop";
        writeJson(res, 200, openAIResp(realModel, text, reasoning, toolCalls, fin));
      } catch (e) {
        writeErr(res, 502, `bad anthropic json: ${e.message}`);
      }
      return;
    }

    let cLen = 0;
    let tcCount = 0;
    let ttftMs = null;

    const outcome = await new Promise((resolve) => {
      let stopReason = "stop";
      let toolIndex = -1;
      const blockToolIdx = new Map();
      let sentDone = false;

      const finish = (interruptReason) => {
        if (sentDone) return;
        sentDone = true;
        sse.commit();
        try {
          if (interruptReason && cLen === 0 && tcCount === 0) {
            res.write(`data: ${openAIChunk(realModel, { content: `\n\n[Upstream stream interrupted: ${interruptReason}]` }, null)}\n\n`);
          }
          res.write(`data: ${openAIChunk(realModel, {}, stopReason)}\n\n`);
          res.write("data: [DONE]\n\n");
          res.end();
        } catch (_) {}
        log(`anthropic:${realModel} done ttft=${ttftMs}ms total=${Date.now() - reqT0}ms cLen=${cLen} tools=${tcCount} finish=${stopReason} interrupted=${interruptReason || "no"}`);
        resolve({ done: true });
      };

      consumeAnthropicSseWithPrecheck(upRes, {
        onEarlyError: (earlyErr, committedNow) => {
          if (committedNow) sse.markCommitted();
          resolve({ earlyError: earlyErr });
        },
        onCommit: () => {
          thinkingModeCache.set(`${conn.id}::${realModel}`, mode);
          sse.commit();
        },
        onKeepalive: () => {
          try { if (sse.isCommitted() && !sentDone) res.write(": keepalive\n\n"); } catch (_) {}
        },
        onEvent: (ev) => {
          if (ttftMs === null) ttftMs = Date.now() - reqT0;
          if (ev.type === "error") {
            const msg = (ev.error && ev.error.message) || JSON.stringify(ev);
            log(`anthropic:${realModel} mid-stream SSE error: ${msg}`);
            res.write(`data: ${openAIChunk(realModel, { content: `\n\n[Upstream error: ${msg}]` }, null)}\n\n`);
            finish(null);
            return;
          }
          if (ev.type === "content_block_start" && ev.content_block) {
            const blk = ev.content_block;
            if (blk.type === "text" && blk.text) {
              cLen += blk.text.length;
              res.write(`data: ${openAIChunk(realModel, { content: blk.text }, null)}\n\n`);
            } else if (blk.type === "thinking" && blk.thinking) {
              res.write(`data: ${openAIChunk(realModel, { reasoning_content: blk.thinking }, null)}\n\n`);
            } else if (blk.type === "tool_use") {
              toolIndex += 1;
              tcCount += 1;
              blockToolIdx.set(ev.index, toolIndex);
              let initArgs = "";
              if (blk.input && typeof blk.input === "object" && Object.keys(blk.input).length > 0) {
                initArgs = JSON.stringify(blk.input);
              }
              const delta = {
                tool_calls: [
                  {
                    index: toolIndex,
                    id: blk.id || `call_${toolIndex}`,
                    type: "function",
                    function: { name: blk.name || "", arguments: initArgs },
                  },
                ],
              };
              res.write(`data: ${openAIChunk(realModel, delta, null)}\n\n`);
            }
          } else if (ev.type === "content_block_delta" && ev.delta) {
            if (ev.delta.type === "text_delta" && ev.delta.text) {
              cLen += ev.delta.text.length;
              res.write(`data: ${openAIChunk(realModel, { content: ev.delta.text }, null)}\n\n`);
            } else if (ev.delta.type === "thinking_delta" && ev.delta.thinking) {
              res.write(`data: ${openAIChunk(realModel, { reasoning_content: ev.delta.thinking }, null)}\n\n`);
            } else if (ev.delta.type === "input_json_delta" && ev.delta.partial_json !== undefined) {
              const tIdx = blockToolIdx.has(ev.index) ? blockToolIdx.get(ev.index) : Math.max(0, toolIndex);
              const delta = {
                tool_calls: [{ index: tIdx, function: { arguments: ev.delta.partial_json } }],
              };
              res.write(`data: ${openAIChunk(realModel, delta, null)}\n\n`);
            }
          } else if (ev.type === "message_delta" && ev.delta && ev.delta.stop_reason) {
            const sr = ev.delta.stop_reason;
            stopReason = sr === "tool_use" ? "tool_calls" : sr === "max_tokens" ? "length" : "stop";
          } else if (ev.type === "message_stop") {
            finish(null);
          }
        },
        onEnd: finish,
      });
    });

    if (outcome.done) return { handled: true };
    const earlyErr = outcome.earlyError || {};
    const errRaw = JSON.stringify(earlyErr);
    const errMsg = String(earlyErr.message || errRaw);
    const parsedEfforts = parseSupportedEffortsFromError(errRaw) || parseSupportedEffortsFromError(errMsg);
    if (/effort|invalid_enum_value/i.test(errRaw) || parsedEfforts) {
      if (parsedEfforts) {
        knownSupported = parsedEfforts;
        supportedEffortsCache.set(cacheKey, parsedEfforts);
        persistLearnedEfforts(conn.id, realModel, parsedEfforts);
        const next = mapToSupportedEffort(rawDesiredEffort, parsedEfforts);
        if (next !== effectiveEffort) {
          effectiveEffort = next;
          omitEffort = !next;
          log(`anthropic:${realModel} SSE error remapping effort -> ${effectiveEffort || "omitted"}`);
          if (sse.isCommitted()) {
            try { res.write(": retry-effort\n\n"); } catch (_) {}
          }
          continue;
        }
      }
      if (!omitEffort && /output_config.*effort|reasoning.?effort/i.test(errRaw)) {
        omitEffort = true;
        log(`anthropic:${realModel} SSE error omitting unsupported effort`);
        if (sse.isCommitted()) {
          try { res.write(": retry-omit-effort\n\n"); } catch (_) {}
        }
        continue;
      }
    }
    const fallback = effort ? shouldFallbackThinkingMode(errMsg, mode) : null;
    if (fallback && !triedModes.has(fallback)) {
      log(`anthropic:${realModel} SSE error switching thinking mode ${mode} -> ${fallback}: ${errMsg}`);
      mode = fallback;
      thinkingModeCache.set(`${conn.id}::${realModel}`, mode);
      if (sse.isCommitted()) {
        try { res.write(": retry-mode\n\n"); } catch (_) {}
      }
      continue;
    }
    if (isRateLimitErrorObj(earlyErr)) {
      if (!sse.isCommitted() && opts.allow429Failover && rateLimitAttempt >= 1) {
        return { failover429: true, status: 429, errBody: errRaw };
      }
      sse.startGuard(true);
      rateLimitAttempt += 1;
      const delay = computeRateLimitDelay(rateLimitAttempt, null);
      if (rateLimitAttempt <= 5 || rateLimitAttempt % 3 === 0) {
        log(`anthropic:${realModel} SSE rate-limit wait #${rateLimitAttempt} in ${delay}ms: ${errMsg.slice(0, 120)}`);
      }
      if (sse.isCommitted()) {
        try { res.write(": retry-keepalive\n\n"); } catch (_) {}
      }
      const ok = await sleepAbortable(delay, isAborted);
      sse.stopGuard();
      if (!ok) return { handled: true, aborted: true };
      continue;
    }
    if (isRetryableErrorObj(earlyErr) && transientAttempt < MAX_RETRIES) {
      transientAttempt += 1;
      const delay = RETRY_BASE_MS * Math.pow(2, transientAttempt - 1);
      log(`anthropic:${realModel} SSE error retry ${transientAttempt}/${MAX_RETRIES} in ${delay}ms: ${errMsg}`);
      if (sse.isCommitted()) {
        try { res.write(": retry-keepalive\n\n"); } catch (_) {}
      }
      const ok = await sleepAbortable(delay, isAborted);
      if (!ok) return { handled: true, aborted: true };
      continue;
    }
    log(`anthropic:${realModel} SSE error failed: ${errMsg}`);
    if (sse.isCommitted()) {
      res.write(`data: ${openAIChunk(realModel, { content: `\n\n[Upstream error: ${errMsg}]` }, "stop")}\n\n`);
      res.write("data: [DONE]\n\n");
      res.end();
    } else {
      const outStatus = earlyErr.type === "rate_limit_error" ? 429 : 400;
      writeJson(res, outStatus, { error: earlyErr });
    }
    return { handled: true };
  }
}

async function handleGemini(reqBody, conn, realModel, res, options) {
  const opts = options || {};
  const isAborted = typeof opts.isAborted === "function" ? opts.isAborted : () => !!(res.destroyed || res.writableEnded);
  const reqT0 = Date.now();
  const base = trimBaseUrl(conn.baseUrl, "gemini");
  const stream = !!reqBody.stream;
  const keyParam = encodeURIComponent(String(conn.apiKey || "").trim());
  const action = stream ? `streamGenerateContent?alt=sse&key=${keyParam}` : `generateContent?key=${keyParam}`;
  const target = `${base}/models/${encodeURIComponent(realModel)}:${action}`;

  const sysParts = [];
  const contents = [];
  const callIdToName = new Map();
  const pushTurn = (role, parts) => {
    if (!parts || !parts.length) return;
    if (contents.length && contents[contents.length - 1].role === role) {
      contents[contents.length - 1].parts.push(...parts);
    } else {
      contents.push({ role, parts });
    }
  };

  for (const m of reqBody.messages || []) {
    if (!m) continue;
    if (m.role === "system") {
      if (typeof m.content === "string" && m.content) sysParts.push(m.content);
      continue;
    }
    if (m.role === "tool") {
      const fnName = callIdToName.get(String(m.tool_call_id || "")) || "tool";
      let respObj;
      try {
        const parsed = JSON.parse(String(m.content || ""));
        respObj = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : { output: parsed };
      } catch (_) {
        respObj = { output: String(m.content || "") };
      }
      pushTurn("user", [{ functionResponse: { name: fnName, response: respObj } }]);
      continue;
    }
    const role = m.role === "assistant" ? "model" : "user";
    const parts = [];
    if (typeof m.content === "string" && m.content) {
      parts.push({ text: m.content });
    } else if (Array.isArray(m.content)) {
      for (const p of m.content) {
        if (!p) continue;
        if (p.type === "text" && p.text) parts.push({ text: String(p.text) });
        else if (p.type === "image_url") {
          const url = typeof p.image_url === "string" ? p.image_url : (p.image_url && p.image_url.url) || "";
          if (url.startsWith("data:image/")) {
            const semi = url.indexOf(";");
            const comma = url.indexOf(",");
            if (semi > 5 && comma > semi) {
              parts.push({ inline_data: { mime_type: url.slice(5, semi), data: url.slice(comma + 1) } });
            }
          }
        }
      }
    }
    if (m.role === "assistant" && Array.isArray(m.tool_calls)) {
      for (const tc of m.tool_calls) {
        if (!tc || !tc.function || !tc.function.name) continue;
        if (tc.id) callIdToName.set(String(tc.id), String(tc.function.name));
        let args = {};
        try {
          args = typeof tc.function.arguments === "string" ? JSON.parse(tc.function.arguments || "{}") : (tc.function.arguments || {});
        } catch (_) {}
        parts.push({ functionCall: { name: String(tc.function.name), args } });
      }
    }
    pushTurn(role, parts);
  }

  const out = { contents };
  if (sysParts.length) out.systemInstruction = { parts: [{ text: sysParts.join("\n\n") }] };
  if (Array.isArray(reqBody.tools) && reqBody.tools.length) {
    const decls = [];
    for (const t of reqBody.tools) {
      if (!t || t.type !== "function" || !t.function || !t.function.name) continue;
      decls.push({
        name: t.function.name,
        description: t.function.description || "",
        parameters: sanitizeInputSchema(t.function.parameters),
      });
    }
    if (decls.length) out.tools = [{ functionDeclarations: decls }];
  }

  const genCfg = {};
  if (typeof reqBody.temperature === "number") genCfg.temperature = reqBody.temperature;
  if (Number(reqBody.max_tokens) > 0) genCfg.maxOutputTokens = Number(reqBody.max_tokens);
  const effort = resolveEffort(conn, realModel, reqBody);
  if (effort !== "off" && effort !== "none") {
    genCfg.thinkingConfig = { includeThoughts: true };
    if (effort) genCfg.thinkingConfig.thinkingLevel = effort === "low" || effort === "minimal" ? "low" : "high";
  }
  if (Object.keys(genCfg).length) out.generationConfig = genCfg;

  const bodyStr = JSON.stringify(out);
  const headers = {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(bodyStr),
  };
  applyCustomHeaders(headers, conn.headers);

  const sse = createSseSession(res, stream);
  sse.startGuard(true);
  let upRes, status, errText, aborted;
  try {
    ({ upRes, status, errText, aborted } = await requestWithRetry(target, "POST", headers, bodyStr, `gemini:${realModel}`, {
      isAborted,
      allowFastFailover: !!(opts.allow429Failover && !sse.isCommitted()),
      onRateLimitWait: () => sse.startGuard(true),
    }));
  } catch (netErr) {
    sse.stopGuard();
    if (!isAborted()) {
      writeErr(res, 502, netErr && netErr.message ? netErr.message : "upstream error");
    }
    return { handled: true };
  } finally {
    sse.stopGuard();
  }

  if (aborted || isAborted()) {
    return { handled: true, aborted: true };
  }

  if (!upRes) {
    if (!sse.isCommitted() && CAPACITY_HTTP.has(status) && opts.allow429Failover) {
      return { failover429: true, status, errBody: errText };
    }
    if (sse.isCommitted()) {
      res.write(`data: ${openAIChunk(realModel, { content: `\n\n[Upstream HTTP ${status}: ${errText || "unavailable"}]` }, "stop")}\n\n`);
      res.write("data: [DONE]\n\n");
      res.end();
    } else {
      res.writeHead(status, corsHeaders({ "Content-Type": "application/json; charset=utf-8", "Connection": "close" }));
      res.end(errText || JSON.stringify({ error: { message: `upstream HTTP ${status}` } }));
    }
    return { handled: true };
  }
  if (status < 200 || status >= 300) {
    const body = await readStreamAll(upRes);
    if (!sse.isCommitted() && CAPACITY_HTTP.has(status) && opts.allow429Failover) {
      return { failover429: true, status, errBody: body };
    }
    if (sse.isCommitted()) {
      res.write(`data: ${openAIChunk(realModel, { content: `\n\n[Upstream HTTP ${status}: ${body.slice(0, 200)}]` }, "stop")}\n\n`);
      res.write("data: [DONE]\n\n");
      res.end();
    } else {
      res.writeHead(status, corsHeaders({ "Content-Type": "application/json; charset=utf-8", "Connection": "close" }));
      res.end(body || JSON.stringify({ error: { message: `upstream HTTP ${status}` } }));
    }
    return { handled: true };
  }

  const extractGeminiParts = (obj, toolIdxRef) => {
    let text = "";
    let thought = "";
    const toolCalls = [];
    for (const c of obj.candidates || []) {
      for (const p of (c.content && c.content.parts) || []) {
        if (!p) continue;
        if (p.thought === true && typeof p.text === "string") {
          thought += p.text;
        } else if (typeof p.text === "string") {
          text += p.text;
        } else if (p.functionCall && p.functionCall.name) {
          toolIdxRef.value += 1;
          toolCalls.push({
            index: toolIdxRef.value,
            id: `call_gem_${toolIdxRef.value}_${Date.now().toString(36).slice(-4)}`,
            type: "function",
            function: {
              name: p.functionCall.name,
              arguments: JSON.stringify(p.functionCall.args || {}),
            },
          });
        }
      }
    }
    return { text, thought, toolCalls };
  };

  if (!stream) {
    const raw = await readStreamAll(upRes);
    try {
      const obj = JSON.parse(raw);
      const toolIdxRef = { value: -1 };
      const ex = extractGeminiParts(obj, toolIdxRef);
      const fin = ex.toolCalls.length ? "tool_calls" : "stop";
      writeJson(res, 200, openAIResp(realModel, ex.text, ex.thought, ex.toolCalls, fin));
    } catch (e) {
      writeErr(res, 502, `bad gemini json: ${e.message}`);
    }
    return;
  }

  const toolIdxRef = { value: -1 };
  let rLen = 0;
  let cLen = 0;
  let sentDone = false;

  await new Promise((resolve) => {
    const finish = (interruptReason) => {
      if (sentDone) return;
      sentDone = true;
      sse.commit();
      try {
        if (interruptReason && cLen === 0 && toolIdxRef.value < 0) {
          res.write(`data: ${openAIChunk(realModel, { content: `\n\n[Upstream stream interrupted: ${interruptReason}]` }, "stop")}\n\n`);
        } else {
          res.write(`data: ${openAIChunk(realModel, {}, toolIdxRef.value >= 0 ? "tool_calls" : "stop")}\n\n`);
        }
        res.write("data: [DONE]\n\n");
        res.end();
      } catch (_) {}
      log(`gemini:${realModel} done total=${Date.now() - reqT0}ms rLen=${rLen} cLen=${cLen} tools=${toolIdxRef.value + 1}`);
      resolve();
    };

    consumeSseStreamWithPrecheck(upRes, {
      onEarlyError: (earlyErr, committedNow) => {
        if (committedNow) sse.markCommitted();
        const msg = String((earlyErr && earlyErr.message) || JSON.stringify(earlyErr));
        if (sse.isCommitted()) {
          res.write(`data: ${openAIChunk(realModel, { content: `\n\n[Upstream error: ${msg}]` }, "stop")}\n\n`);
          res.write("data: [DONE]\n\n");
          res.end();
        } else {
          writeErr(res, 400, msg);
        }
        resolve();
      },
      onCommit: sse.commit,
      onKeepalive: () => {
        try { if (sse.isCommitted() && !sentDone) res.write(": keepalive\n\n"); } catch (_) {}
      },
      onPayloadLine: (dataStr, state) => {
        if (!dataStr || dataStr === "[DONE]") {
          if (dataStr === "[DONE]") { state.markFinished(); state.commit(); }
          return;
        }
        let obj;
        try { obj = JSON.parse(dataStr); } catch (_) { return; }
        if (!state.hasRealChunk() && obj.error) {
          state.abortWithError(obj.error);
          return;
        }
        state.markRealChunk();
        state.commit();
        const ex = extractGeminiParts(obj, toolIdxRef);
        const delta = {};
        if (ex.thought) { delta.reasoning_content = ex.thought; rLen += ex.thought.length; }
        if (ex.text) { delta.content = ex.text; cLen += ex.text.length; }
        if (ex.toolCalls.length) delta.tool_calls = ex.toolCalls;
        if (Object.keys(delta).length) {
          res.write(`data: ${openAIChunk(realModel, delta, null)}\n\n`);
        }
        const candFin = obj.candidates && obj.candidates[0] && obj.candidates[0].finishReason;
        if (candFin) state.markFinished();
      },
      onEnd: finish,
    });
  });
}

function resolveRouteChain(routeModel) {
  const cfg = readProviders();
  const userConns = (cfg.connections || []).filter((c) => c && c.id !== "__agy_relay__");
  const m = ROUTE_RE.exec(String(routeModel || ""));
  if (m) {
    const connId = m[1];
    const realModel = m[2];
    const primary = userConns.find((c) => c.id === connId);
    if (!primary) return [];
    const alts = userConns
      .filter((c) => c.id !== connId && Array.isArray(c.selected) && c.selected.includes(realModel))
      .map((c) => ({ conn: c, realModel, isAux: false }));
    return [{ conn: primary, realModel, isAux: false }, ...alts];
  }
  const exactMatches = userConns
    .filter(
      (c) =>
        (Array.isArray(c.selected) && c.selected.includes(routeModel)) ||
        (Array.isArray(c.models) && c.models.includes(routeModel))
    )
    .map((c) => ({ conn: c, realModel: routeModel, isAux: false }));
  if (exactMatches.length) return exactMatches;

  // Auxiliary core calls (e.g. search_web helper) fallback safely to the first configured model
  const fallbackConn = userConns.find(
    (c) => (Array.isArray(c.selected) && c.selected.length) || (Array.isArray(c.models) && c.models.length)
  );
  if (!fallbackConn) return [];
  const pickedModel =
    (Array.isArray(fallbackConn.selected) && fallbackConn.selected[0]) ||
    fallbackConn.models[0];
  return [{ conn: fallbackConn, realModel: pickedModel, isAux: true }];
}

async function probeSingleModelEfforts(conn, realModel) {
  const type = conn && conn.type ? conn.type : "openai";
  if (type === "gemini") return { efforts: null, skipped: true };

  const tryOpenAI = async () => {
    const base = trimBaseUrl(conn.baseUrl, "openai");
    const target = `${base}/chat/completions`;
    const bodyStr = JSON.stringify({
      model: realModel,
      messages: [{ role: "user", content: "hi" }],
      max_tokens: 1,
      stream: false,
      reasoning_effort: "__agy_probe__",
    });
    const headers = {
      "Content-Type": "application/json",
      "Content-Length": Buffer.byteLength(bodyStr),
      "Accept": "application/json",
    };
    if (conn.apiKey) headers["Authorization"] = `Bearer ${String(conn.apiKey).trim()}`;
    applyCustomHeaders(headers, conn.headers);
    const upRes = await upstreamRequest(target, "POST", headers, bodyStr, 7000);
    const status = upRes.statusCode || 502;
    const raw = await readStreamAll(upRes);
    return { status, raw };
  };

  const tryAnthropic = async () => {
    const base = trimBaseUrl(conn.baseUrl, "anthropic");
    const target = `${base}/v1/messages`;
    const bodyStr = JSON.stringify({
      model: realModel,
      messages: [{ role: "user", content: "hi" }],
      max_tokens: 1,
      stream: false,
      thinking: { type: "adaptive", display: "summarized" },
      output_config: { effort: "__agy_probe__" },
    });
    const headers = {
      "Content-Type": "application/json",
      "Content-Length": Buffer.byteLength(bodyStr),
      "Accept": "application/json",
      "anthropic-version": String(conn.anthropicVersion || "2023-06-01"),
      "User-Agent": "Eta",
    };
    if (conn.apiKey) headers["x-api-key"] = String(conn.apiKey).trim();
    applyCustomHeaders(headers, conn.headers);
    const upRes = await upstreamRequest(target, "POST", headers, bodyStr, 7000);
    const status = upRes.statusCode || 502;
    const raw = await readStreamAll(upRes);
    return { status, raw };
  };

  try {
    let resp;
    if (type === "anthropic" && (dualStackCache.get(conn.id) === "anthropic" || isPureAnthropicHost(conn.baseUrl, realModel))) {
      resp = await tryAnthropic();
    } else {
      resp = await tryOpenAI();
      if (type === "anthropic" && (resp.status === 404 || resp.status === 405 || resp.status === 501)) {
        resp = await tryAnthropic();
      }
    }
    if (CAPACITY_HTTP.has(resp.status)) {
      return { efforts: null, rateLimited: true, status: resp.status };
    }
    const efforts = parseSupportedEffortsFromError(resp.raw);
    if (efforts && efforts.length) {
      if (conn.id) {
        supportedEffortsCache.set(`${conn.id}::${realModel}`, efforts);
        persistLearnedEfforts(conn.id, realModel, efforts);
      }
      return { efforts, status: resp.status };
    }
    return { efforts: null, status: resp.status };
  } catch (e) {
    return { efforts: null, error: e && e.message ? e.message : String(e) };
  }
}

async function dispatchConnection(body, conn, realModel, res, allow429Failover, isAborted) {
  const type = conn.type || "openai";
  if (type === "gemini") {
    log(`route ${conn.name || conn.id} (gemini) -> ${realModel} stream=${!!body.stream}`);
    return await handleGemini(body, conn, realModel, res, { allow429Failover, isAborted });
  }
  if (type === "anthropic") {
    const cachedMode = dualStackCache.get(conn.id);
    const preferOpenAI = cachedMode === "openai" || (!cachedMode && !isPureAnthropicHost(conn.baseUrl, realModel));
    if (preferOpenAI) {
      log(`route ${conn.name || conn.id} (anthropic->openai-native) -> ${realModel} stream=${!!body.stream}`);
      const result = await handleOpenAI(body, conn, realModel, res, {
        allowAnthropicFallback: true,
        allow429Failover,
        isAborted,
        onOpenAIConfirmed: () => dualStackCache.set(conn.id, "openai"),
      });
      if (result && result.failover429) return result;
      if (result && result.fallbackToAnthropic) {
        log(`route ${conn.name || conn.id} fallback to anthropic /v1/messages -> ${realModel}`);
        dualStackCache.set(conn.id, "anthropic");
        return await handleAnthropic(body, conn, realModel, res, { allow429Failover, isAborted });
      }
      return result || { handled: true };
    }
    log(`route ${conn.name || conn.id} (anthropic) -> ${realModel} stream=${!!body.stream}`);
    return await handleAnthropic(body, conn, realModel, res, { allow429Failover, isAborted });
  }
  log(`route ${conn.name || conn.id} (openai) -> ${realModel} stream=${!!body.stream}`);
  return await handleOpenAI(body, conn, realModel, res, { allow429Failover, isAborted });
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "OPTIONS") {
      res.writeHead(204, corsHeaders({ "Connection": "close" }));
      res.end();
      return;
    }
    const urlPath = (req.url || "").split("?")[0];
    if (req.method === "GET" && (urlPath === "/health" || urlPath === "/")) {
      return writeJson(res, 200, {
        ok: true,
        version: "2.1.0",
        pid: process.pid,
        port: PORT,
      });
    }
    if (req.method === "POST" && urlPath === "/__agy_relay_shutdown") {
      writeJson(res, 200, { ok: true, stopping: process.pid });
      setTimeout(() => process.exit(0), 30);
      return;
    }
    if (req.method === "GET" && urlPath === "/__agy_relay_learned_efforts") {
      const cfg = readProviders();
      const map = {};
      for (const c of cfg.connections || []) {
        if (!c || c.id === "__agy_relay__") continue;
        const m = {};
        const meta = c.modelMeta || {};
        for (const id of Object.keys(meta)) {
          if (meta[id] && Array.isArray(meta[id].efforts) && meta[id].efforts.length) {
            m[id] = meta[id].efforts;
          }
        }
        if (Object.keys(m).length) map[c.id] = m;
      }
      return writeJson(res, 200, { ok: true, learned: map });
    }
    if (req.method === "POST" && urlPath === "/__agy_relay_probe_efforts") {
      const rawBody = await readStreamAll(req);
      let body;
      try {
        body = JSON.parse(rawBody || "{}");
      } catch (e) {
        return writeErr(res, 400, "bad request json");
      }
      const conn = body.conn && typeof body.conn === "object"
        ? body.conn
        : (body.connId ? findConnection(String(body.connId)) : null);
      if (!conn) return writeErr(res, 400, "missing conn or connId");
      const models = Array.isArray(body.models) ? body.models.map(String).filter(Boolean).slice(0, 12) : [];
      const results = {};
      let idx = 0;
      const workers = Array.from({ length: Math.min(2, models.length || 0) }, async () => {
        while (idx < models.length) {
          const cur = models[idx++];
          results[cur] = await probeSingleModelEfforts(conn, cur);
        }
      });
      await Promise.all(workers);
      return writeJson(res, 200, { ok: true, connId: conn.id || null, results });
    }
    if (req.method === "GET" && urlPath.endsWith("/models")) {
      const cfg = readProviders();
      const relay = cfg.connections.find((c) => c && c.id === "__agy_relay__");
      const data = ((relay && relay.selected) || []).map((id) => ({
        id,
        object: "model",
        owned_by: "agy-relay",
      }));
      return writeJson(res, 200, { object: "list", data });
    }
    if (req.method === "POST" && urlPath.endsWith("/chat/completions")) {
      let clientClosed = false;
      res.on("close", () => {
        if (!res.writableFinished) clientClosed = true;
      });
      const isAborted = () => clientClosed || !!(res.destroyed || res.writableEnded);

      const rawBody = await readStreamAll(req);
      let body;
      try {
        body = JSON.parse(rawBody);
      } catch (e) {
        return writeErr(res, 400, "bad request json");
      }
      if (Array.isArray(body.messages)) {
        const sanitized = sanitizeOpenAIMessages(body.messages);
        body.messages = sanitized.messages;
        if (sanitized.backfilled || sanitized.droppedOrphans) {
          log(`sanitized messages: backfilled=${sanitized.backfilled} droppedOrphans=${sanitized.droppedOrphans}`);
        }
      }
      const routeModel = String(body.model || "");
      const chain = resolveRouteChain(routeModel);
      if (!chain.length) {
        return writeErr(res, 404, `model is not a relay route: ${routeModel}`);
      }
      for (let i = 0; i < chain.length; i++) {
        if (isAborted()) return;
        const hop = chain[i];
        const reqCopy = hop.isAux
          ? Object.assign({}, body, { reasoning_effort: body.reasoning_effort || "none" })
          : body;
        if (hop.isAux) {
          log(`auxiliary model ${routeModel} mapped -> ${hop.conn.name || hop.conn.id}:${hop.realModel}`);
        }
        const hasAlt = i + 1 < chain.length;
        const result = await dispatchConnection(reqCopy, hop.conn, hop.realModel, res, hasAlt, isAborted);
        if (result && result.failover429 && hasAlt && !isAborted()) {
          log(`429 failover ${hop.conn.name || hop.conn.id} -> ${chain[i + 1].conn.name || chain[i + 1].conn.id} (${hop.realModel})`);
          continue;
        }
        return;
      }
      return;
    }
    return writeErr(res, 404, `no route for ${req.method} ${urlPath}`);
  } catch (err) {
    log(`error: ${err && err.stack ? err.stack : err}`);
    if (!res.headersSent) {
      writeErr(res, 500, err && err.message ? err.message : String(err));
    } else {
      try { res.end(); } catch (_) {}
    }
  }
});

function requestOldShutdown() {
  return new Promise((resolve) => {
    const req = http.request(
      { hostname: HOST, port: PORT, path: "/__agy_relay_shutdown", method: "POST", timeout: 800 },
      (res) => { res.resume(); res.on("end", () => resolve(true)); }
    );
    req.on("timeout", () => { req.destroy(); resolve(false); });
    req.on("error", () => resolve(false));
    req.end();
  });
}

let bindAttempts = 0;
server.on("error", async (err) => {
  if (err && err.code === "EADDRINUSE" && bindAttempts < 5) {
    bindAttempts += 1;
    log(`port ${PORT} busy (attempt ${bindAttempts}), requesting previous instance shutdown...`);
    await requestOldShutdown();
    try {
      const oldPid = Number(fs.readFileSync(PID_FILE, "utf8").trim());
      if (oldPid && oldPid !== process.pid) process.kill(oldPid, "SIGTERM");
    } catch (_) {}
    await sleep(300);
    server.listen(PORT, HOST);
    return;
  }
  log(`fatal listen error: ${err && err.message ? err.message : err}`);
  process.exit(1);
});

server.on("listening", () => {
  try {
    fs.mkdirSync(path.dirname(PID_FILE), { recursive: true });
    fs.writeFileSync(PID_FILE, String(process.pid));
  } catch (_) {}
  log(`agy-relay v2.0 listening on http://${HOST}:${PORT} (pid=${process.pid})`);
});

for (const sig of ["SIGTERM", "SIGINT"]) {
  process.on(sig, () => {
    try { server.close(); } catch (_) {}
    process.exit(0);
  });
}

server.listen(PORT, HOST);
