package com.agy.phone;

import android.content.Context;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.SocketTimeoutException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Localhost-only Streamable HTTP MCP server (127.0.0.1:48158/mcp).
 *
 * Implements both MCP 2026-07-28 stateless discovery (`server/discover`,
 * no Mcp-Session-Id header) and legacy `initialize` + `notifications/initialized`,
 * drains full request bodies before replying, handles `Expect: 100-continue`,
 * and writes response headers + body in one atomic `out.write(packet)` call so
 * Go's `net/http` client always receives headers and JSON payload in a single
 * loopback TCP segment without `ECONNRESET`.
 */
public final class PhoneMcpServer {

    public static final int PORT = 48158;
    public static final String ENDPOINT_URL = "http://127.0.0.1:" + PORT + "/mcp";
    public static final String MEMORY_ENDPOINT_URL = "http://127.0.0.1:" + PORT + "/mcp/memory";
    public static final String THINKING_ENDPOINT_URL = "http://127.0.0.1:" + PORT + "/mcp/sequential-thinking";

    private static final String TAG = "PhoneMcpServer";
    private static final String[] SUPPORTED_VERSIONS = new String[]{
            "2026-07-28", "2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"
    };
    private static final long MAX_LOG_BYTES = 64 * 1024;
    private static final Object LOCK = new Object();
    private static final Object LOG_LOCK = new Object();

    private static volatile PhoneMcpServer instance;

    private final PhoneToolExecutor executor;
    private final MemoryMcpExecutor memoryExecutor;
    private final SequentialThinkingMcpExecutor thinkingExecutor;
    private final File logFile;
    private final String authTokenHex;
    private final byte[] authTokenBytes;
    private final String sessionId = UUID.randomUUID().toString();
    private final ExecutorService workers = Executors.newCachedThreadPool();
    private final AtomicInteger requestCount = new AtomicInteger(0);

    private volatile boolean running = false;
    private volatile boolean bound = false;
    private volatile String lastEvent = "idle";
    private ServerSocket serverSocket;
    private Thread acceptThread;

    private PhoneMcpServer(Context context) {
        Context appCtx = context.getApplicationContext();
        this.executor = new PhoneToolExecutor(PhoneController.getInstance(appCtx));
        this.memoryExecutor = new MemoryMcpExecutor(appCtx);
        this.thinkingExecutor = new SequentialThinkingMcpExecutor();
        File logsDir = new File(appCtx.getFilesDir(), "logs");
        this.logFile = new File(logsDir, "phone_mcp.log");
        byte[] raw = new byte[24];
        new SecureRandom().nextBytes(raw);
        this.authTokenHex = toHex(raw);
        this.authTokenBytes = this.authTokenHex.getBytes(StandardCharsets.UTF_8);
        writeShizukuTokenFile(appCtx, this.authTokenHex);
    }

    private static void writeShizukuTokenFile(Context appCtx, String token) {
        try {
            File rtDir = new File(appCtx.getFilesDir(), "runtime");
            if (!rtDir.exists()) rtDir.mkdirs();
            File tokFile = new File(rtDir, ".shizuku_bridge_token");
            try (FileOutputStream fos = new FileOutputStream(tokFile, false)) {
                fos.write(token.getBytes(StandardCharsets.US_ASCII));
            }
            tokFile.setReadable(false, false);
            tokFile.setReadable(true, true);
            tokFile.setWritable(false, false);
            tokFile.setWritable(true, true);
        } catch (Throwable ignored) {
        }
    }

    public static String ensureStarted(Context context) {
        synchronized (LOCK) {
            if (instance == null) {
                instance = new PhoneMcpServer(context.getApplicationContext());
            }
            instance.startIfNeeded();
            return instance.authTokenHex;
        }
    }

    public static String getEndpointUrlWithToken() {
        return getEndpointUrlWithToken("/mcp");
    }

    public static String getMemoryEndpointUrlWithToken() {
        return getEndpointUrlWithToken("/mcp/memory");
    }

    public static String getSequentialThinkingEndpointUrlWithToken() {
        return getEndpointUrlWithToken("/mcp/sequential-thinking");
    }

    private static String getEndpointUrlWithToken(String path) {
        String base = "http://127.0.0.1:" + PORT + path;
        PhoneMcpServer s = instance;
        if (s == null || s.authTokenHex.isEmpty()) {
            return base;
        }
        return base + "?t=" + s.authTokenHex;
    }

    public static boolean isRunning() {
        PhoneMcpServer s = instance;
        return s != null && s.running && s.bound;
    }

    public static String getAuthToken() {
        PhoneMcpServer s = instance;
        return s != null ? s.authTokenHex : "";
    }

    public static String getLastEvent() {
        PhoneMcpServer s = instance;
        return s != null ? s.lastEvent : "not_started";
    }

    public static int getRequestCount() {
        PhoneMcpServer s = instance;
        return s != null ? s.requestCount.get() : 0;
    }

    public static void stopServer() {
        synchronized (LOCK) {
            if (instance != null) {
                instance.shutdown();
            }
        }
    }

    private void startIfNeeded() {
        if (running) return;
        running = true;
        acceptThread = new Thread(new Runnable() {
            @Override
            public void run() {
                bindAndAcceptLoop();
            }
        }, "PhoneMcpAccept");
        acceptThread.setDaemon(true);
        acceptThread.start();
    }

    private void bindAndAcceptLoop() {
        ServerSocket ss = null;
        IOException lastBindErr = null;
        for (int attempt = 0; attempt < 5 && running; attempt++) {
            try {
                ServerSocket candidate = new ServerSocket();
                candidate.setReuseAddress(true);
                candidate.bind(new InetSocketAddress(InetAddress.getByName("127.0.0.1"), PORT), 32);
                ss = candidate;
                break;
            } catch (IOException e) {
                lastBindErr = e;
                try {
                    Thread.sleep(250L);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                    break;
                }
            }
        }
        if (ss == null) {
            running = false;
            bound = false;
            String msg = "bind_failed:" + (lastBindErr != null ? lastBindErr.getMessage() : "unknown");
            recordEvent(msg);
            Log.w(TAG, "Failed to bind MCP server on 127.0.0.1:" + PORT + ": " + msg);
            return;
        }
        serverSocket = ss;
        bound = true;
        recordEvent("listening:" + PORT);
        Log.i(TAG, "Streamable HTTP MCP server listening on " + ENDPOINT_URL);

        while (running) {
            try {
                final Socket client = ss.accept();
                workers.execute(new Runnable() {
                    @Override
                    public void run() {
                        handleClient(client);
                    }
                });
            } catch (IOException e) {
                if (running) {
                    recordEvent("accept_err:" + e.getMessage());
                    Log.w(TAG, "accept error: " + e.getMessage());
                }
            }
        }
        bound = false;
        closeQuietly(ss);
    }

    private void shutdown() {
        running = false;
        bound = false;
        ServerSocket ss = serverSocket;
        serverSocket = null;
        closeQuietly(ss);
        recordEvent("stopped");
    }

    private void handleClient(Socket socket) {
        try (Socket s = socket) {
            s.setSoTimeout(135000);
            BufferedInputStream in = new BufferedInputStream(s.getInputStream(), 16384);
            OutputStream out = s.getOutputStream();

            while (running && !s.isClosed()) {
                String requestLine;
                try {
                    requestLine = readLine(in);
                } catch (SocketTimeoutException ste) {
                    break;
                }
                if (requestLine == null) {
                    break;
                }
                if (requestLine.isEmpty()) {
                    continue;
                }

                String[] parts = requestLine.split(" ");
                if (parts.length < 2) {
                    writeResponse(out, 400, "Bad Request", "application/json",
                            "{\"error\":\"bad request\"}", null, false, null);
                    break;
                }
                String method = parts[0].toUpperCase(Locale.ROOT);
                String rawPath = parts[1];
                String httpVersion = parts.length >= 3 ? parts[2].toUpperCase(Locale.ROOT) : "HTTP/1.1";
                String path = rawPath;
                String query = "";
                int qIdx = rawPath.indexOf('?');
                if (qIdx >= 0) {
                    path = rawPath.substring(0, qIdx);
                    query = rawPath.substring(qIdx + 1);
                }

                Map<String, String> headers = new HashMap<>();
                String line;
                while ((line = readLine(in)) != null && !line.isEmpty()) {
                    int colon = line.indexOf(':');
                    if (colon > 0) {
                        String k = line.substring(0, colon).trim().toLowerCase(Locale.ROOT);
                        String v = line.substring(colon + 1).trim();
                        headers.put(k, v);
                    }
                }

                String expect = headers.get("expect");
                if (expect != null && expect.toLowerCase(Locale.ROOT).contains("100-continue")) {
                    out.write("HTTP/1.1 100 Continue\r\n\r\n".getBytes(StandardCharsets.US_ASCII));
                    out.flush();
                }

                // Always drain full request body before any response so closing or
                // replying never causes kernel TCP RST.
                byte[] bodyBytes = readBody(in, headers);

                String connHdr = headers.get("connection");
                boolean isHttp10 = "HTTP/1.0".equals(httpVersion);
                boolean keepAlive;
                if (connHdr != null) {
                    String lc = connHdr.toLowerCase(Locale.ROOT);
                    keepAlive = isHttp10 ? lc.contains("keep-alive") : !lc.contains("close");
                } else {
                    keepAlive = !isHttp10;
                }

                requestCount.incrementAndGet();

                if ("OPTIONS".equals(method)) {
                    writeResponse(out, 204, "No Content", null, "", null, keepAlive,
                            "Allow: POST, DELETE, OPTIONS");
                    if (!keepAlive) break;
                    continue;
                }

                final String route;
                if ("/mcp".equals(path)) {
                    route = "phone";
                } else if ("/mcp/memory".equals(path)) {
                    route = "memory";
                } else if ("/mcp/sequential-thinking".equals(path)) {
                    route = "sequential-thinking";
                } else if ("/shizuku/exec".equals(path)) {
                    route = "shizuku-exec";
                } else {
                    recordEvent("404 " + method + " " + path);
                    writeResponse(out, 404, "Not Found", "application/json",
                            "{\"error\":\"not found\"}", null, keepAlive, null);
                    if (!keepAlive) break;
                    continue;
                }

                if (!isAuthorized(headers.get("authorization"), query)) {
                    recordEvent("401 " + method);
                    Log.w(TAG, "Unauthorized MCP request: " + method + " " + path);
                    writeResponse(out, 401, "Unauthorized", "application/json",
                            "{\"error\":\"unauthorized\"}", null, keepAlive, null);
                    if (!keepAlive) break;
                    continue;
                }

                if ("shizuku-exec".equals(route)) {
                    if (!"POST".equals(method)) {
                        writeResponse(out, 405, "Method Not Allowed", "application/json",
                                "{\"ok\":false,\"error\":\"POST required\"}", null, keepAlive, "Allow: POST");
                        if (!keepAlive) break;
                        continue;
                    }
                    String shResp = handleShizukuExec(bodyBytes);
                    writeResponse(out, 200, "OK", "application/json", shResp, null, keepAlive, null);
                    if (!keepAlive) break;
                    continue;
                }

                String clientSessionId = headers.get("mcp-session-id");

                if ("DELETE".equals(method)) {
                    recordEvent("DELETE->200");
                    writeResponse(out, 200, "OK", "application/json", "{}", null, keepAlive, null);
                    if (!keepAlive) break;
                    continue;
                }

                if ("GET".equals(method)) {
                    // Streamable HTTP §2.2.3: 405 signals server does not offer a standalone GET SSE stream.
                    recordEvent("GET->405");
                    writeResponse(out, 405, "Method Not Allowed", null, "", null, keepAlive,
                            "Allow: POST, DELETE, OPTIONS");
                    if (!keepAlive) break;
                    continue;
                }

                if (!"POST".equals(method)) {
                    recordEvent(method + "->405");
                    writeResponse(out, 405, "Method Not Allowed", null, "", null, keepAlive,
                            "Allow: POST, DELETE, OPTIONS");
                    if (!keepAlive) break;
                    continue;
                }

                String bodyStr = new String(bodyBytes, StandardCharsets.UTF_8).trim();
                if (bodyStr.isEmpty()) {
                    recordEvent("POST empty->400");
                    writeResponse(out, 400, "Bad Request", "application/json",
                            "{\"error\":\"empty body\"}", null, keepAlive, null);
                    if (!keepAlive) break;
                    continue;
                }

                JSONObject rpc;
                try {
                    rpc = new JSONObject(bodyStr);
                } catch (JSONException je) {
                    recordEvent("parse_err:" + je.getMessage());
                    JSONObject errResp = safeRpcError(JSONObject.NULL, -32700, "Parse error: " + je.getMessage());
                    writeResponse(out, 200, "OK", "application/json",
                            errResp.toString(), null, keepAlive, null);
                    if (!keepAlive) break;
                    continue;
                }

                String rpcMethod = rpc.optString("method", "");
                boolean hasId = rpc.has("id") && !rpc.isNull("id");
                Object rpcId = hasId ? rpc.opt("id") : null;

                // Notifications or client responses (no id): 202 Accepted, empty body, no Content-Type.
                if (!hasId || rpcMethod.startsWith("notifications/")) {
                    recordEvent("notify:" + rpcMethod + "->202");
                    String respSession = (clientSessionId != null && !clientSessionId.isEmpty())
                            ? clientSessionId : null;
                    writeResponse(out, 202, "Accepted", null, "", respSession, keepAlive, null);
                    if (!keepAlive) break;
                    continue;
                }

                JSONObject reply;
                try {
                    reply = dispatchRpc(route, rpcId, rpcMethod, rpc.optJSONObject("params"));
                } catch (Throwable t) {
                    recordEvent("rpc_err:" + route + ":" + rpcMethod + ":" + t.getMessage());
                    Log.w(TAG, "MCP RPC error on " + route + "/" + rpcMethod, t);
                    reply = safeRpcError(rpcId, -32603,
                            "Internal error: " + (t.getMessage() != null ? t.getMessage() : t.getClass().getSimpleName()));
                }

                // Stateless 2026-07-28 (`server/discover`) MUST NOT return Mcp-Session-Id.
                // Legacy `initialize` assigns a session ID; subsequent calls echo it only if sent by client.
                String respSession = null;
                if ("initialize".equals(rpcMethod)) {
                    respSession = sessionId;
                } else if (!"server/discover".equals(rpcMethod)
                        && clientSessionId != null && !clientSessionId.isEmpty()) {
                    respSession = clientSessionId;
                }

                String replyStr = reply.toString();
                recordEvent(route + ":" + rpcMethod + "->200(" + replyStr.length() + "B)");
                Log.i(TAG, "MCP [" + route + "] " + rpcMethod + " -> 200 OK (" + replyStr.length() + " bytes)");
                writeResponse(out, 200, "OK", "application/json", replyStr, respSession, keepAlive, null);
                if (!keepAlive) break;
            }
        } catch (Throwable t) {
            recordEvent("conn_end:" + t.getClass().getSimpleName() + ":" + t.getMessage());
            Log.w(TAG, "request handling ended: " + t.getMessage());
        }
    }

    private String handleShizukuExec(byte[] bodyBytes) {
        JSONObject resp = new JSONObject();
        try {
            String raw = new String(bodyBytes, StandardCharsets.UTF_8).trim();
            String cmd = "";
            long timeoutMs = 30000L;
            if (raw.startsWith("{")) {
                JSONObject req = new JSONObject(raw);
                cmd = req.optString("cmd", "");
                timeoutMs = req.optLong("timeoutMs", 30000L);
            } else {
                cmd = raw;
            }
            if (!com.agy.shell.ShizukuClient.isBinderAlive()
                    || !com.agy.shell.ShizukuClient.isPermissionGranted()) {
                resp.put("ok", false);
                resp.put("bridgeReady", false);
                resp.put("exitCode", -1);
                resp.put("stdout", "");
                resp.put("stderr", "");
                resp.put("error", com.agy.shell.ShizukuClient.isBinderAlive()
                        ? "shizuku_permission_not_granted"
                        : "shizuku_binder_not_connected");
                return resp.toString();
            }
            com.agy.shell.ShizukuClient.ExecResult r =
                    com.agy.shell.ShizukuClient.exec(cmd, timeoutMs);
            resp.put("ok", r.ok);
            resp.put("bridgeReady", true);
            resp.put("exitCode", r.exitCode);
            resp.put("stdout", r.stdout);
            resp.put("stderr", r.stderr);
            resp.put("error", r.error);
        } catch (Throwable t) {
            try {
                resp.put("ok", false);
                resp.put("bridgeReady", false);
                resp.put("exitCode", -1);
                resp.put("error", t.getMessage() != null ? t.getMessage() : "internal_error");
            } catch (Exception ignored) {
            }
        }
        return resp.toString();
    }

    private JSONObject dispatchRpc(String route, Object id, String method, JSONObject params) throws Exception {
        String serverName;
        String instructions;
        if ("memory".equals(route)) {
            serverName = "antigravity-memory";
            instructions = "Persistent local knowledge graph memory server (entities, relations, observations).";
        } else if ("sequential-thinking".equals(route)) {
            serverName = "antigravity-sequential-thinking";
            instructions = "Dynamic and reflective step-by-step sequential thinking tool.";
        } else {
            serverName = "antigravity-phone";
            instructions = "Android phone UI automation via AccessibilityService. Always call phone_screen first to read element indices before phone_tap or phone_type.";
        }

        if ("server/discover".equals(method)) {
            JSONArray versions = new JSONArray();
            for (String v : SUPPORTED_VERSIONS) {
                versions.put(v);
            }
            JSONObject toolsCap = new JSONObject();
            toolsCap.put("listChanged", false);
            JSONObject caps = new JSONObject();
            caps.put("tools", toolsCap);

            JSONObject serverInfo = new JSONObject();
            serverInfo.put("name", serverName);
            serverInfo.put("version", "1.0.0");

            JSONObject meta = new JSONObject();
            meta.put("io.modelcontextprotocol/serverInfo", serverInfo);

            JSONObject result = new JSONObject();
            result.put("supportedVersions", versions);
            result.put("capabilities", caps);
            result.put("instructions", instructions);
            result.put("_meta", meta);
            return rpcOk(id, result);
        }

        if ("initialize".equals(method)) {
            String proto = (params != null && params.has("protocolVersion"))
                    ? params.optString("protocolVersion", "2025-11-25")
                    : "2025-11-25";
            JSONObject toolsCap = new JSONObject();
            toolsCap.put("listChanged", false);
            JSONObject caps = new JSONObject();
            caps.put("tools", toolsCap);
            JSONObject info = new JSONObject();
            info.put("name", serverName);
            info.put("version", "1.0.0");
            JSONObject result = new JSONObject();
            result.put("protocolVersion", proto);
            result.put("capabilities", caps);
            result.put("serverInfo", info);
            result.put("instructions", instructions);
            return rpcOk(id, result);
        }

        if ("ping".equals(method)) {
            return rpcOk(id, new JSONObject());
        }

        if ("tools/list".equals(method)) {
            JSONObject result = new JSONObject();
            if ("memory".equals(route)) {
                result.put("tools", MemoryMcpExecutor.buildToolSchemas());
            } else if ("sequential-thinking".equals(route)) {
                result.put("tools", SequentialThinkingMcpExecutor.buildToolSchemas());
            } else {
                result.put("tools", PhoneToolExecutor.buildFixedToolSchemas());
            }
            return rpcOk(id, result);
        }

        if ("resources/list".equals(method)) {
            JSONObject result = new JSONObject();
            result.put("resources", new JSONArray());
            return rpcOk(id, result);
        }

        if ("resources/templates/list".equals(method)) {
            JSONObject result = new JSONObject();
            result.put("resourceTemplates", new JSONArray());
            return rpcOk(id, result);
        }

        if ("prompts/list".equals(method)) {
            JSONObject result = new JSONObject();
            result.put("prompts", new JSONArray());
            return rpcOk(id, result);
        }

        if ("tools/call".equals(method)) {
            String name = params != null ? params.optString("name", "") : "";
            JSONObject args = params != null ? params.optJSONObject("arguments") : null;
            com.agy.core.WakeLockHolder.beginMcpCall();
            PhoneToolExecutor.ToolResult tr;
            try {
                if ("memory".equals(route)) {
                    tr = memoryExecutor.execute(name, args);
                } else if ("sequential-thinking".equals(route)) {
                    tr = thinkingExecutor.execute(name, args);
                } else {
                    tr = executor.execute(name, args);
                }
            } finally {
                com.agy.core.WakeLockHolder.endMcpCall();
            }

            JSONArray content = new JSONArray();
            JSONObject textItem = new JSONObject();
            textItem.put("type", "text");
            textItem.put("text", tr.text != null ? tr.text : "");
            content.put(textItem);

            if (tr.imageBase64Jpeg != null && !tr.imageBase64Jpeg.isEmpty()) {
                JSONObject imgItem = new JSONObject();
                imgItem.put("type", "image");
                imgItem.put("mimeType", "image/jpeg");
                imgItem.put("data", tr.imageBase64Jpeg);
                content.put(imgItem);
            }

            JSONObject result = new JSONObject();
            result.put("content", content);
            result.put("isError", tr.isError);
            return rpcOk(id, result);
        }

        return rpcError(id, -32601, "Method not found: " + method);
    }

    private JSONObject rpcOk(Object id, JSONObject result) throws Exception {
        JSONObject out = new JSONObject();
        out.put("jsonrpc", "2.0");
        out.put("id", id);
        out.put("result", result);
        return out;
    }

    private JSONObject rpcError(Object id, int code, String message) throws Exception {
        JSONObject err = new JSONObject();
        err.put("code", code);
        err.put("message", message);
        JSONObject out = new JSONObject();
        out.put("jsonrpc", "2.0");
        out.put("id", id);
        out.put("error", err);
        return out;
    }

    private JSONObject safeRpcError(Object id, int code, String message) {
        try {
            return rpcError(id == null ? JSONObject.NULL : id, code, message != null ? message : "error");
        } catch (Exception ignored) {
            return new JSONObject();
        }
    }

    private boolean isAuthorized(String authHeader, String query) {
        if (authHeader != null) {
            String trimmed = authHeader.trim();
            if (trimmed.regionMatches(true, 0, "Bearer ", 0, 7)) {
                String supplied = trimmed.substring(7).trim();
                if (MessageDigest.isEqual(authTokenBytes, supplied.getBytes(StandardCharsets.UTF_8))) {
                    return true;
                }
            }
        }
        if (query != null && !query.isEmpty()) {
            String[] pairs = query.split("&");
            for (String pair : pairs) {
                int eq = pair.indexOf('=');
                if (eq > 0) {
                    String k = pair.substring(0, eq);
                    String v = pair.substring(eq + 1);
                    if (("t".equals(k) || "token".equals(k))
                            && MessageDigest.isEqual(authTokenBytes, v.getBytes(StandardCharsets.UTF_8))) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    /**
     * Writes HTTP headers and body in ONE single combined byte[] write so
     * Linux loopback delivers headers + body together in a single TCP segment.
     */
    private void writeResponse(OutputStream out, int code, String reason,
                               String contentType, String body,
                               String sessionHeader, boolean keepAlive,
                               String extraHeader) throws IOException {
        byte[] bodyBytes = body == null ? new byte[0] : body.getBytes(StandardCharsets.UTF_8);
        StringBuilder sb = new StringBuilder(256);
        sb.append("HTTP/1.1 ").append(code).append(' ').append(reason).append("\r\n");
        if (bodyBytes.length > 0 && contentType != null && !contentType.isEmpty()) {
            sb.append("Content-Type: ").append(contentType).append("\r\n");
        }
        sb.append("Content-Length: ").append(bodyBytes.length).append("\r\n");
        if (sessionHeader != null && !sessionHeader.isEmpty()) {
            sb.append("Mcp-Session-Id: ").append(sessionHeader).append("\r\n");
        }
        if (extraHeader != null && !extraHeader.isEmpty()) {
            sb.append(extraHeader).append("\r\n");
        }
        sb.append("Cache-Control: no-store\r\n");
        sb.append("Connection: ").append(keepAlive ? "keep-alive" : "close").append("\r\n\r\n");
        byte[] headBytes = sb.toString().getBytes(StandardCharsets.US_ASCII);

        byte[] packet = new byte[headBytes.length + bodyBytes.length];
        System.arraycopy(headBytes, 0, packet, 0, headBytes.length);
        if (bodyBytes.length > 0) {
            System.arraycopy(bodyBytes, 0, packet, headBytes.length, bodyBytes.length);
        }
        out.write(packet);
        out.flush();
    }

    private void recordEvent(String event) {
        this.lastEvent = event;
        if (logFile == null) return;
        synchronized (LOG_LOCK) {
            try {
                File parent = logFile.getParentFile();
                if (parent != null && !parent.exists()) {
                    parent.mkdirs();
                }
                boolean append = logFile.length() < MAX_LOG_BYTES;
                String ts = new SimpleDateFormat("HH:mm:ss.SSS", Locale.US).format(new Date());
                String line = ts + " " + event + "\n";
                try (FileOutputStream fos = new FileOutputStream(logFile, append)) {
                    fos.write(line.getBytes(StandardCharsets.UTF_8));
                }
            } catch (Throwable ignored) {
            }
        }
    }

    private static void closeQuietly(ServerSocket ss) {
        if (ss != null) {
            try {
                ss.close();
            } catch (IOException ignored) {
            }
        }
    }

    private static byte[] readBody(InputStream in, Map<String, String> headers) throws IOException {
        String te = headers.get("transfer-encoding");
        if (te != null && te.toLowerCase(Locale.ROOT).contains("chunked")) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            while (true) {
                String sizeLine = readLine(in);
                if (sizeLine == null) break;
                int semi = sizeLine.indexOf(';');
                if (semi >= 0) sizeLine = sizeLine.substring(0, semi);
                String trimmed = sizeLine.trim();
                if (trimmed.isEmpty()) continue;
                int chunkSize = Integer.parseInt(trimmed, 16);
                if (chunkSize <= 0) {
                    String tail;
                    while ((tail = readLine(in)) != null && !tail.isEmpty()) {
                    }
                    break;
                }
                byte[] buf = readExact(in, chunkSize);
                out.write(buf);
                readLine(in); // trailing CRLF
            }
            return out.toByteArray();
        }
        String cl = headers.get("content-length");
        if (cl != null) {
            int len = Math.max(0, Math.min(2 * 1024 * 1024, Integer.parseInt(cl.trim())));
            return readExact(in, len);
        }
        return new byte[0];
    }

    private static byte[] readExact(InputStream in, int length) throws IOException {
        byte[] buf = new byte[length];
        int off = 0;
        while (off < length) {
            int n = in.read(buf, off, length - off);
            if (n < 0) break;
            off += n;
        }
        if (off == length) return buf;
        byte[] trimmed = new byte[off];
        System.arraycopy(buf, 0, trimmed, 0, off);
        return trimmed;
    }

    private static String readLine(InputStream in) throws IOException {
        ByteArrayOutputStream buf = new ByteArrayOutputStream();
        int prev = -1;
        int b;
        while ((b = in.read()) != -1) {
            if (b == '\n') {
                byte[] arr = buf.toByteArray();
                int len = (prev == '\r' && arr.length > 0) ? arr.length - 1 : arr.length;
                return new String(arr, 0, len, StandardCharsets.US_ASCII);
            }
            buf.write(b);
            prev = b;
            if (buf.size() > 65536) break;
        }
        if (buf.size() == 0) return null;
        return new String(buf.toByteArray(), StandardCharsets.US_ASCII);
    }

    private static String toHex(byte[] bytes) {
        char[] hex = "0123456789abcdef".toCharArray();
        char[] out = new char[bytes.length * 2];
        for (int i = 0; i < bytes.length; i++) {
            int v = bytes[i] & 0xFF;
            out[i * 2] = hex[v >>> 4];
            out[i * 2 + 1] = hex[v & 0x0F];
        }
        return new String(out);
    }
}
