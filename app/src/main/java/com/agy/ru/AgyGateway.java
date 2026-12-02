package com.agy.ru;

import android.content.Context;
import android.util.Log;
import java.io.BufferedInputStream;
import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

public final class AgyGateway {

    private static final String TAG = "AgyGateway";
    private static volatile boolean started = false;
    private static final List<String> EFFORT_LADDER = Arrays.asList(
            "none", "minimal", "low", "medium", "high", "xhigh", "max");
    private static final int[] ANTHROPIC_BUDGET_LADDER = new int[] {
            32768, 16384, 8192, 4096, 2048, 1024 };
    private static final List<String> GEMINI_LEVEL_LADDER = Arrays.asList(
            "high", "medium", "low");
    private static final ConcurrentHashMap<String, ConcurrentHashMap<String, List<String>>> learnedEfforts =
            new ConcurrentHashMap<String, ConcurrentHashMap<String, List<String>>>();
    private static final ConcurrentHashMap<String, String> maxOpenAIEffortCache =
            new ConcurrentHashMap<String, String>();
    private static final Set<String> unsupportedOpenAIEffortCache =
            Collections.newSetFromMap(new ConcurrentHashMap<String, Boolean>());
    private static final Set<String> unsupportedOpenAIThinkingCache =
            Collections.newSetFromMap(new ConcurrentHashMap<String, Boolean>());
    private static final ConcurrentHashMap<String, Integer> maxAnthropicBudgetCache =
            new ConcurrentHashMap<String, Integer>();
    private static final ConcurrentHashMap<String, String> maxGeminiLevelCache =
            new ConcurrentHashMap<String, String>();
    private static final ConcurrentHashMap<String, String> dualStackCache =
            new ConcurrentHashMap<String, String>();
    private static final Object CAPS_IO_LOCK = new Object();

    public static final class Conn {
        public final String id;
        public final String name;
        public final String type;
        public final String baseUrl;
        public final String apiKey;
        public final Map<String, String> headers;
        public final List<String> selected;

        public Conn(String id, String name, String type, String baseUrl, String apiKey,
                    Map<String, String> headers, List<String> selected) {
            this.id = id;
            this.name = name;
            this.type = type;
            this.baseUrl = baseUrl;
            this.apiKey = apiKey;
            this.headers = headers;
            this.selected = selected;
        }
    }

    private static final class RouteMatch {
        final Conn conn;
        final String realModel;

        RouteMatch(Conn conn, String realModel) {
            this.conn = conn;
            this.realModel = realModel;
        }
    }

    private static final class UpstreamResult {
        final int code;
        final HttpURLConnection conn;
        final String errorBody;
        final long retryAfterMs;

        UpstreamResult(int code, HttpURLConnection conn, String errorBody, long retryAfterMs) {
            this.code = code;
            this.conn = conn;
            this.errorBody = errorBody;
            this.retryAfterMs = retryAfterMs;
        }
    }

    private static final class StreamOutcome {
        final boolean committed;
        final int errCode;
        final String errBody;
        final boolean retryable;

        StreamOutcome(boolean committed, int errCode, String errBody, boolean retryable) {
            this.committed = committed;
            this.errCode = errCode;
            this.errBody = errBody;
            this.retryable = retryable;
        }

        static StreamOutcome ok() {
            return new StreamOutcome(true, 0, null, false);
        }

        static StreamOutcome earlyErr(int code, String body, boolean retryable) {
            return new StreamOutcome(false, code, body, retryable);
        }
    }

    private AgyGateway() {
    }

    public static synchronized void start(final Context context) {
        if (started) {
            return;
        }
        final Context appCtx = context.getApplicationContext();
        loadEffortCaps(appCtx);
        started = true;
        Thread serverThread = new Thread(new Runnable() {
            @Override
            public void run() {
                try (ServerSocket ss = new ServerSocket(AgyConst.GATEWAY_PORT, 32,
                        InetAddress.getByName("127.0.0.1"))) {
                    Log.i(TAG, "AgyGateway listening on 127.0.0.1:" + AgyConst.GATEWAY_PORT);
                    while (true) {
                        final Socket sock = ss.accept();
                        Thread worker = new Thread(new Runnable() {
                            @Override
                            public void run() {
                                serve(appCtx, sock);
                            }
                        }, "AgyGwReq");
                        worker.setDaemon(true);
                        worker.start();
                    }
                } catch (Throwable t) {
                    started = false;
                    Log.w(TAG, "AgyGateway stopped: " + t.getMessage());
                }
            }
        }, "AgyGatewayAccept");
        serverThread.setDaemon(true);
        serverThread.start();
    }

    private static void serve(Context ctx, Socket sock) {
        try (Socket s = sock) {
            s.setSoTimeout(300000);
            InputStream in = new BufferedInputStream(s.getInputStream());
            OutputStream out = s.getOutputStream();

            String[] reqLine = new String[2];
            List<String> hdrLines = new ArrayList<String>();
            int contentLength = readHead(in, reqLine, hdrLines);
            if (reqLine[0] == null) {
                return;
            }
            String method = reqLine[0];
            String path = reqLine[1];
            int q = path.indexOf('?');
            String cleanPath = q >= 0 ? path.substring(0, q) : path;

            byte[] bodyBytes = contentLength > 0 ? readN(in, contentLength) : new byte[0];
            String bodyStr = new String(bodyBytes, StandardCharsets.UTF_8);

            if ("OPTIONS".equalsIgnoreCase(method)) {
                writeJson(out, 204, "");
                return;
            }
            if ("/__agy_relay_learned_efforts".equals(cleanPath) && "GET".equalsIgnoreCase(method)) {
                handleLearnedEfforts(out);
                return;
            }
            if ("/__agy_relay_probe_efforts".equals(cleanPath) && "POST".equalsIgnoreCase(method)) {
                handleProbeEfforts(ctx, bodyStr, out);
                return;
            }
            List<Conn> conns = config(ctx);
            if (("GET".equalsIgnoreCase(method))
                    && ("/v1/models".equals(cleanPath) || "/models".equals(cleanPath))) {
                handleModels(conns, out);
                return;
            }
            if (("POST".equalsIgnoreCase(method))
                    && ("/v1/chat/completions".equals(cleanPath) || "/chat/completions".equals(cleanPath))) {
                handleChat(ctx, conns, bodyStr, out);
                return;
            }
            writeJson(out, 404, err("Unknown endpoint: " + cleanPath));
        } catch (Throwable t) {
            Log.w(TAG, "serve error: " + t.getMessage());
        }
    }

    private static int readHead(InputStream in, String[] reqLine, List<String> headers) throws IOException {
        String first = readLine(in);
        if (first == null || first.isEmpty()) return 0;
        String[] parts = first.split(" ");
        reqLine[0] = parts.length > 0 ? parts[0].trim() : "GET";
        reqLine[1] = parts.length > 1 ? parts[1].trim() : "/";
        int cl = 0;
        while (true) {
            String line = readLine(in);
            if (line == null || line.isEmpty()) break;
            headers.add(line);
            int colon = line.indexOf(':');
            if (colon > 0) {
                String k = line.substring(0, colon).trim().toLowerCase(Locale.US);
                if ("content-length".equals(k)) {
                    try {
                        cl = Integer.parseInt(line.substring(colon + 1).trim());
                    } catch (NumberFormatException ignored) {
                    }
                }
            }
        }
        return cl;
    }

    private static String readLine(InputStream in) throws IOException {
        ByteArrayOutputStream buf = new ByteArrayOutputStream();
        while (true) {
            int b = in.read();
            if (b < 0) {
                return buf.size() == 0 ? null : buf.toString("UTF-8");
            }
            if (b == '\n') {
                byte[] arr = buf.toByteArray();
                int len = arr.length;
                if (len > 0 && arr[len - 1] == '\r') len--;
                return new String(arr, 0, len, StandardCharsets.UTF_8);
            }
            buf.write(b);
            if (buf.size() > 65536) break;
        }
        return buf.toString("UTF-8");
    }

    private static byte[] readN(InputStream in, int n) throws IOException {
        int cap = Math.min(Math.max(n, 0), 32 * 1024 * 1024);
        byte[] b = new byte[cap];
        int off = 0;
        while (off < cap) {
            int r = in.read(b, off, cap - off);
            if (r <= 0) break;
            off += r;
        }
        return off == cap ? b : Arrays.copyOf(b, off);
    }

    private static List<Conn> config(Context ctx) {
        List<Conn> list = new ArrayList<Conn>();
        try {
            File f = AgyProviders.file(ctx);
            if (!f.isFile()) return list;
            byte[] buf = new byte[(int) f.length()];
            try (FileInputStream in = new FileInputStream(f)) {
                int off = 0;
                while (off < buf.length) {
                    int n = in.read(buf, off, buf.length - off);
                    if (n <= 0) break;
                    off += n;
                }
            }
            JSONObject root = new JSONObject(new String(buf, StandardCharsets.UTF_8));
            JSONArray conns = root.optJSONArray("connections");
            if (conns == null) return list;
            for (int i = 0; i < conns.length(); i++) {
                JSONObject c = conns.optJSONObject(i);
                if (c == null) continue;
                String id = c.optString("id", "");
                if ("__agy_relay__".equals(id)) continue;
                String name = c.optString("name", "");
                String type = c.optString("type", "openai").trim().toLowerCase(Locale.US);
                String baseUrl = AgyProviders.trimUrl(c.optString("baseUrl", ""));
                if (baseUrl.isEmpty()) {
                    if ("anthropic".equals(type)) baseUrl = "https://api.anthropic.com";
                    else if ("gemini".equals(type)) baseUrl = "https://generativelanguage.googleapis.com/v1beta";
                    else baseUrl = "https://api.openai.com/v1";
                }
                String apiKey = c.optString("apiKey", "").trim();
                Map<String, String> hdrs = new HashMap<String, String>();
                JSONObject hObj = c.optJSONObject("headers");
                if (hObj != null) {
                    Iterator<String> keys = hObj.keys();
                    while (keys.hasNext()) {
                        String hk = keys.next();
                        String hv = hObj.optString(hk, "");
                        if (!hk.isEmpty() && !hv.isEmpty()) hdrs.put(hk, hv);
                    }
                }
                List<String> sel = new ArrayList<String>();
                JSONArray sArr = c.optJSONArray("selected");
                if (sArr != null) {
                    for (int j = 0; j < sArr.length(); j++) {
                        String m = sArr.optString(j, "");
                        if (!m.isEmpty()) sel.add(m);
                    }
                }
                if (!sel.isEmpty()) {
                    list.add(new Conn(id, name, type, baseUrl, apiKey, hdrs, sel));
                }
            }
        } catch (Throwable t) {
            Log.w(TAG, "config parse error: " + t.getMessage());
        }
        return list;
    }

    private static List<RouteMatch> findCandidates(List<Conn> conns, String reqModel) {
        List<RouteMatch> out = new ArrayList<RouteMatch>();
        if (conns.isEmpty()) return out;
        String[] dec = AgyEffort.decodeRoute(reqModel);
        String connId = dec[0];
        String realModel = dec[1];

        Conn primary = null;
        String resolvedModel = realModel;
        if (connId != null) {
            for (Conn c : conns) {
                if (connId.equals(c.id)) {
                    primary = c;
                    break;
                }
            }
        }
        if (primary == null) {
            for (Conn c : conns) {
                for (String m : c.selected) {
                    if (realModel.equals(m) || realModel.endsWith("/" + m)) {
                        primary = c;
                        resolvedModel = m;
                        break;
                    }
                }
                if (primary != null) break;
            }
        }
        if (primary == null) {
            primary = conns.get(0);
            resolvedModel = realModel.isEmpty() ? primary.selected.get(0) : realModel;
        }
        out.add(new RouteMatch(primary, resolvedModel));

        // Append same-model fallback routes from other configured connections (e.g. AMD国内 -> AMD海外)
        for (Conn c : conns) {
            if (c == primary) continue;
            for (String m : c.selected) {
                if (resolvedModel.equals(m)) {
                    out.add(new RouteMatch(c, m));
                    break;
                }
            }
        }
        return out;
    }

    private static void handleModels(List<Conn> conns, OutputStream out) throws IOException {
        try {
            JSONArray data = new JSONArray();
            long now = System.currentTimeMillis() / 1000L;
            for (Conn c : conns) {
                for (String m : c.selected) {
                    String routeId = (c.id != null && !c.id.isEmpty())
                            ? ("__agyr__" + c.id + "__" + m)
                            : m;
                    JSONObject item = new JSONObject();
                    item.put("id", routeId);
                    item.put("object", "model");
                    item.put("created", now);
                    item.put("owned_by", c.name != null && !c.name.isEmpty() ? c.name : c.type);
                    data.put(item);
                }
            }
            JSONObject resp = new JSONObject();
            resp.put("object", "list");
            resp.put("data", data);
            writeJson(out, 200, resp.toString());
        } catch (Throwable t) {
            writeJson(out, 500, err("models error: " + t.getMessage()));
        }
    }

    private static JSONArray repairToolHistory(JSONArray srcMsgs) {
        if (srcMsgs == null || srcMsgs.length() == 0) return srcMsgs;
        JSONArray out = new JSONArray();
        Set<String> pendingToolIds = new LinkedHashSet<String>();
        Set<String> answeredToolIds = new HashSet<String>();
        try {
            for (int i = 0; i < srcMsgs.length(); i++) {
                JSONObject m = srcMsgs.optJSONObject(i);
                if (m == null) continue;
                String role = m.optString("role", "");
                if ("tool".equals(role)) {
                    String tid = m.optString("tool_call_id", "");
                    if (!tid.isEmpty() && pendingToolIds.contains(tid) && !answeredToolIds.contains(tid)) {
                        answeredToolIds.add(tid);
                        out.put(m);
                    }
                    continue;
                }
                if (!pendingToolIds.isEmpty()) {
                    for (String missingId : pendingToolIds) {
                        if (!answeredToolIds.contains(missingId)) {
                            out.put(new JSONObject()
                                    .put("role", "tool")
                                    .put("tool_call_id", missingId)
                                    .put("content", "[interrupted]"));
                        }
                    }
                    pendingToolIds.clear();
                    answeredToolIds.clear();
                }
                out.put(m);
                if ("assistant".equals(role)) {
                    JSONArray tcs = m.optJSONArray("tool_calls");
                    if (tcs != null) {
                        for (int t = 0; t < tcs.length(); t++) {
                            JSONObject tc = tcs.optJSONObject(t);
                            if (tc != null) {
                                String id = tc.optString("id", "");
                                if (!id.isEmpty()) pendingToolIds.add(id);
                            }
                        }
                    }
                }
            }
            if (!pendingToolIds.isEmpty()) {
                for (String missingId : pendingToolIds) {
                    if (!answeredToolIds.contains(missingId)) {
                        out.put(new JSONObject()
                                .put("role", "tool")
                                .put("tool_call_id", missingId)
                                .put("content", "[interrupted]"));
                    }
                }
            }
        } catch (Throwable ignored) {
            return srcMsgs;
        }
        return out;
    }

    private static JSONObject sanitizeInputSchema(JSONObject params) {
        if (params == null) {
            try {
                return new JSONObject().put("type", "object").put("properties", new JSONObject());
            } catch (Throwable ignored) {
                return new JSONObject();
            }
        }
        if (!params.has("oneOf") && !params.has("anyOf") && !params.has("allOf")) {
            return params;
        }
        try {
            JSONObject copy = new JSONObject(params.toString());
            copy.remove("oneOf");
            copy.remove("anyOf");
            copy.remove("allOf");
            return copy;
        } catch (Throwable ignored) {
            return params;
        }
    }

    private static void sanitizeOpenAITools(JSONObject body) {
        if (body == null) return;
        JSONArray tools = body.optJSONArray("tools");
        if (tools == null || tools.length() == 0) return;
        try {
            for (int i = 0; i < tools.length(); i++) {
                JSONObject t = tools.optJSONObject(i);
                if (t == null) continue;
                JSONObject fn = t.optJSONObject("function");
                if (fn != null && fn.has("parameters")) {
                    JSONObject p = fn.optJSONObject("parameters");
                    if (p != null) fn.put("parameters", sanitizeInputSchema(p));
                }
            }
        } catch (Throwable ignored) {
        }
    }

    private static boolean isPermanentErrorText(String text) {
        if (text == null || text.isEmpty()) return false;
        String low = text.toLowerCase(Locale.US);
        return low.contains("insufficient_quota")
                || low.contains("quota_exceeded")
                || low.contains("quota exceeded")
                || low.contains("out of budget")
                || low.contains("billing_error")
                || low.contains("usage_limit_reached")
                || low.contains("usage limit");
    }

    private static boolean isRateLimitText(String text) {
        if (text == null || text.isEmpty()) return false;
        if (isPermanentErrorText(text)) return false;
        String low = text.toLowerCase(Locale.US);
        return low.contains("rate_limit")
                || low.contains("rate limit")
                || low.contains("too many requests")
                || low.contains("at capacity")
                || low.contains("model_concurrency")
                || low.contains("overloaded")
                || low.contains("resource_exhausted");
    }

    private static boolean isTransientStreamErrorText(String text) {
        if (text == null || text.isEmpty()) return false;
        if (isPermanentErrorText(text)) return false;
        if (isRateLimitText(text)) return true;
        String low = text.toLowerCase(Locale.US);
        return low.contains("server_error")
                || low.contains("api_error")
                || low.contains("internal_error")
                || low.contains("provider_unavailable")
                || low.contains("service_unavailable")
                || low.contains("empty_stream")
                || low.contains("stream_error")
                || low.contains("timeout")
                || low.contains("econnreset");
    }

    private static boolean isPureAnthropicHost(String baseUrl, String model) {
        String b = baseUrl == null ? "" : baseUrl.toLowerCase(Locale.US);
        String m = model == null ? "" : model.toLowerCase(Locale.US);
        if (b.contains("api.anthropic.com")) return true;
        if (m.startsWith("claude-") && !b.contains("amd.com") && !b.contains("tokenlab")) return true;
        return false;
    }

    private static String openAIEndpoint(String baseUrl, boolean forceV1) {
        String u = AgyProviders.trimUrl(baseUrl);
        if (u.isEmpty()) u = "https://api.openai.com/v1";
        boolean hasVersion = Pattern.compile("/v\\d+(?:alpha|beta)?$", Pattern.CASE_INSENSITIVE).matcher(u).find();
        if (!hasVersion) {
            if (forceV1) {
                u = u + "/v1";
            } else {
                try {
                    String path = new URL(u).getPath();
                    if (path == null || path.isEmpty() || "/".equals(path)) {
                        u = u + "/v1";
                    }
                } catch (Throwable ignored) {
                }
            }
        }
        return u + "/chat/completions";
    }

    private static boolean isRetryableStatus(int code) {
        return code == 408 || code == 429 || code == 500 || code == 502
                || code == 503 || code == 504 || code == 524 || code == 529 || code == 0;
    }

    private static long parseRetryAfterMs(HttpURLConnection hc) {
        try {
            String ra = hc.getHeaderField("Retry-After");
            if (ra != null && !ra.trim().isEmpty()) {
                double sec = Double.parseDouble(ra.trim());
                long ms = (long) (sec * 1000.0);
                if (ms > 0) return Math.min(ms, 20000L);
            }
        } catch (Throwable ignored) {
        }
        return 0L;
    }

    private static void sleepQuiet(long ms) {
        if (ms <= 0) return;
        try {
            Thread.sleep(ms);
        } catch (InterruptedException ignored) {
            Thread.currentThread().interrupt();
        }
    }

    private static boolean shouldFallbackDualStack(int code) {
        return code == 404 || code == 405 || code == 501 || code == 401 || code == 403;
    }

    private static void handleChat(Context ctx, List<Conn> conns, String bodyStr, OutputStream out) throws IOException {
        try {
            JSONObject baseBody = new JSONObject(bodyStr);
            String reqModel = baseBody.optString("model", "");
            boolean stream = baseBody.optBoolean("stream", false);
            List<RouteMatch> candidates = findCandidates(conns, reqModel);
            if (candidates.isEmpty()) {
                writeJson(out, 400, err("No provider connection configured"));
                return;
            }
            JSONArray repaired = repairToolHistory(baseBody.optJSONArray("messages"));
            if (repaired != null) {
                baseBody.put("messages", repaired);
            }

            int lastErrCode = 502;
            String lastErrBody = err("Upstream unavailable");
            int maxRounds = candidates.size() > 1 ? 3 : 5;
            long pendingDelayMs = 0L;

            for (int round = 0; round < maxRounds; round++) {
                if (round > 0) {
                    long defaultBackoff;
                    if (round == 1) defaultBackoff = 2500L;
                    else if (round == 2) defaultBackoff = 5000L;
                    else if (round == 3) defaultBackoff = 8000L;
                    else defaultBackoff = 12000L;
                    sleepQuiet(Math.max(defaultBackoff, pendingDelayMs));
                    pendingDelayMs = 0L;
                }
                for (int ci = 0; ci < candidates.size(); ci++) {
                    RouteMatch rm = candidates.get(ci);
                    Conn conn = rm.conn;
                    String realModel = rm.realModel;
                    JSONObject reqBody = new JSONObject(baseBody.toString());
                    reqBody.put("model", realModel);

                    UpstreamResult res;
                    String effectiveProto = conn.type;
                    if ("anthropic".equals(conn.type)) {
                        String cachedDual = dualStackCache.get(conn.id);
                        boolean tryOpenAIFirst = "openai".equals(cachedDual)
                                || (cachedDual == null && !isPureAnthropicHost(conn.baseUrl, realModel));
                        if (tryOpenAIFirst) {
                            JSONObject oaiBody = new JSONObject(reqBody.toString());
                            res = openOpenAI(ctx, conn, oaiBody, realModel, stream, true);
                            if (res.conn != null && res.code >= 200 && res.code < 300) {
                                dualStackCache.put(conn.id, "openai");
                                effectiveProto = "openai";
                            } else if (shouldFallbackDualStack(res.code)) {
                                if (res.code == 404 || res.code == 405 || res.code == 501) {
                                    dualStackCache.put(conn.id, "anthropic");
                                }
                                res = openAnthropic(ctx, conn, reqBody, realModel, stream);
                                effectiveProto = "anthropic";
                            } else {
                                effectiveProto = "openai";
                            }
                        } else {
                            res = openAnthropic(ctx, conn, reqBody, realModel, stream);
                        }
                    } else if ("gemini".equals(conn.type)) {
                        res = openGemini(ctx, conn, reqBody, realModel, stream);
                    } else {
                        res = openOpenAI(ctx, conn, reqBody, realModel, stream, false);
                    }

                    if (res.conn != null && res.code >= 200 && res.code < 300) {
                        StreamOutcome outcome;
                        if ("anthropic".equals(effectiveProto)) {
                            outcome = streamAnthropicResponse(ctx, conn, res.conn, realModel, stream, out);
                        } else if ("gemini".equals(effectiveProto)) {
                            outcome = streamGeminiResponse(res.conn, realModel, stream, out);
                        } else {
                            outcome = streamOpenAIResponse(ctx, conn, res.conn, realModel, stream, out);
                        }
                        if (outcome.committed) {
                            return;
                        }
                        lastErrCode = outcome.errCode > 0 ? outcome.errCode : 502;
                        lastErrBody = outcome.errBody;
                        if (!outcome.retryable || isPermanentErrorText(lastErrBody)) {
                            writeJson(out, lastErrCode, bodyOrErr(lastErrCode, lastErrBody));
                            return;
                        }
                        continue;
                    }

                    lastErrCode = res.code > 0 ? res.code : 502;
                    lastErrBody = res.errorBody;

                    if (!isRetryableStatus(res.code) || isPermanentErrorText(lastErrBody)) {
                        writeJson(out, lastErrCode, bodyOrErr(lastErrCode, lastErrBody));
                        return;
                    }
                    if (res.retryAfterMs > pendingDelayMs) {
                        pendingDelayMs = res.retryAfterMs;
                    }
                }
            }
            writeJson(out, lastErrCode, bodyOrErr(lastErrCode, lastErrBody));
        } catch (Throwable t) {
            writeJson(out, 500, err("gateway error: " + t.getMessage()));
        }
    }

    private static void applyHeaders(HttpURLConnection hc, Conn c) {
        for (Map.Entry<String, String> e : c.headers.entrySet()) {
            hc.setRequestProperty(e.getKey(), e.getValue());
        }
    }

    private static JSONObject buildOpenAIUsage(int totalPromptTokens, int completionTokens, int cachedTokens) {
        JSONObject u = new JSONObject();
        try {
            u.put("prompt_tokens", totalPromptTokens);
            u.put("completion_tokens", completionTokens);
            u.put("total_tokens", totalPromptTokens + completionTokens);
            if (cachedTokens > 0) {
                u.put("prompt_tokens_details", new JSONObject().put("cached_tokens", cachedTokens));
            }
        } catch (Throwable ignored) {
        }
        return u;
    }

    private static boolean normalizeOpenAIUsageObject(JSONObject usage) {
        if (usage == null) return false;
        try {
            JSONObject details = usage.optJSONObject("prompt_tokens_details");
            int existingCached = details != null ? details.optInt("cached_tokens", 0) : 0;
            if (existingCached > 0) return false;

            int cached = 0;
            if (cached <= 0) cached = usage.optInt("prompt_cache_hit_tokens", 0);
            if (cached <= 0) cached = usage.optInt("cache_read_input_tokens", 0);
            if (cached <= 0) cached = usage.optInt("cached_tokens", 0);
            if (cached <= 0) cached = usage.optInt("cached_prompt_tokens", 0);
            if (cached <= 0 && details != null) {
                cached = details.optInt("cache_read_tokens", 0);
            }
            if (cached <= 0) {
                JSONObject inDetails = usage.optJSONObject("input_tokens_details");
                if (inDetails != null) {
                    cached = inDetails.optInt("cached_tokens", 0);
                }
            }
            if (cached <= 0) return false;

            if (details == null) {
                details = new JSONObject();
                usage.put("prompt_tokens_details", details);
            }
            details.put("cached_tokens", cached);
            int promptTok = usage.optInt("prompt_tokens", 0);
            if (promptTok < cached) {
                int newPrompt = promptTok + cached;
                usage.put("prompt_tokens", newPrompt);
                int compTok = usage.optInt("completion_tokens", 0);
                if (usage.optInt("total_tokens", 0) < newPrompt + compTok) {
                    usage.put("total_tokens", newPrompt + compTok);
                }
            }
            return true;
        } catch (Throwable ignored) {
            return false;
        }
    }

    private static String effortCacheKey(String connId, String model) {
        return (connId == null ? "" : connId) + "\0" + (model == null ? "" : model);
    }

    private static int effortRank(String effort) {
        if (effort == null) return -1;
        return EFFORT_LADDER.indexOf(effort.trim().toLowerCase(Locale.US));
    }

    private static List<String> getLearnedEfforts(String connId, String model) {
        if (connId == null || model == null) return null;
        ConcurrentHashMap<String, List<String>> mMap = learnedEfforts.get(connId);
        return mMap != null ? mMap.get(model) : null;
    }

    private static String clampEffortToAllowed(String requested, List<String> allowed) {
        if (requested == null || allowed == null || allowed.isEmpty()) return requested;
        String req = requested.trim().toLowerCase(Locale.US);
        if (allowed.contains(req)) return req;
        if ("none".equals(req)) return null;
        int reqRank = effortRank(req);
        String bestBelow = null;
        int bestBelowRank = -1;
        String lowestPos = null;
        int lowestPosRank = Integer.MAX_VALUE;
        for (String cand : allowed) {
            int r = effortRank(cand);
            if (r <= 0) continue;
            if (r <= reqRank && r > bestBelowRank) {
                bestBelow = cand;
                bestBelowRank = r;
            }
            if (r < lowestPosRank) {
                lowestPos = cand;
                lowestPosRank = r;
            }
        }
        return bestBelow != null ? bestBelow : lowestPos;
    }

    private static String nextLowerOpenAIEffort(String current) {
        if (current == null) return null;
        String c = current.trim().toLowerCase(Locale.US);
        if ("max".equals(c)) return "xhigh";
        if ("xhigh".equals(c)) return "high";
        if ("high".equals(c)) return "medium";
        if ("medium".equals(c)) return "low";
        return null;
    }

    private static boolean isOpenAIReasoningParamUnsupported(String lowErr) {
        return lowErr.contains("unrecognized request argument")
                || lowErr.contains("unknown field")
                || lowErr.contains("extra inputs are not permitted")
                || lowErr.contains("additional properties are not allowed")
                || lowErr.contains("does not support reasoning");
    }

    private static boolean isDeepSeekLike(String baseUrl, String model) {
        String lowModel = model == null ? "" : model.toLowerCase(Locale.US);
        String lowUrl = baseUrl == null ? "" : baseUrl.toLowerCase(Locale.US);
        return lowModel.contains("deepseek") || lowUrl.contains("deepseek");
    }

    private static UpstreamResult openOpenAI(Context ctx, Conn conn, JSONObject body, String model,
                                             boolean stream, boolean forceV1) {
        sanitizeOpenAITools(body);
        String userEffort = AgyEffort.configuredEffort(ctx, model, conn.id);
        AgyEffort.injectOpenAI(ctx, body, model, conn.id);
        if (stream && !body.has("stream_options")) {
            try {
                body.put("stream_options", new JSONObject().put("include_usage", true));
            } catch (Throwable ignored) {
            }
        }
        String cacheKey = effortCacheKey(conn.id, model);
        if (userEffort != null && isDeepSeekLike(conn.baseUrl, model)
                && !unsupportedOpenAIThinkingCache.contains(cacheKey)) {
            try {
                if (AgyEffort.isOffEffort(userEffort)) {
                    body.put("thinking", new JSONObject().put("type", "disabled"));
                } else {
                    body.put("thinking", new JSONObject().put("type", "enabled"));
                    if (body.has("top_p") && body.optDouble("top_p", 1.0) < 0.95) {
                        body.remove("top_p");
                    }
                }
            } catch (Throwable ignored) {
            }
        }

        int origMaxTokens = -1;
        int origMaxCompletionTokens = -1;
        if (userEffort != null && ("high".equals(userEffort) || "xhigh".equals(userEffort) || "max".equals(userEffort))) {
            int floor = "max".equals(userEffort) ? 32768 : ("xhigh".equals(userEffort) ? 24576 : 16384);
            try {
                if (body.has("max_tokens")) {
                    int cur = body.optInt("max_tokens", 0);
                    if (cur > 0 && cur < floor) {
                        origMaxTokens = cur;
                        body.put("max_tokens", floor);
                    }
                }
                if (body.has("max_completion_tokens")) {
                    int cur = body.optInt("max_completion_tokens", 0);
                    if (cur > 0 && cur < floor) {
                        origMaxCompletionTokens = cur;
                        body.put("max_completion_tokens", floor);
                    }
                }
            } catch (Throwable ignored) {
            }
        }

        if (body.has("reasoning_effort")) {
            String reqEffort = body.optString("reasoning_effort", "").trim().toLowerCase(Locale.US);
            if (unsupportedOpenAIEffortCache.contains(cacheKey)) {
                body.remove("reasoning_effort");
            } else {
                List<String> learned = getLearnedEfforts(conn.id, model);
                if (learned != null && !learned.isEmpty()) {
                    String clamped = clampEffortToAllowed(reqEffort, learned);
                    if (clamped == null) {
                        body.remove("reasoning_effort");
                    } else if (!clamped.equals(reqEffort)) {
                        try {
                            body.put("reasoning_effort", clamped);
                        } catch (Throwable ignored) {
                        }
                    }
                } else {
                    String cachedMax = maxOpenAIEffortCache.get(cacheKey);
                    if (cachedMax != null && !AgyEffort.isOffEffort(reqEffort)
                            && effortRank(reqEffort) > effortRank(cachedMax)) {
                        try {
                            body.put("reasoning_effort", cachedMax);
                        } catch (Throwable ignored) {
                        }
                    }
                }
            }
        }

        boolean steppedDown = false;
        Set<String> triedEfforts = new HashSet<String>();
        UpstreamResult res = null;
        for (int attempt = 0; attempt < 7; attempt++) {
            String curEffort = body.has("reasoning_effort")
                    ? body.optString("reasoning_effort", "").trim().toLowerCase(Locale.US)
                    : null;
            if (curEffort != null) triedEfforts.add(curEffort);

            res = sendOpenAI(ctx, conn, body, stream, model, forceV1);
            if (res.code >= 200 && res.code < 300) {
                if (steppedDown && curEffort != null && !curEffort.isEmpty() && !AgyEffort.isOffEffort(curEffort)) {
                    maxOpenAIEffortCache.put(cacheKey, curEffort);
                    saveEffortCaps(ctx);
                }
                return res;
            }
            if (res.code != 400 || res.errorBody == null) {
                return res;
            }
            String low = res.errorBody.toLowerCase(Locale.US);
            boolean modified = false;
            if (body.has("stream_options") && low.contains("stream_options")) {
                body.remove("stream_options");
                modified = true;
            }
            if (body.has("thinking") && (low.contains("thinking") || isOpenAIReasoningParamUnsupported(low))) {
                body.remove("thinking");
                unsupportedOpenAIThinkingCache.add(cacheKey);
                modified = true;
                continue;
            }
            if ((origMaxTokens > 0 || origMaxCompletionTokens > 0)
                    && (low.contains("max_tokens") || low.contains("max_completion_tokens"))) {
                try {
                    if (origMaxTokens > 0) {
                        body.put("max_tokens", origMaxTokens);
                        origMaxTokens = -1;
                    }
                    if (origMaxCompletionTokens > 0) {
                        body.put("max_completion_tokens", origMaxCompletionTokens);
                        origMaxCompletionTokens = -1;
                    }
                } catch (Throwable ignored) {
                }
                modified = true;
                continue;
            }
            if (curEffort != null && (low.contains("reasoning_effort") || low.contains("reasoning") || low.contains("effort"))) {
                String nextEffort = null;
                List<String> learned = getLearnedEfforts(conn.id, model);
                if (learned != null && !learned.isEmpty()) {
                    String cand = clampEffortToAllowed(curEffort, learned);
                    if (cand != null && !triedEfforts.contains(cand)) {
                        nextEffort = cand;
                    }
                }
                if (nextEffort == null && !isOpenAIReasoningParamUnsupported(low)) {
                    String step = nextLowerOpenAIEffort(curEffort);
                    while (step != null && triedEfforts.contains(step)) {
                        step = nextLowerOpenAIEffort(step);
                    }
                    nextEffort = step;
                }
                if (nextEffort != null) {
                    try {
                        body.put("reasoning_effort", nextEffort);
                        steppedDown = true;
                        modified = true;
                    } catch (Throwable ignored) {
                    }
                } else {
                    body.remove("reasoning_effort");
                    if (!AgyEffort.isOffEffort(curEffort)
                            && ("low".equals(curEffort) || isOpenAIReasoningParamUnsupported(low))) {
                        unsupportedOpenAIEffortCache.add(cacheKey);
                        saveEffortCaps(ctx);
                    }
                    modified = true;
                }
            }
            if (!modified) {
                return res;
            }
        }
        return res;
    }

    private static UpstreamResult sendOpenAI(Context ctx, Conn conn, JSONObject body, boolean stream,
                                             String model, boolean forceV1) {
        HttpURLConnection hc = null;
        try {
            String endpoint = openAIEndpoint(conn.baseUrl, forceV1);
            hc = (HttpURLConnection) new URL(endpoint).openConnection();
            hc.setRequestMethod("POST");
            hc.setDoOutput(true);
            hc.setConnectTimeout(20000);
            hc.setReadTimeout(300000);
            hc.setRequestProperty("Content-Type", "application/json");
            hc.setRequestProperty("Accept", stream ? "text/event-stream" : "application/json");
            if (!conn.apiKey.isEmpty()) {
                hc.setRequestProperty("Authorization", "Bearer " + conn.apiKey);
            }
            applyHeaders(hc, conn);

            try (OutputStream os = hc.getOutputStream()) {
                os.write(body.toString().getBytes(StandardCharsets.UTF_8));
                os.flush();
            }

            int code = hc.getResponseCode();
            if (code >= 200 && code < 300) {
                return new UpstreamResult(code, hc, null, 0L);
            }
            String errBody = readAll(hc.getErrorStream());
            long ra = parseRetryAfterMs(hc);
            if (maybeLearnEffortsFromError(conn.id, model, errBody) != null) {
                saveEffortCaps(ctx);
            }
            hc.disconnect();
            return new UpstreamResult(code, null, errBody, ra);
        } catch (Throwable t) {
            if (hc != null) hc.disconnect();
            return new UpstreamResult(0, null, err("openai connect error: " + t.getMessage()), 0L);
        }
    }

    private static boolean normalizeOpenAIDeltaOrMsg(JSONObject obj) {
        if (obj == null) return false;
        boolean changed = false;
        try {
            Object rcObj = obj.opt("reasoning_content");
            String rc = (rcObj instanceof String) ? (String) rcObj : "";
            if (rc.isEmpty()) {
                String promoted = null;
                if (obj.opt("reasoning") instanceof String && !obj.optString("reasoning", "").isEmpty()) {
                    promoted = obj.optString("reasoning");
                } else if (obj.opt("reasoning_text") instanceof String && !obj.optString("reasoning_text", "").isEmpty()) {
                    promoted = obj.optString("reasoning_text");
                } else if (obj.opt("thinking") instanceof String && !obj.optString("thinking", "").isEmpty()) {
                    promoted = obj.optString("thinking");
                }
                if (promoted != null) {
                    obj.put("reasoning_content", promoted);
                    changed = true;
                } else if (obj.isNull("reasoning_content")) {
                    obj.remove("reasoning_content");
                    changed = true;
                }
            }
            if (obj.has("reasoning")) { obj.remove("reasoning"); changed = true; }
            if (obj.has("reasoning_text")) { obj.remove("reasoning_text"); changed = true; }
            if (obj.has("thinking")) { obj.remove("thinking"); changed = true; }
            if (obj.isNull("content")) { obj.remove("content"); changed = true; }

            JSONArray tcs = obj.optJSONArray("tool_calls");
            if (tcs != null) {
                for (int i = 0; i < tcs.length(); i++) {
                    JSONObject tc = tcs.optJSONObject(i);
                    if (tc == null) continue;
                    if (!tc.has("index")) { tc.put("index", i); changed = true; }
                    if (tc.isNull("id") || "".equals(tc.optString("id", "x"))) { tc.remove("id"); changed = true; }
                    if (tc.isNull("type") || "".equals(tc.optString("type", "x"))) { tc.remove("type"); changed = true; }
                    if (tc.has("id") && !tc.has("type")) { tc.put("type", "function"); changed = true; }
                    JSONObject fn = tc.optJSONObject("function");
                    if (fn != null) {
                        if (fn.isNull("name") || "".equals(fn.optString("name", "x"))) { fn.remove("name"); changed = true; }
                        if (fn.isNull("arguments")) { fn.put("arguments", ""); changed = true; }
                    }
                }
            }
        } catch (Throwable ignored) {
        }
        return changed;
    }

    private static boolean chunkHasRealPayload(JSONObject jo) {
        JSONArray choices = jo.optJSONArray("choices");
        if (choices == null || choices.length() == 0) return false;
        JSONObject c0 = choices.optJSONObject(0);
        if (c0 == null) return false;
        JSONObject d = c0.optJSONObject("delta");
        if (d == null) return false;
        if (!d.optString("content", "").isEmpty()) return true;
        if (!d.optString("reasoning_content", "").isEmpty()) return true;
        JSONArray tcs = d.optJSONArray("tool_calls");
        return tcs != null && tcs.length() > 0;
    }

    private static StreamOutcome streamOpenAIResponse(Context ctx, Conn conn, HttpURLConnection hc,
                                                      String model, boolean stream, OutputStream out) throws IOException {
        Writer w = null;
        try {
            if (!stream) {
                String respBody = readAll(hc.getInputStream());
                try {
                    JSONObject jo = new JSONObject(respBody);
                    if (jo.has("error") || "error".equals(jo.optString("type"))) {
                        boolean learnedEffort = maybeLearnEffortsFromError(conn.id, model, respBody) != null;
                        if (learnedEffort) saveEffortCaps(ctx);
                        int code = isRateLimitText(respBody) ? 429 : 400;
                        return StreamOutcome.earlyErr(code, respBody,
                                learnedEffort || isTransientStreamErrorText(respBody));
                    }
                    boolean changed = normalizeOpenAIUsageObject(jo.optJSONObject("usage"));
                    JSONArray choices = jo.optJSONArray("choices");
                    if (choices != null) {
                        for (int i = 0; i < choices.length(); i++) {
                            JSONObject ch = choices.optJSONObject(i);
                            if (ch == null) continue;
                            if ("function_call".equals(ch.optString("finish_reason"))) {
                                ch.put("finish_reason", "tool_calls");
                                changed = true;
                            }
                            if (normalizeOpenAIDeltaOrMsg(ch.optJSONObject("message"))) changed = true;
                        }
                    }
                    if (changed) respBody = jo.toString();
                } catch (Throwable ignored) {
                }
                writeJson(out, 200, respBody);
                return StreamOutcome.ok();
            }

            boolean sawRealPayload = false;
            List<String> pendingInitLines = new ArrayList<String>();
            String chatId = "chatcmpl-" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);

            try (BufferedReader br = new BufferedReader(
                    new InputStreamReader(hc.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = br.readLine()) != null) {
                    if (!line.startsWith("data:")) {
                        continue;
                    }
                    String payload = line.substring(5).trim();
                    if (payload.isEmpty()) continue;
                    if ("[DONE]".equals(payload)) {
                        if (!sawRealPayload) {
                            return StreamOutcome.earlyErr(502,
                                    err("agy-gateway: upstream ended SSE stream with no output"), true);
                        }
                        if (w != null) {
                            w.write("data: [DONE]\n\n");
                            w.flush();
                        }
                        return StreamOutcome.ok();
                    }
                    if (!payload.startsWith("{")) continue;
                    try {
                        JSONObject jo = new JSONObject(payload);
                        JSONObject detail = jo.optJSONObject("detail");
                        boolean isErrObj = jo.has("error") || "error".equals(jo.optString("type"))
                                || (detail != null && detail.has("error"));
                        if (isErrObj) {
                            if (w == null) {
                                boolean learnedEffort = maybeLearnEffortsFromError(conn.id, model, payload) != null;
                                if (learnedEffort) saveEffortCaps(ctx);
                                int errCode = isRateLimitText(payload) ? 429 : 400;
                                return StreamOutcome.earlyErr(errCode, payload,
                                        learnedEffort || isTransientStreamErrorText(payload));
                            }
                            JSONObject errObj = jo.optJSONObject("error");
                            String msg = errObj != null ? errObj.optString("message", payload) : payload;
                            w.write(openAIChunk(chatId, model,
                                    new JSONObject().put("content", "\n\n[Upstream error: " + msg + "]"), "stop"));
                            w.write("data: [DONE]\n\n");
                            w.flush();
                            return StreamOutcome.ok();
                        }

                        boolean changed = normalizeOpenAIUsageObject(jo.optJSONObject("usage"));
                        JSONArray choices = jo.optJSONArray("choices");
                        if (choices != null && choices.length() > 0) {
                            JSONObject c0 = choices.optJSONObject(0);
                            if (c0 != null) {
                                if ("function_call".equals(c0.optString("finish_reason"))) {
                                    c0.put("finish_reason", "tool_calls");
                                    changed = true;
                                }
                                if (normalizeOpenAIDeltaOrMsg(c0.optJSONObject("delta"))) {
                                    changed = true;
                                }
                            }
                        }
                        String outLine = "data: " + (changed ? jo.toString() : payload) + "\n\n";
                        if (!sawRealPayload && chunkHasRealPayload(jo)) {
                            sawRealPayload = true;
                            if (w == null) {
                                w = beginSse(out);
                                for (String pl : pendingInitLines) {
                                    w.write(pl);
                                }
                                pendingInitLines.clear();
                            }
                        }
                        if (w != null) {
                            w.write(outLine);
                            w.flush();
                        } else if (pendingInitLines.size() < 4) {
                            pendingInitLines.add(outLine);
                        }
                    } catch (Throwable ignored) {
                    }
                }
            }
            if (w == null || !sawRealPayload) {
                return StreamOutcome.earlyErr(502,
                        err("agy-gateway: upstream ended SSE stream with no output"), true);
            }
            w.write("data: [DONE]\n\n");
            w.flush();
            return StreamOutcome.ok();
        } catch (Throwable t) {
            Log.w(TAG, "streamOpenAIResponse error: " + t.getMessage());
            if (w != null) return StreamOutcome.ok();
            return StreamOutcome.earlyErr(502, err("agy-gateway: openai stream error: " + t.getMessage()), true);
        } finally {
            hc.disconnect();
        }
    }

    private static JSONObject buildAnthropicBody(Context ctx, Conn conn, JSONObject body, String model,
                                                 boolean stream, boolean withCacheControl) throws Exception {
        JSONObject anth = new JSONObject();
        anth.put("model", model);
        anth.put("stream", stream);
        int maxTok = body.optInt("max_tokens", body.optInt("max_completion_tokens", 16384));
        if (maxTok <= 0) maxTok = 16384;
        anth.put("max_tokens", maxTok);
        if (body.has("temperature")) anth.put("temperature", body.optDouble("temperature"));
        if (body.has("top_p")) anth.put("top_p", body.optDouble("top_p"));

        JSONArray srcMsgs = body.optJSONArray("messages");
        StringBuilder sysBuf = new StringBuilder();
        JSONArray dstMsgs = new JSONArray();
        if (srcMsgs != null) {
            for (int i = 0; i < srcMsgs.length(); i++) {
                JSONObject m = srcMsgs.optJSONObject(i);
                if (m == null) continue;
                String role = m.optString("role", "user");
                Object rawContent = m.opt("content");
                if ("system".equals(role) || "developer".equals(role)) {
                    String txt = extractText(rawContent);
                    if (!txt.isEmpty()) {
                        if (sysBuf.length() > 0) sysBuf.append("\n\n");
                        sysBuf.append(txt);
                    }
                    continue;
                }
                if ("tool".equals(role)) {
                    JSONObject tr = new JSONObject();
                    tr.put("type", "tool_result");
                    tr.put("tool_use_id", m.optString("tool_call_id", "tool_0"));
                    tr.put("content", extractText(rawContent));
                    appendAnthropicMsg(dstMsgs, "user", new JSONArray().put(tr));
                    continue;
                }
                if ("assistant".equals(role)) {
                    JSONArray blocks = new JSONArray();
                    String txt = extractText(rawContent);
                    if (!txt.isEmpty()) {
                        blocks.put(new JSONObject().put("type", "text").put("text", txt));
                    }
                    JSONArray tcs = m.optJSONArray("tool_calls");
                    if (tcs != null) {
                        for (int t = 0; t < tcs.length(); t++) {
                            JSONObject tc = tcs.optJSONObject(t);
                            if (tc == null) continue;
                            JSONObject fn = tc.optJSONObject("function");
                            if (fn == null) continue;
                            JSONObject tu = new JSONObject();
                            tu.put("type", "tool_use");
                            tu.put("id", tc.optString("id", "tc_" + t));
                            tu.put("name", fn.optString("name", "tool"));
                            JSONObject argsObj;
                            try {
                                argsObj = new JSONObject(fn.optString("arguments", "{}"));
                            } catch (Throwable e) {
                                argsObj = new JSONObject();
                            }
                            tu.put("input", argsObj);
                            blocks.put(tu);
                        }
                    }
                    if (blocks.length() == 0) {
                        blocks.put(new JSONObject().put("type", "text").put("text", " "));
                    }
                    appendAnthropicMsg(dstMsgs, "assistant", blocks);
                    continue;
                }
                JSONArray uBlocks;
                if (rawContent instanceof JSONArray) {
                    uBlocks = convertUserContent((JSONArray) rawContent, false);
                } else {
                    uBlocks = new JSONArray().put(new JSONObject()
                            .put("type", "text").put("text", String.valueOf(rawContent == null ? "" : rawContent)));
                }
                appendAnthropicMsg(dstMsgs, "user", uBlocks);
            }
        }
        if (sysBuf.length() > 0) {
            if (withCacheControl) {
                JSONObject sysBlock = new JSONObject()
                        .put("type", "text")
                        .put("text", sysBuf.toString())
                        .put("cache_control", new JSONObject().put("type", "ephemeral"));
                anth.put("system", new JSONArray().put(sysBlock));
            } else {
                anth.put("system", sysBuf.toString());
            }
        }
        if (withCacheControl && dstMsgs.length() > 0) {
            for (int i = dstMsgs.length() - 1; i >= 0; i--) {
                JSONObject msg = dstMsgs.optJSONObject(i);
                if (msg != null && "user".equals(msg.optString("role"))) {
                    JSONArray blks = msg.optJSONArray("content");
                    if (blks != null && blks.length() > 0) {
                        JSONObject lastBlk = blks.optJSONObject(blks.length() - 1);
                        if (lastBlk != null && (!"text".equals(lastBlk.optString("type"))
                                || !lastBlk.optString("text", "").isEmpty())) {
                            lastBlk.put("cache_control", new JSONObject().put("type", "ephemeral"));
                        }
                    }
                    break;
                }
            }
        }
        anth.put("messages", dstMsgs);

        JSONArray srcTools = body.optJSONArray("tools");
        if (srcTools != null && srcTools.length() > 0) {
            JSONArray dstTools = new JSONArray();
            for (int i = 0; i < srcTools.length(); i++) {
                JSONObject t = srcTools.optJSONObject(i);
                if (t == null) continue;
                JSONObject fn = t.optJSONObject("function");
                if (fn == null) continue;
                JSONObject dt = new JSONObject();
                dt.put("name", fn.optString("name", ""));
                if (fn.has("description")) dt.put("description", fn.optString("description", ""));
                JSONObject params = fn.optJSONObject("parameters");
                dt.put("input_schema", sanitizeInputSchema(params));
                dstTools.put(dt);
            }
            if (dstTools.length() > 0) {
                if (withCacheControl) {
                    JSONObject lastTool = dstTools.optJSONObject(dstTools.length() - 1);
                    if (lastTool != null) {
                        lastTool.put("cache_control", new JSONObject().put("type", "ephemeral"));
                    }
                }
                anth.put("tools", dstTools);
            }
        }

        AgyEffort.injectAnthropic(ctx, anth, model, conn.id);
        return anth;
    }

    private static int nextLowerAnthropicBudget(int current) {
        for (int b : ANTHROPIC_BUDGET_LADDER) {
            if (b < current) return b;
        }
        return 0;
    }

    private static int recommendedAnthropicMaxTokens(int budget) {
        if (budget >= 32768) return budget + 8192;
        if (budget >= 16384) return 20480;
        if (budget >= 8192) return 16384;
        if (budget >= 4096) return 8192;
        if (budget >= 2048) return 4096;
        return 2048;
    }

    private static UpstreamResult openAnthropic(Context ctx, Conn conn, JSONObject body, String model,
                                                boolean stream) {
        try {
            String cacheKey = effortCacheKey(conn.id, model);
            boolean withCache = true;
            JSONObject anth = buildAnthropicBody(ctx, conn, body, model, stream, withCache);
            Integer cachedMaxBudget = maxAnthropicBudgetCache.get(cacheKey);
            if (cachedMaxBudget != null && cachedMaxBudget > 0) {
                JSONObject th = anth.optJSONObject("thinking");
                if (th != null && "enabled".equals(th.optString("type")) && th.optInt("budget_tokens", 0) > cachedMaxBudget) {
                    th.put("budget_tokens", cachedMaxBudget.intValue());
                    anth.put("max_tokens", recommendedAnthropicMaxTokens(cachedMaxBudget.intValue()));
                }
            }

            boolean steppedDown = false;
            UpstreamResult res = null;
            for (int attempt = 0; attempt < 7; attempt++) {
                res = sendAnthropic(ctx, conn, anth, stream, model);
                if (res.code >= 200 && res.code < 300) {
                    if (steppedDown) {
                        JSONObject th = anth.optJSONObject("thinking");
                        int acceptedBudget = (th != null && "enabled".equals(th.optString("type")))
                                ? th.optInt("budget_tokens", 0) : 0;
                        if (acceptedBudget > 0) {
                            maxAnthropicBudgetCache.put(cacheKey, acceptedBudget);
                            saveEffortCaps(ctx);
                        }
                    }
                    return res;
                }
                if (res.code != 400 || res.errorBody == null) {
                    return res;
                }
                String low = res.errorBody.toLowerCase(Locale.US);
                if (withCache && (low.contains("cache_control") || (low.contains("system") && low.contains("string")))) {
                    withCache = false;
                    JSONObject prevThinking = anth.optJSONObject("thinking");
                    int prevMaxTok = anth.optInt("max_tokens", 16384);
                    anth = buildAnthropicBody(ctx, conn, body, model, stream, false);
                    if (prevThinking != null) {
                        anth.put("thinking", prevThinking);
                        anth.put("max_tokens", prevMaxTok);
                    } else {
                        anth.remove("thinking");
                    }
                    continue;
                }
                if (anth.has("thinking")
                        && (low.contains("thinking") || low.contains("budget_tokens") || low.contains("max_tokens"))) {
                    JSONObject th = anth.optJSONObject("thinking");
                    boolean unsupported = low.contains("does not support thinking")
                            || low.contains("thinking is not supported")
                            || low.contains("unknown field")
                            || low.contains("extra inputs are not permitted");
                    if (!unsupported && th != null && "enabled".equals(th.optString("type"))) {
                        int curBudget = th.optInt("budget_tokens", 0);
                        int nextBudget = nextLowerAnthropicBudget(curBudget);
                        if (nextBudget > 0) {
                            th.put("budget_tokens", nextBudget);
                            anth.put("max_tokens", recommendedAnthropicMaxTokens(nextBudget));
                            steppedDown = true;
                            continue;
                        }
                    }
                    anth.remove("thinking");
                    continue;
                }
                return res;
            }
            return res;
        } catch (Throwable t) {
            return new UpstreamResult(500, null, err("anthropic build error: " + t.getMessage()), 0L);
        }
    }

    private static UpstreamResult sendAnthropic(Context ctx, Conn conn, JSONObject anth, boolean stream, String model) {
        HttpURLConnection hc = null;
        try {
            String endpoint = conn.baseUrl.endsWith("/v1")
                    ? (conn.baseUrl + "/messages")
                    : (conn.baseUrl + "/v1/messages");
            hc = (HttpURLConnection) new URL(endpoint).openConnection();
            hc.setRequestMethod("POST");
            hc.setDoOutput(true);
            hc.setConnectTimeout(20000);
            hc.setReadTimeout(300000);
            hc.setRequestProperty("Content-Type", "application/json");
            hc.setRequestProperty("Accept", stream ? "text/event-stream" : "application/json");
            hc.setRequestProperty("anthropic-version", "2023-06-01");
            hc.setRequestProperty("User-Agent", "Eta");
            if (!conn.apiKey.isEmpty()) {
                hc.setRequestProperty("x-api-key", conn.apiKey);
            }
            applyHeaders(hc, conn);

            try (OutputStream os = hc.getOutputStream()) {
                os.write(anth.toString().getBytes(StandardCharsets.UTF_8));
                os.flush();
            }

            int code = hc.getResponseCode();
            if (code >= 200 && code < 300) {
                return new UpstreamResult(code, hc, null, 0L);
            }
            String errBody = readAll(hc.getErrorStream());
            long ra = parseRetryAfterMs(hc);
            if (maybeLearnEffortsFromError(conn.id, model, errBody) != null) {
                saveEffortCaps(ctx);
            }
            hc.disconnect();
            return new UpstreamResult(code, null, errBody, ra);
        } catch (Throwable t) {
            if (hc != null) hc.disconnect();
            return new UpstreamResult(0, null, err("anthropic connect error: " + t.getMessage()), 0L);
        }
    }

    private static StreamOutcome streamAnthropicResponse(Context ctx, Conn conn, HttpURLConnection hc,
                                                         String model, boolean stream,
                                                         OutputStream out) throws IOException {
        Writer w = null;
        try {
            String chatId = "chatcmpl-" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
            if (!stream) {
                String respStr = readAll(hc.getInputStream());
                JSONObject aResp = new JSONObject(respStr);
                if ("error".equals(aResp.optString("type")) || aResp.has("error")) {
                    boolean learnedEffort = maybeLearnEffortsFromError(conn.id, model, respStr) != null;
                    if (learnedEffort) saveEffortCaps(ctx);
                    int errCode = isRateLimitText(respStr) ? 429 : 400;
                    return StreamOutcome.earlyErr(errCode, respStr,
                            learnedEffort || isTransientStreamErrorText(respStr));
                }
                JSONObject oa = new JSONObject();
                oa.put("id", chatId);
                oa.put("object", "chat.completion");
                oa.put("created", System.currentTimeMillis() / 1000L);
                oa.put("model", model);

                StringBuilder textOut = new StringBuilder();
                StringBuilder thinkOut = new StringBuilder();
                JSONArray tcOut = new JSONArray();
                JSONArray contentArr = aResp.optJSONArray("content");
                if (contentArr != null) {
                    for (int i = 0; i < contentArr.length(); i++) {
                        JSONObject blk = contentArr.optJSONObject(i);
                        if (blk == null) continue;
                        String bt = blk.optString("type", "");
                        if ("text".equals(bt)) {
                            textOut.append(blk.optString("text", ""));
                        } else if ("thinking".equals(bt)) {
                            thinkOut.append(blk.optString("thinking", ""));
                        } else if ("tool_use".equals(bt)) {
                            JSONObject tc = new JSONObject();
                            tc.put("id", blk.optString("id", "tc_" + i));
                            tc.put("type", "function");
                            JSONObject fn = new JSONObject();
                            fn.put("name", blk.optString("name", ""));
                            Object inp = blk.opt("input");
                            fn.put("arguments", inp != null ? inp.toString() : "{}");
                            tc.put("function", fn);
                            tcOut.put(tc);
                        }
                    }
                }
                JSONObject msg = new JSONObject();
                msg.put("role", "assistant");
                msg.put("content", textOut.length() > 0 ? textOut.toString() : JSONObject.NULL);
                if (thinkOut.length() > 0) msg.put("reasoning_content", thinkOut.toString());
                if (tcOut.length() > 0) msg.put("tool_calls", tcOut);

                String sr = aResp.optString("stop_reason", "end_turn");
                String fr = "tool_use".equals(sr) ? "tool_calls" : ("max_tokens".equals(sr) ? "length" : "stop");
                oa.put("choices", new JSONArray().put(new JSONObject()
                        .put("index", 0)
                        .put("message", msg)
                        .put("finish_reason", fr)));
                JSONObject u = aResp.optJSONObject("usage");
                if (u != null) {
                    int inTok = u.optInt("input_tokens", 0);
                    int cacheRead = u.optInt("cache_read_input_tokens", 0);
                    int cacheCreate = u.optInt("cache_creation_input_tokens", 0);
                    int outTok = u.optInt("output_tokens", 0);
                    int totalPrompt = inTok + cacheRead + cacheCreate;
                    oa.put("usage", buildOpenAIUsage(totalPrompt, outTok, cacheRead));
                }
                writeJson(out, 200, oa.toString());
                return StreamOutcome.ok();
            }

            int toolIdx = -1;
            Map<Integer, Integer> blockToToolIdx = new HashMap<Integer, Integer>();
            int inputTokens = 0;
            int cacheReadTokens = 0;
            int cacheCreateTokens = 0;
            int completionTokens = 0;
            String finishReason = "stop";

            try (BufferedReader br = new BufferedReader(
                    new InputStreamReader(hc.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = br.readLine()) != null) {
                    if (!line.startsWith("data:")) continue;
                    String payload = line.substring(5).trim();
                    if (payload.isEmpty() || "[DONE]".equals(payload)) continue;
                    try {
                        JSONObject ev = new JSONObject(payload);
                        String evType = ev.optString("type", "");
                        if ("error".equals(evType) || ev.has("error")) {
                            if (w == null) {
                                boolean learnedEffort = maybeLearnEffortsFromError(conn.id, model, payload) != null;
                                if (learnedEffort) saveEffortCaps(ctx);
                                int errCode = isRateLimitText(payload) ? 429 : 400;
                                return StreamOutcome.earlyErr(errCode, payload,
                                        learnedEffort || isTransientStreamErrorText(payload));
                            }
                            JSONObject errObj = ev.optJSONObject("error");
                            String msg = errObj != null ? errObj.optString("message", payload) : payload;
                            w.write(openAIChunk(chatId, model,
                                    new JSONObject().put("content", "\n\n[Upstream error: " + msg + "]"), "stop"));
                            w.write("data: [DONE]\n\n");
                            w.flush();
                            return StreamOutcome.ok();
                        }
                        if ("message_start".equals(evType)) {
                            JSONObject m = ev.optJSONObject("message");
                            JSONObject u = m != null ? m.optJSONObject("usage") : null;
                            if (u != null) {
                                int iv = u.optInt("input_tokens", 0);
                                int cr = u.optInt("cache_read_input_tokens", 0);
                                int cc = u.optInt("cache_creation_input_tokens", 0);
                                int ov = u.optInt("output_tokens", 0);
                                if (iv > 0) inputTokens = iv;
                                if (cr > 0) cacheReadTokens = cr;
                                if (cc > 0) cacheCreateTokens = cc;
                                if (ov > 0) completionTokens = ov;
                            }
                        } else if ("content_block_start".equals(evType)) {
                            int idx = ev.optInt("index", 0);
                            JSONObject blk = ev.optJSONObject("content_block");
                            if (blk != null) {
                                String bt = blk.optString("type", "");
                                if ("text".equals(bt)) {
                                    String txt = blk.optString("text", "");
                                    if (!txt.isEmpty()) {
                                        if (w == null) {
                                            w = beginSse(out);
                                            w.write(openAIChunk(chatId, model, new JSONObject().put("role", "assistant"), null));
                                        }
                                        w.write(openAIChunk(chatId, model, new JSONObject().put("content", txt), null));
                                        w.flush();
                                    }
                                } else if ("thinking".equals(bt)) {
                                    String th = blk.optString("thinking", "");
                                    if (!th.isEmpty()) {
                                        if (w == null) {
                                            w = beginSse(out);
                                            w.write(openAIChunk(chatId, model, new JSONObject().put("role", "assistant"), null));
                                        }
                                        w.write(openAIChunk(chatId, model, new JSONObject().put("reasoning_content", th), null));
                                        w.flush();
                                    }
                                } else if ("tool_use".equals(bt)) {
                                    toolIdx++;
                                    blockToToolIdx.put(idx, toolIdx);
                                    String initArgs = "";
                                    JSONObject inpObj = blk.optJSONObject("input");
                                    if (inpObj != null && inpObj.length() > 0) {
                                        initArgs = inpObj.toString();
                                    }
                                    JSONObject fn = new JSONObject()
                                            .put("name", blk.optString("name", ""))
                                            .put("arguments", initArgs);
                                    JSONObject tc = new JSONObject()
                                            .put("index", toolIdx)
                                            .put("id", blk.optString("id", "tc_" + toolIdx))
                                            .put("type", "function")
                                            .put("function", fn);
                                    JSONObject delta = new JSONObject()
                                            .put("tool_calls", new JSONArray().put(tc));
                                    if (w == null) {
                                        w = beginSse(out);
                                        w.write(openAIChunk(chatId, model, new JSONObject().put("role", "assistant"), null));
                                    }
                                    w.write(openAIChunk(chatId, model, delta, null));
                                    w.flush();
                                }
                            }
                        } else if ("content_block_delta".equals(evType)) {
                            int idx = ev.optInt("index", 0);
                            JSONObject d = ev.optJSONObject("delta");
                            if (d == null) continue;
                            String dt = d.optString("type", "");
                            if ("text_delta".equals(dt)) {
                                String txt = d.optString("text", "");
                                if (!txt.isEmpty()) {
                                    if (w == null) {
                                        w = beginSse(out);
                                        w.write(openAIChunk(chatId, model, new JSONObject().put("role", "assistant"), null));
                                    }
                                    w.write(openAIChunk(chatId, model, new JSONObject().put("content", txt), null));
                                    w.flush();
                                }
                            } else if ("thinking_delta".equals(dt)) {
                                String th = d.optString("thinking", "");
                                if (!th.isEmpty()) {
                                    if (w == null) {
                                        w = beginSse(out);
                                        w.write(openAIChunk(chatId, model, new JSONObject().put("role", "assistant"), null));
                                    }
                                    w.write(openAIChunk(chatId, model, new JSONObject().put("reasoning_content", th), null));
                                    w.flush();
                                }
                            } else if ("input_json_delta".equals(dt)) {
                                Integer ti = blockToToolIdx.get(idx);
                                if (ti != null) {
                                    String pj = d.optString("partial_json", "");
                                    JSONObject tc = new JSONObject()
                                            .put("index", ti.intValue())
                                            .put("function", new JSONObject().put("arguments", pj));
                                    if (w == null) {
                                        w = beginSse(out);
                                        w.write(openAIChunk(chatId, model, new JSONObject().put("role", "assistant"), null));
                                    }
                                    w.write(openAIChunk(chatId, model,
                                            new JSONObject().put("tool_calls", new JSONArray().put(tc)), null));
                                    w.flush();
                                }
                            }
                        } else if ("message_delta".equals(evType)) {
                            JSONObject d = ev.optJSONObject("delta");
                            if (d != null) {
                                String sr = d.optString("stop_reason", "");
                                if ("tool_use".equals(sr)) finishReason = "tool_calls";
                                else if ("max_tokens".equals(sr)) finishReason = "length";
                            }
                            JSONObject u = ev.optJSONObject("usage");
                            if (u != null) {
                                int iv = u.optInt("input_tokens", 0);
                                int cr = u.optInt("cache_read_input_tokens", 0);
                                int cc = u.optInt("cache_creation_input_tokens", 0);
                                if (iv > 0) inputTokens = iv;
                                if (cr > 0) cacheReadTokens = cr;
                                if (cc > 0) cacheCreateTokens = cc;
                                if (u.has("output_tokens")) {
                                    completionTokens = u.optInt("output_tokens", completionTokens);
                                }
                            }
                        }
                    } catch (Throwable ignored) {
                    }
                }
            }
            if (w == null) {
                return StreamOutcome.earlyErr(502,
                        err("agy-gateway: anthropic upstream ended SSE stream with no output"), true);
            }
            int totalPrompt = inputTokens + cacheReadTokens + cacheCreateTokens;
            JSONObject finishChunk = new JSONObject();
            finishChunk.put("id", chatId);
            finishChunk.put("object", "chat.completion.chunk");
            finishChunk.put("created", System.currentTimeMillis() / 1000L);
            finishChunk.put("model", model);
            finishChunk.put("choices", new JSONArray().put(new JSONObject()
                    .put("index", 0)
                    .put("delta", new JSONObject())
                    .put("finish_reason", finishReason)));
            if (totalPrompt > 0 || completionTokens > 0) {
                finishChunk.put("usage", buildOpenAIUsage(totalPrompt, completionTokens, cacheReadTokens));
            }
            w.write("data: " + finishChunk.toString() + "\n\ndata: [DONE]\n\n");
            w.flush();
            return StreamOutcome.ok();
        } catch (Throwable t) {
            Log.w(TAG, "streamAnthropicResponse error: " + t.getMessage());
            if (w != null) return StreamOutcome.ok();
            return StreamOutcome.earlyErr(502, err("agy-gateway: anthropic stream error: " + t.getMessage()), true);
        } finally {
            hc.disconnect();
        }
    }

    private static void appendGeminiMsg(JSONArray contents, String role, JSONArray parts) {
        try {
            if (contents.length() > 0) {
                JSONObject prev = contents.optJSONObject(contents.length() - 1);
                if (prev != null && role.equals(prev.optString("role"))) {
                    JSONArray prevParts = prev.optJSONArray("parts");
                    if (prevParts != null) {
                        for (int i = 0; i < parts.length(); i++) {
                            prevParts.put(parts.opt(i));
                        }
                        return;
                    }
                }
            }
            contents.put(new JSONObject().put("role", role).put("parts", parts));
        } catch (Throwable ignored) {
        }
    }

    private static UpstreamResult openGemini(Context ctx, Conn conn, JSONObject body, String model,
                                             boolean stream) {
        HttpURLConnection hc = null;
        try {
            JSONObject gem = new JSONObject();
            JSONArray contents = new JSONArray();
            StringBuilder sysBuf = new StringBuilder();
            Map<String, String> toolIdToName = new HashMap<String, String>();
            JSONArray srcMsgs = body.optJSONArray("messages");
            if (srcMsgs != null) {
                for (int i = 0; i < srcMsgs.length(); i++) {
                    JSONObject m = srcMsgs.optJSONObject(i);
                    if (m == null) continue;
                    String role = m.optString("role", "user");
                    Object rawContent = m.opt("content");
                    if ("system".equals(role) || "developer".equals(role)) {
                        String txt = extractText(rawContent);
                        if (!txt.isEmpty()) {
                            if (sysBuf.length() > 0) sysBuf.append("\n\n");
                            sysBuf.append(txt);
                        }
                        continue;
                    }
                    if ("tool".equals(role)) {
                        String callId = m.optString("tool_call_id", "");
                        String fnName = m.optString("name", "");
                        if (fnName.isEmpty() && !callId.isEmpty() && toolIdToName.containsKey(callId)) {
                            fnName = toolIdToName.get(callId);
                        }
                        if (fnName.isEmpty()) fnName = callId.isEmpty() ? "tool" : callId;
                        JSONObject fr = new JSONObject();
                        fr.put("name", fnName);
                        JSONObject respObj = new JSONObject();
                        respObj.put("result", extractText(rawContent));
                        fr.put("response", respObj);
                        JSONArray parts = new JSONArray().put(new JSONObject().put("functionResponse", fr));
                        appendGeminiMsg(contents, "user", parts);
                        continue;
                    }
                    if ("assistant".equals(role)) {
                        JSONArray parts = new JSONArray();
                        String txt = extractText(rawContent);
                        if (!txt.isEmpty()) parts.put(new JSONObject().put("text", txt));
                        JSONArray tcs = m.optJSONArray("tool_calls");
                        if (tcs != null) {
                            for (int t = 0; t < tcs.length(); t++) {
                                JSONObject tc = tcs.optJSONObject(t);
                                if (tc == null) continue;
                                JSONObject fn = tc.optJSONObject("function");
                                if (fn == null) continue;
                                String name = fn.optString("name", "");
                                String id = tc.optString("id", "");
                                if (!id.isEmpty() && !name.isEmpty()) {
                                    toolIdToName.put(id, name);
                                }
                                JSONObject fc = new JSONObject();
                                fc.put("name", name);
                                try {
                                    fc.put("args", new JSONObject(fn.optString("arguments", "{}")));
                                } catch (Throwable e) {
                                    fc.put("args", new JSONObject());
                                }
                                parts.put(new JSONObject().put("functionCall", fc));
                            }
                        }
                        if (parts.length() > 0) {
                            appendGeminiMsg(contents, "model", parts);
                        }
                        continue;
                    }
                    JSONArray parts = rawContent instanceof JSONArray
                            ? convertUserContent((JSONArray) rawContent, true)
                            : new JSONArray().put(new JSONObject().put("text", String.valueOf(rawContent == null ? "" : rawContent)));
                    appendGeminiMsg(contents, "user", parts);
                }
            }
            if (sysBuf.length() > 0) {
                gem.put("systemInstruction", new JSONObject().put("parts",
                        new JSONArray().put(new JSONObject().put("text", sysBuf.toString()))));
            }
            gem.put("contents", contents);

            JSONObject genCfg = new JSONObject();
            if (body.has("temperature")) genCfg.put("temperature", body.optDouble("temperature"));
            if (body.has("top_p")) genCfg.put("topP", body.optDouble("top_p"));
            if (body.has("max_tokens")) genCfg.put("maxOutputTokens", body.optInt("max_tokens"));
            if (genCfg.length() > 0) gem.put("generationConfig", genCfg);

            JSONArray srcTools = body.optJSONArray("tools");
            if (srcTools != null && srcTools.length() > 0) {
                JSONArray decls = new JSONArray();
                for (int i = 0; i < srcTools.length(); i++) {
                    JSONObject t = srcTools.optJSONObject(i);
                    if (t == null) continue;
                    JSONObject fn = t.optJSONObject("function");
                    if (fn == null) continue;
                    JSONObject d = new JSONObject();
                    d.put("name", fn.optString("name", ""));
                    if (fn.has("description")) d.put("description", fn.optString("description", ""));
                    JSONObject params = fn.optJSONObject("parameters");
                    if (params != null) d.put("parameters", cleanGeminiSchema(params));
                    decls.put(d);
                }
                if (decls.length() > 0) {
                    gem.put("tools", new JSONArray().put(new JSONObject().put("functionDeclarations", decls)));
                }
            }

            AgyEffort.injectGemini(ctx, gem, model, conn.id);

            String cacheKey = effortCacheKey(conn.id, model);
            String cachedGemMax = maxGeminiLevelCache.get(cacheKey);
            if (cachedGemMax != null) {
                JSONObject gc = gem.optJSONObject("generationConfig");
                JSONObject tc = gc != null ? gc.optJSONObject("thinkingConfig") : null;
                if (tc != null && tc.has("thinkingLevel")) {
                    String curLvl = tc.optString("thinkingLevel", "").toLowerCase(Locale.US);
                    int curIdx = GEMINI_LEVEL_LADDER.indexOf(curLvl);
                    int maxIdx = GEMINI_LEVEL_LADDER.indexOf(cachedGemMax);
                    if (curIdx >= 0 && maxIdx >= 0 && curIdx < maxIdx) {
                        tc.put("thinkingLevel", cachedGemMax);
                    }
                }
            }

            String cleanModel = model.startsWith("models/") ? model.substring("models/".length()) : model;
            String action = stream ? "streamGenerateContent?alt=sse&key=" : "generateContent?key=";
            String endpoint = conn.baseUrl + "/models/" + cleanModel + ":" + action + conn.apiKey;

            boolean steppedDown = false;
            UpstreamResult res = null;
            for (int attempt = 0; attempt < 4; attempt++) {
                res = sendGemini(conn, endpoint, gem, stream);
                if (res.code >= 200 && res.code < 300) {
                    if (steppedDown) {
                        JSONObject gc = gem.optJSONObject("generationConfig");
                        JSONObject tc = gc != null ? gc.optJSONObject("thinkingConfig") : null;
                        String accLvl = tc != null ? tc.optString("thinkingLevel", "") : "";
                        if (!accLvl.isEmpty()) {
                            maxGeminiLevelCache.put(cacheKey, accLvl);
                            saveEffortCaps(ctx);
                        }
                    }
                    return res;
                }
                if (res.code != 400 || res.errorBody == null) {
                    return res;
                }
                String low = res.errorBody.toLowerCase(Locale.US);
                JSONObject gc = gem.optJSONObject("generationConfig");
                JSONObject tc = gc != null ? gc.optJSONObject("thinkingConfig") : null;
                if (tc != null && (low.contains("thinking") || low.contains("thinkinglevel") || low.contains("thinkingconfig"))) {
                    String curLvl = tc.optString("thinkingLevel", "").toLowerCase(Locale.US);
                    int idx = GEMINI_LEVEL_LADDER.indexOf(curLvl);
                    if (idx >= 0 && idx + 1 < GEMINI_LEVEL_LADDER.size()) {
                        tc.put("thinkingLevel", GEMINI_LEVEL_LADDER.get(idx + 1));
                        steppedDown = true;
                        continue;
                    }
                    gc.remove("thinkingConfig");
                    continue;
                }
                return res;
            }
            return res;
        } catch (Throwable t) {
            if (hc != null) hc.disconnect();
            return new UpstreamResult(0, null, err("gemini connect error: " + t.getMessage()), 0L);
        }
    }

    private static UpstreamResult sendGemini(Conn conn, String endpoint, JSONObject gem, boolean stream) {
        HttpURLConnection hc = null;
        try {
            hc = (HttpURLConnection) new URL(endpoint).openConnection();
            hc.setRequestMethod("POST");
            hc.setDoOutput(true);
            hc.setConnectTimeout(20000);
            hc.setReadTimeout(300000);
            hc.setRequestProperty("Content-Type", "application/json");
            hc.setRequestProperty("Accept", stream ? "text/event-stream" : "application/json");
            applyHeaders(hc, conn);

            try (OutputStream os = hc.getOutputStream()) {
                os.write(gem.toString().getBytes(StandardCharsets.UTF_8));
                os.flush();
            }

            int code = hc.getResponseCode();
            if (code >= 200 && code < 300) {
                return new UpstreamResult(code, hc, null, 0L);
            }
            String errBody = readAll(hc.getErrorStream());
            long ra = parseRetryAfterMs(hc);
            hc.disconnect();
            return new UpstreamResult(code, null, errBody, ra);
        } catch (Throwable t) {
            if (hc != null) hc.disconnect();
            return new UpstreamResult(0, null, err("gemini connect error: " + t.getMessage()), 0L);
        }
    }

    private static StreamOutcome streamGeminiResponse(HttpURLConnection hc, String model, boolean stream,
                                                      OutputStream out) throws IOException {
        Writer w = null;
        try {
            String chatId = "chatcmpl-" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
            if (!stream) {
                String respStr = readAll(hc.getInputStream());
                try {
                    JSONObject gObj = new JSONObject(respStr);
                    if (gObj.has("error")) {
                        int errCode = isRateLimitText(respStr) ? 429 : 400;
                        return StreamOutcome.earlyErr(errCode, respStr, isTransientStreamErrorText(respStr));
                    }
                } catch (Throwable ignored) {
                }
                writeJson(out, 200, openAIResp(respStr, model).toString());
                return StreamOutcome.ok();
            }

            int toolIdx = 0;
            String finishReason = "stop";
            int pTok = 0, cTok = 0, cachedTok = 0;
            try (BufferedReader br = new BufferedReader(
                    new InputStreamReader(hc.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = br.readLine()) != null) {
                    if (!line.startsWith("data:")) continue;
                    String payload = line.substring(5).trim();
                    if (payload.isEmpty() || "[DONE]".equals(payload)) continue;
                    try {
                        JSONObject gObj = new JSONObject(payload);
                        if (gObj.has("error")) {
                            if (w == null) {
                                int errCode = isRateLimitText(payload) ? 429 : 400;
                                return StreamOutcome.earlyErr(errCode, payload, isTransientStreamErrorText(payload));
                            }
                            JSONObject errObj = gObj.optJSONObject("error");
                            String msg = errObj != null ? errObj.optString("message", payload) : payload;
                            w.write(openAIChunk(chatId, model,
                                    new JSONObject().put("content", "\n\n[Upstream error: " + msg + "]"), "stop"));
                            w.write("data: [DONE]\n\n");
                            w.flush();
                            return StreamOutcome.ok();
                        }
                        JSONObject um = gObj.optJSONObject("usageMetadata");
                        if (um != null) {
                            pTok = um.optInt("promptTokenCount", pTok);
                            cTok = um.optInt("candidatesTokenCount", cTok);
                            cachedTok = um.optInt("cachedContentTokenCount", cachedTok);
                        }
                        JSONArray cands = gObj.optJSONArray("candidates");
                        if (cands == null || cands.length() == 0) continue;
                        JSONObject c0 = cands.optJSONObject(0);
                        if (c0 == null) continue;
                        JSONObject content = c0.optJSONObject("content");
                        JSONArray parts = content != null ? content.optJSONArray("parts") : null;
                        if (parts != null) {
                            for (int p = 0; p < parts.length(); p++) {
                                JSONObject part = parts.optJSONObject(p);
                                if (part == null) continue;
                                if (part.optBoolean("thought", false)) {
                                    String th = part.optString("text", "");
                                    if (!th.isEmpty()) {
                                        if (w == null) {
                                            w = beginSse(out);
                                            w.write(openAIChunk(chatId, model, new JSONObject().put("role", "assistant"), null));
                                        }
                                        w.write(openAIChunk(chatId, model,
                                                new JSONObject().put("reasoning_content", th), null));
                                        w.flush();
                                    }
                                } else if (part.has("text")) {
                                    String tx = part.optString("text", "");
                                    if (!tx.isEmpty()) {
                                        if (w == null) {
                                            w = beginSse(out);
                                            w.write(openAIChunk(chatId, model, new JSONObject().put("role", "assistant"), null));
                                        }
                                        w.write(openAIChunk(chatId, model,
                                                new JSONObject().put("content", tx), null));
                                        w.flush();
                                    }
                                } else if (part.has("functionCall")) {
                                    JSONObject fc = part.optJSONObject("functionCall");
                                    if (fc != null) {
                                        finishReason = "tool_calls";
                                        JSONObject tc = new JSONObject()
                                                .put("index", toolIdx)
                                                .put("id", "call_" + UUID.randomUUID().toString().substring(0, 8))
                                                .put("type", "function")
                                                .put("function", new JSONObject()
                                                        .put("name", fc.optString("name", ""))
                                                        .put("arguments", fc.opt("args") != null ? fc.opt("args").toString() : "{}"));
                                        toolIdx++;
                                        if (w == null) {
                                            w = beginSse(out);
                                            w.write(openAIChunk(chatId, model, new JSONObject().put("role", "assistant"), null));
                                        }
                                        w.write(openAIChunk(chatId, model,
                                                new JSONObject().put("tool_calls", new JSONArray().put(tc)), null));
                                        w.flush();
                                    }
                                }
                            }
                        }
                    } catch (Throwable ignored) {
                    }
                }
            }
            if (w == null) {
                return StreamOutcome.earlyErr(502,
                        err("agy-gateway: gemini upstream ended SSE stream with no output"), true);
            }
            JSONObject finishChunk = new JSONObject();
            finishChunk.put("id", chatId);
            finishChunk.put("object", "chat.completion.chunk");
            finishChunk.put("created", System.currentTimeMillis() / 1000L);
            finishChunk.put("model", model);
            finishChunk.put("choices", new JSONArray().put(new JSONObject()
                    .put("index", 0)
                    .put("delta", new JSONObject())
                    .put("finish_reason", finishReason)));
            if (pTok > 0 || cTok > 0) {
                finishChunk.put("usage", buildOpenAIUsage(pTok, cTok, cachedTok));
            }
            w.write("data: " + finishChunk.toString() + "\n\ndata: [DONE]\n\n");
            w.flush();
            return StreamOutcome.ok();
        } catch (Throwable t) {
            Log.w(TAG, "streamGeminiResponse error: " + t.getMessage());
            if (w != null) return StreamOutcome.ok();
            return StreamOutcome.earlyErr(502, err("agy-gateway: gemini stream error: " + t.getMessage()), true);
        } finally {
            hc.disconnect();
        }
    }

    private static JSONObject cleanGeminiSchema(JSONObject src) {
        JSONObject dst = new JSONObject();
        try {
            Iterator<String> keys = src.keys();
            while (keys.hasNext()) {
                String k = keys.next();
                if ("$schema".equals(k) || "additionalProperties".equals(k) || "default".equals(k)) continue;
                Object v = src.opt(k);
                if (v instanceof JSONObject) dst.put(k, cleanGeminiSchema((JSONObject) v));
                else if (v instanceof JSONArray) {
                    JSONArray arr = (JSONArray) v;
                    JSONArray nArr = new JSONArray();
                    for (int i = 0; i < arr.length(); i++) {
                        Object el = arr.opt(i);
                        nArr.put(el instanceof JSONObject ? cleanGeminiSchema((JSONObject) el) : el);
                    }
                    dst.put(k, nArr);
                } else {
                    dst.put(k, v);
                }
            }
        } catch (Throwable ignored) {
        }
        return dst;
    }

    private static void appendAnthropicMsg(JSONArray arr, String role, JSONArray blocks) {
        try {
            if (arr.length() > 0) {
                JSONObject prev = arr.optJSONObject(arr.length() - 1);
                if (prev != null && role.equals(prev.optString("role"))) {
                    JSONArray prevBlocks = prev.optJSONArray("content");
                    if (prevBlocks != null) {
                        for (int i = 0; i < blocks.length(); i++) {
                            prevBlocks.put(blocks.opt(i));
                        }
                        return;
                    }
                }
            }
            arr.put(new JSONObject().put("role", role).put("content", blocks));
        } catch (Throwable ignored) {
        }
    }

    private static String extractText(Object content) {
        if (content == null) return "";
        if (content instanceof String) return (String) content;
        if (content instanceof JSONArray) {
            StringBuilder sb = new StringBuilder();
            JSONArray arr = (JSONArray) content;
            for (int i = 0; i < arr.length(); i++) {
                JSONObject item = arr.optJSONObject(i);
                if (item != null && "text".equals(item.optString("type"))) {
                    if (sb.length() > 0) sb.append("\n");
                    sb.append(item.optString("text", ""));
                }
            }
            return sb.toString();
        }
        return String.valueOf(content);
    }

    private static JSONArray convertUserContent(JSONArray src, boolean forGemini) {
        JSONArray out = new JSONArray();
        try {
            for (int i = 0; i < src.length(); i++) {
                JSONObject blk = src.optJSONObject(i);
                if (blk == null) continue;
                String tp = blk.optString("type", "");
                if ("text".equals(tp)) {
                    String txt = blk.optString("text", "");
                    if (!txt.isEmpty()) {
                        JSONObject tb = new JSONObject().put("text", txt);
                        if (!forGemini) tb.put("type", "text");
                        out.put(tb);
                    }
                } else if ("image_url".equals(tp)) {
                    JSONObject iu = blk.optJSONObject("image_url");
                    String url = iu != null ? iu.optString("url", "") : "";
                    if (url.startsWith("data:image/")) {
                        int semi = url.indexOf(";base64,");
                        if (semi > 5) {
                            String mediaType = url.substring(5, semi).toLowerCase(Locale.US);
                            if ("image/jpg".equals(mediaType)) mediaType = "image/jpeg";
                            String b64 = url.substring(semi + ";base64,".length());
                            if (forGemini) {
                                out.put(new JSONObject().put("inline_data",
                                        new JSONObject().put("mime_type", mediaType).put("data", b64)));
                            } else {
                                out.put(new JSONObject().put("type", "image").put("source",
                                        new JSONObject().put("type", "base64").put("media_type", mediaType).put("data", b64)));
                            }
                        }
                    }
                }
            }
        } catch (Throwable ignored) {
        }
        if (out.length() == 0) {
            try {
                JSONObject empty = new JSONObject().put("text", "");
                if (!forGemini) empty.put("type", "text");
                out.put(empty);
            } catch (Throwable ignored) {
            }
        }
        return out;
    }

    private static void handleLearnedEfforts(OutputStream out) throws IOException {
        try {
            JSONObject learned = new JSONObject();
            for (Map.Entry<String, ConcurrentHashMap<String, List<String>>> ce : learnedEfforts.entrySet()) {
                JSONObject mMap = new JSONObject();
                for (Map.Entry<String, List<String>> me : ce.getValue().entrySet()) {
                    mMap.put(me.getKey(), new JSONArray(me.getValue()));
                }
                learned.put(ce.getKey(), mMap);
            }
            writeJson(out, 200, new JSONObject().put("learned", learned).toString());
        } catch (Throwable t) {
            writeJson(out, 200, "{\"learned\":{}}");
        }
    }

    private static void applyJsonHeaders(HttpURLConnection hc, JSONObject headersObj) {
        if (headersObj == null) return;
        Iterator<String> keys = headersObj.keys();
        while (keys.hasNext()) {
            String hk = keys.next();
            String hv = headersObj.optString(hk, "");
            if (!hk.isEmpty() && !hv.isEmpty()) {
                hc.setRequestProperty(hk, hv);
            }
        }
    }

    private static File effortCapsFile(Context ctx) {
        if (ctx == null) return null;
        File dir = new File(ctx.getFilesDir(), "agy-providers");
        return new File(dir, "effort_caps.json");
    }

    private static void loadEffortCaps(Context ctx) {
        synchronized (CAPS_IO_LOCK) {
            try {
                File f = effortCapsFile(ctx);
                if (f == null || !f.isFile()) return;
                byte[] buf = new byte[(int) f.length()];
                try (FileInputStream in = new FileInputStream(f)) {
                    int off = 0;
                    while (off < buf.length) {
                        int n = in.read(buf, off, buf.length - off);
                        if (n <= 0) break;
                        off += n;
                    }
                }
                JSONObject root = new JSONObject(new String(buf, StandardCharsets.UTF_8));
                JSONObject oai = root.optJSONObject("maxOpenAI");
                if (oai != null) {
                    Iterator<String> it = oai.keys();
                    while (it.hasNext()) {
                        String k = it.next();
                        String v = oai.optString(k, "");
                        if (!k.isEmpty() && !v.isEmpty()) maxOpenAIEffortCache.put(k, v);
                    }
                }
                JSONArray unsup = root.optJSONArray("unsupportedOpenAI");
                if (unsup != null) {
                    for (int i = 0; i < unsup.length(); i++) {
                        String k = unsup.optString(i, "");
                        if (!k.isEmpty()) unsupportedOpenAIEffortCache.add(k);
                    }
                }
                JSONObject anth = root.optJSONObject("maxAnthropicBudget");
                if (anth != null) {
                    Iterator<String> it = anth.keys();
                    while (it.hasNext()) {
                        String k = it.next();
                        int v = anth.optInt(k, 0);
                        if (!k.isEmpty() && v > 0) maxAnthropicBudgetCache.put(k, v);
                    }
                }
                JSONObject gem = root.optJSONObject("maxGeminiLevel");
                if (gem != null) {
                    Iterator<String> it = gem.keys();
                    while (it.hasNext()) {
                        String k = it.next();
                        String v = gem.optString(k, "");
                        if (!k.isEmpty() && !v.isEmpty()) maxGeminiLevelCache.put(k, v);
                    }
                }
                JSONObject lrn = root.optJSONObject("learned");
                if (lrn != null) {
                    Iterator<String> cit = lrn.keys();
                    while (cit.hasNext()) {
                        String cid = cit.next();
                        JSONObject mObj = lrn.optJSONObject(cid);
                        if (mObj == null) continue;
                        Iterator<String> mit = mObj.keys();
                        while (mit.hasNext()) {
                            String mid = mit.next();
                            JSONArray arr = mObj.optJSONArray(mid);
                            if (arr == null || arr.length() == 0) continue;
                            List<String> list = new ArrayList<String>();
                            for (int i = 0; i < arr.length(); i++) {
                                String lv = arr.optString(i, "");
                                if (!lv.isEmpty()) list.add(lv);
                            }
                            cacheLearned(cid, mid, list);
                        }
                    }
                }
            } catch (Throwable ignored) {
            }
        }
    }

    private static void saveEffortCaps(Context ctx) {
        if (ctx == null) return;
        synchronized (CAPS_IO_LOCK) {
            try {
                File f = effortCapsFile(ctx);
                if (f == null) return;
                File parent = f.getParentFile();
                if (parent != null && !parent.exists()) parent.mkdirs();

                JSONObject root = new JSONObject();
                JSONObject oai = new JSONObject();
                for (Map.Entry<String, String> e : maxOpenAIEffortCache.entrySet()) {
                    oai.put(e.getKey(), e.getValue());
                }
                root.put("maxOpenAI", oai);

                JSONArray unsup = new JSONArray();
                for (String k : unsupportedOpenAIEffortCache) {
                    unsup.put(k);
                }
                root.put("unsupportedOpenAI", unsup);

                JSONObject anth = new JSONObject();
                for (Map.Entry<String, Integer> e : maxAnthropicBudgetCache.entrySet()) {
                    anth.put(e.getKey(), e.getValue());
                }
                root.put("maxAnthropicBudget", anth);

                JSONObject gem = new JSONObject();
                for (Map.Entry<String, String> e : maxGeminiLevelCache.entrySet()) {
                    gem.put(e.getKey(), e.getValue());
                }
                root.put("maxGeminiLevel", gem);

                JSONObject lrn = new JSONObject();
                for (Map.Entry<String, ConcurrentHashMap<String, List<String>>> ce : learnedEfforts.entrySet()) {
                    JSONObject mObj = new JSONObject();
                    for (Map.Entry<String, List<String>> me : ce.getValue().entrySet()) {
                        mObj.put(me.getKey(), new JSONArray(me.getValue()));
                    }
                    lrn.put(ce.getKey(), mObj);
                }
                root.put("learned", lrn);

                File tmp = new File(parent, "effort_caps.json.tmp");
                try (FileOutputStream fos = new FileOutputStream(tmp)) {
                    fos.write(root.toString().getBytes(StandardCharsets.UTF_8));
                    fos.flush();
                }
                if (!tmp.renameTo(f)) {
                    try (FileOutputStream fos = new FileOutputStream(f)) {
                        fos.write(root.toString().getBytes(StandardCharsets.UTF_8));
                        fos.flush();
                    }
                    tmp.delete();
                }
            } catch (Throwable ignored) {
            }
        }
    }

    private static void cacheLearned(String connId, String model, List<String> levels) {
        if (connId == null || model == null || levels == null || levels.isEmpty()) return;
        learnedEfforts.putIfAbsent(connId, new ConcurrentHashMap<String, List<String>>());
        learnedEfforts.get(connId).put(model, levels);
    }

    private static void handleProbeEfforts(Context ctx, String bodyStr, OutputStream out) throws IOException {
        try {
            JSONObject req = new JSONObject(bodyStr);
            JSONObject c = req.optJSONObject("conn");
            JSONArray models = req.optJSONArray("models");
            JSONObject results = new JSONObject();
            if (c != null && models != null) {
                String cId = c.optString("id", "_tmp");
                String type = c.optString("type", "openai").trim().toLowerCase(Locale.US);
                String base = AgyProviders.trimUrl(c.optString("baseUrl", ""));
                String key = c.optString("apiKey", "");
                JSONObject extraHeaders = c.optJSONObject("headers");

                dualStackCache.remove(cId);
                for (int i = 0; i < models.length(); i++) {
                    String m = models.optString(i, "");
                    if (m.isEmpty()) continue;

                    String ck = effortCacheKey(cId, m);
                    maxOpenAIEffortCache.remove(ck);
                    unsupportedOpenAIEffortCache.remove(ck);
                    unsupportedOpenAIThinkingCache.remove(ck);
                    maxAnthropicBudgetCache.remove(ck);
                    maxGeminiLevelCache.remove(ck);

                    boolean probeHandled = false;
                    if ("anthropic".equals(type) && !isPureAnthropicHost(base, m)) {
                        String oaiEp = openAIEndpoint(base, true);
                        HttpURLConnection hc = null;
                        try {
                            hc = (HttpURLConnection) new URL(oaiEp).openConnection();
                            hc.setRequestMethod("POST");
                            hc.setDoOutput(true);
                            hc.setConnectTimeout(8000);
                            hc.setReadTimeout(12000);
                            hc.setRequestProperty("Content-Type", "application/json");
                            if (!key.isEmpty()) hc.setRequestProperty("Authorization", "Bearer " + key);
                            applyJsonHeaders(hc, extraHeaders);
                            JSONObject probe = new JSONObject()
                                    .put("model", m)
                                    .put("max_tokens", 1)
                                    .put("reasoning_effort", "__probe__")
                                    .put("messages", new JSONArray().put(new JSONObject().put("role", "user").put("content", "hi")));
                            try (OutputStream os = hc.getOutputStream()) {
                                os.write(probe.toString().getBytes(StandardCharsets.UTF_8));
                            }
                            int code = hc.getResponseCode();
                            if (code == 429) {
                                results.put(m, new JSONObject().put("rateLimited", true));
                                probeHandled = true;
                            } else if (code >= 400 && !shouldFallbackDualStack(code)) {
                                String eb = readAll(hc.getErrorStream());
                                List<String> parsed = maybeLearnEffortsFromError(cId, m, eb);
                                if (parsed != null && !parsed.isEmpty()) {
                                    results.put(m, new JSONObject().put("efforts", new JSONArray(parsed)));
                                    probeHandled = true;
                                }
                            }
                        } catch (Throwable ignored) {
                        } finally {
                            if (hc != null) hc.disconnect();
                        }
                    }

                    if (!probeHandled && "anthropic".equals(type)) {
                        String anthBase = base.isEmpty() ? "https://api.anthropic.com" : base;
                        String endpoint = anthBase.endsWith("/v1") ? (anthBase + "/messages") : (anthBase + "/v1/messages");
                        HttpURLConnection hc = null;
                        try {
                            hc = (HttpURLConnection) new URL(endpoint).openConnection();
                            hc.setRequestMethod("POST");
                            hc.setDoOutput(true);
                            hc.setConnectTimeout(8000);
                            hc.setReadTimeout(15000);
                            hc.setRequestProperty("Content-Type", "application/json");
                            hc.setRequestProperty("anthropic-version", "2023-06-01");
                            hc.setRequestProperty("User-Agent", "Eta");
                            if (!key.isEmpty()) hc.setRequestProperty("x-api-key", key);
                            applyJsonHeaders(hc, extraHeaders);
                            JSONObject probe = new JSONObject()
                                    .put("model", m)
                                    .put("max_tokens", 1025)
                                    .put("thinking", new JSONObject().put("type", "enabled").put("budget_tokens", 1024))
                                    .put("messages", new JSONArray().put(new JSONObject().put("role", "user").put("content", "hi")));
                            try (OutputStream os = hc.getOutputStream()) {
                                os.write(probe.toString().getBytes(StandardCharsets.UTF_8));
                            }
                            int code = hc.getResponseCode();
                            if (code == 429) {
                                results.put(m, new JSONObject().put("rateLimited", true));
                            } else if (code >= 200 && code < 300) {
                                List<String> full = Arrays.asList("none", "low", "medium", "high", "xhigh", "max");
                                cacheLearned(cId, m, full);
                                results.put(m, new JSONObject().put("efforts", new JSONArray(full)));
                            } else if (code >= 400) {
                                String eb = readAll(hc.getErrorStream());
                                List<String> parsed = maybeLearnEffortsFromError(cId, m, eb);
                                if (parsed != null && !parsed.isEmpty()) {
                                    results.put(m, new JSONObject().put("efforts", new JSONArray(parsed)));
                                } else {
                                    String low = eb == null ? "" : eb.toLowerCase(Locale.US);
                                    if (low.contains("budget_tokens") && low.contains("max_tokens")) {
                                        List<String> full = Arrays.asList("none", "low", "medium", "high", "xhigh", "max");
                                        cacheLearned(cId, m, full);
                                        results.put(m, new JSONObject().put("efforts", new JSONArray(full)));
                                    } else if (low.contains("thinking") && (low.contains("not supported") || low.contains("unsupported") || low.contains("invalid") || low.contains("unknown"))) {
                                        List<String> noneOnly = Arrays.asList("none");
                                        cacheLearned(cId, m, noneOnly);
                                        results.put(m, new JSONObject().put("efforts", new JSONArray(noneOnly)));
                                    }
                                }
                            }
                        } catch (Throwable ignored) {
                        } finally {
                            if (hc != null) hc.disconnect();
                        }
                    } else if (!probeHandled && !"gemini".equals(type)) {
                        String endpoint = openAIEndpoint(base, false);
                        HttpURLConnection hc = null;
                        try {
                            hc = (HttpURLConnection) new URL(endpoint).openConnection();
                            hc.setRequestMethod("POST");
                            hc.setDoOutput(true);
                            hc.setConnectTimeout(8000);
                            hc.setReadTimeout(12000);
                            hc.setRequestProperty("Content-Type", "application/json");
                            if (!key.isEmpty()) hc.setRequestProperty("Authorization", "Bearer " + key);
                            applyJsonHeaders(hc, extraHeaders);
                            JSONObject probe = new JSONObject()
                                    .put("model", m)
                                    .put("max_tokens", 1)
                                    .put("reasoning_effort", "__probe__")
                                    .put("messages", new JSONArray().put(new JSONObject().put("role", "user").put("content", "hi")));
                            try (OutputStream os = hc.getOutputStream()) {
                                os.write(probe.toString().getBytes(StandardCharsets.UTF_8));
                            }
                            int code = hc.getResponseCode();
                            if (code == 429) {
                                results.put(m, new JSONObject().put("rateLimited", true));
                            } else if (code >= 400) {
                                String eb = readAll(hc.getErrorStream());
                                List<String> parsed = maybeLearnEffortsFromError(cId, m, eb);
                                if (parsed != null && !parsed.isEmpty()) {
                                    results.put(m, new JSONObject().put("efforts", new JSONArray(parsed)));
                                }
                            }
                        } catch (Throwable ignored) {
                        } finally {
                            if (hc != null) hc.disconnect();
                        }
                    }
                }
                saveEffortCaps(ctx);
            }
            writeJson(out, 200, new JSONObject().put("results", results).toString());
        } catch (Throwable t) {
            writeJson(out, 200, "{\"results\":{}}");
        }
    }

    private static List<String> maybeLearnEffortsFromError(String connId, String model, String errBody) {
        if (connId == null || model == null || errBody == null) return null;
        String low = errBody.toLowerCase(Locale.US);
        if (!low.contains("reasoning") && !low.contains("effort") && !low.contains("thinking")) return null;
        List<String> found = new ArrayList<String>();
        for (String v : EFFORT_LADDER) {
            Matcher m = Pattern.compile("(?:'|\"|`)" + v + "(?:'|\"|`)").matcher(low);
            if (m.find() && !found.contains(v)) {
                found.add(v);
            }
        }
        if (found.size() < 2) {
            int cueIdx = -1;
            String[] cues = new String[] { "one of", "allowed", "supported", "valid values", "expected", "must be" };
            for (String cue : cues) {
                int idx = low.indexOf(cue);
                if (idx >= 0 && (cueIdx < 0 || idx < cueIdx)) cueIdx = idx;
            }
            if (cueIdx >= 0) {
                String tail = low.substring(cueIdx);
                found.clear();
                for (String v : EFFORT_LADDER) {
                    Matcher m = Pattern.compile("\\b" + v + "\\b").matcher(tail);
                    if (m.find() && !found.contains(v)) {
                        found.add(v);
                    }
                }
            }
        }
        if (found.size() >= 2) {
            cacheLearned(connId, model, found);
            return found;
        }
        return null;
    }

    private static JSONObject openAIResp(String geminiJson, String model) {
        JSONObject out = new JSONObject();
        try {
            JSONObject gObj = new JSONObject(geminiJson);
            out.put("id", "chatcmpl-" + UUID.randomUUID().toString().replace("-", "").substring(0, 16));
            out.put("object", "chat.completion");
            out.put("created", System.currentTimeMillis() / 1000L);
            out.put("model", model);
            String text = geminiText(gObj);
            JSONObject msg = new JSONObject().put("role", "assistant").put("content", text);
            out.put("choices", new JSONArray().put(new JSONObject()
                    .put("index", 0)
                    .put("message", msg)
                    .put("finish_reason", "stop")));
            JSONObject um = gObj.optJSONObject("usageMetadata");
            if (um != null) {
                int pTok = um.optInt("promptTokenCount", 0);
                int cTok = um.optInt("candidatesTokenCount", 0);
                int cachedTok = um.optInt("cachedContentTokenCount", 0);
                if (pTok > 0 || cTok > 0) {
                    out.put("usage", buildOpenAIUsage(pTok, cTok, cachedTok));
                }
            }
        } catch (Throwable ignored) {
        }
        return out;
    }

    private static String geminiText(JSONObject gObj) {
        StringBuilder sb = new StringBuilder();
        try {
            JSONArray cands = gObj.optJSONArray("candidates");
            if (cands != null && cands.length() > 0) {
                JSONObject c0 = cands.optJSONObject(0);
                JSONObject content = c0 != null ? c0.optJSONObject("content") : null;
                JSONArray parts = content != null ? content.optJSONArray("parts") : null;
                if (parts != null) {
                    for (int i = 0; i < parts.length(); i++) {
                        JSONObject p = parts.optJSONObject(i);
                        if (p != null && !p.optBoolean("thought", false) && p.has("text")) {
                            sb.append(p.optString("text", ""));
                        }
                    }
                }
            }
        } catch (Throwable ignored) {
        }
        return sb.toString();
    }

    private static String openAIChunk(String chatId, String model, JSONObject delta, String finishReason) {
        try {
            JSONObject chunk = new JSONObject();
            chunk.put("id", chatId);
            chunk.put("object", "chat.completion.chunk");
            chunk.put("created", System.currentTimeMillis() / 1000L);
            chunk.put("model", model);
            chunk.put("choices", new JSONArray().put(new JSONObject()
                    .put("index", 0)
                    .put("delta", delta)
                    .put("finish_reason", finishReason != null ? finishReason : JSONObject.NULL)));
            return "data: " + chunk.toString() + "\n\n";
        } catch (Throwable t) {
            return "";
        }
    }

    private static Writer beginSse(OutputStream out) throws IOException {
        String head = "HTTP/1.1 200 OK\r\n"
                + "Content-Type: text/event-stream\r\n"
                + "Cache-Control: no-cache\r\n"
                + "Access-Control-Allow-Origin: *\r\n"
                + "Connection: close\r\n\r\n";
        out.write(head.getBytes(StandardCharsets.UTF_8));
        out.flush();
        return new BufferedWriter(new OutputStreamWriter(out, StandardCharsets.UTF_8));
    }

    private static String readAll(InputStream is) {
        if (is == null) return "";
        try (BufferedInputStream bis = new BufferedInputStream(is)) {
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = bis.read(buf)) > 0) {
                baos.write(buf, 0, n);
            }
            return baos.toString("UTF-8");
        } catch (Throwable t) {
            return "";
        }
    }

    private static String bodyOrErr(int code, String raw) {
        String t = raw == null ? "" : raw.trim();
        if (t.startsWith("{")) return t;
        return err("provider " + code + ": " + t);
    }

    private static String err(String msg) {
        try {
            return new JSONObject().put("error", new JSONObject().put("message", msg == null ? "" : msg)).toString();
        } catch (Throwable t) {
            return "{\"error\":{\"message\":\"gateway error\"}}";
        }
    }

    private static void writeJson(OutputStream out, int code, String json) throws IOException {
        byte[] b = json == null ? new byte[0] : json.getBytes(StandardCharsets.UTF_8);
        String reason = code == 200 ? "OK" : (code == 204 ? "No Content" : "Error");
        String head = "HTTP/1.1 " + code + " " + reason + "\r\n"
                + "Content-Type: application/json; charset=utf-8\r\n"
                + "Access-Control-Allow-Origin: *\r\n"
                + "Access-Control-Allow-Headers: *\r\n"
                + "Access-Control-Allow-Methods: GET,POST,OPTIONS\r\n"
                + "Content-Length: " + b.length + "\r\n"
                + "Connection: close\r\n\r\n";
        out.write(head.getBytes(StandardCharsets.UTF_8));
        if (b.length > 0) out.write(b);
        out.flush();
    }
}
