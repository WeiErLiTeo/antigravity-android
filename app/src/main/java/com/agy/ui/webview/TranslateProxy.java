package com.agy.ui.webview;

import android.net.Uri;
import android.util.Log;
import android.webkit.WebResourceResponse;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * Local same-origin translation proxy for WebView fallback translation of
 * English thinking summaries when cloud ThoughtSummary ignores Chinese rules.
 * Runs off the UI thread inside shouldInterceptRequest, avoiding WebView CORS.
 */
final class TranslateProxy {

    private static final String TAG = "TranslateProxy";
    private static final int CONNECT_TIMEOUT_MS = 5000;
    private static final int READ_TIMEOUT_MS = 8000;
    private static final int MAX_QUERY_CHARS = 6000;
    private static final int MAX_RESP_BYTES = 256 * 1024;

    private TranslateProxy() {
    }

    static WebResourceResponse handle(Uri uri) {
        if (uri == null) {
            return jsonResponse(400, false, null, "missing uri");
        }
        String q;
        String sl;
        String tl;
        try {
            q = uri.getQueryParameter("q");
            sl = uri.getQueryParameter("sl");
            tl = uri.getQueryParameter("tl");
        } catch (Exception e) {
            return jsonResponse(400, false, null, "bad query");
        }
        if (q == null || q.trim().isEmpty()) {
            return jsonResponse(400, false, null, "empty q");
        }
        if (q.length() > MAX_QUERY_CHARS) {
            q = q.substring(0, MAX_QUERY_CHARS);
        }
        if (sl == null || sl.trim().isEmpty()) sl = "en";
        if (tl == null || tl.trim().isEmpty()) tl = "zh-CN";

        try {
            String translated = fetchClients5(q, sl, tl);
            if (translated == null || translated.isEmpty()) {
                translated = fetchGtx(q, sl, tl);
            }
            if (translated != null && !translated.isEmpty()) {
                return jsonResponse(200, true, translated, null);
            }
            return jsonResponse(502, false, null, "empty translation");
        } catch (RateLimitException rle) {
            return jsonResponse(429, false, null, "rate limited");
        } catch (Exception e) {
            Log.w(TAG, "translate proxy error: " + e.getMessage());
            return jsonResponse(502, false, null, "upstream error");
        }
    }

    private static final class RateLimitException extends IOException {
    }

    private static String fetchClients5(String q, String sl, String tl) throws IOException {
        String endpoint = "https://clients5.google.com/translate_a/t?client=dict-chrome-ex"
                + "&sl=" + URLEncoder.encode(sl, "UTF-8")
                + "&tl=" + URLEncoder.encode(tl, "UTF-8");
        String body = postForm(endpoint, "q=" + URLEncoder.encode(q, "UTF-8"));
        if (body == null || body.isEmpty()) {
            return null;
        }
        return parseGoogleJson(body);
    }

    private static String fetchGtx(String q, String sl, String tl) throws IOException {
        String endpoint = "https://translate.googleapis.com/translate_a/single?client=gtx&dt=t"
                + "&sl=" + URLEncoder.encode(sl, "UTF-8")
                + "&tl=" + URLEncoder.encode(tl, "UTF-8");
        String body = postForm(endpoint, "q=" + URLEncoder.encode(q, "UTF-8"));
        if (body == null || body.isEmpty()) {
            return null;
        }
        return parseGoogleJson(body);
    }

    private static String postForm(String endpoint, String formBody) throws IOException {
        HttpURLConnection conn = null;
        try {
            conn = (HttpURLConnection) new URL(endpoint).openConnection();
            conn.setRequestMethod("POST");
            conn.setConnectTimeout(CONNECT_TIMEOUT_MS);
            conn.setReadTimeout(READ_TIMEOUT_MS);
            conn.setDoOutput(true);
            conn.setRequestProperty("Content-Type", "application/x-www-form-urlencoded;charset=UTF-8");
            conn.setRequestProperty("User-Agent", "Mozilla/5.0");
            conn.setRequestProperty("Accept", "application/json,text/plain,*/*");

            byte[] outBytes = formBody.getBytes(StandardCharsets.UTF_8);
            conn.setFixedLengthStreamingMode(outBytes.length);
            try (OutputStream os = conn.getOutputStream()) {
                os.write(outBytes);
            }

            int code = conn.getResponseCode();
            if (code == 429) {
                throw new RateLimitException();
            }
            if (code != 200) {
                return null;
            }
            try (InputStream in = conn.getInputStream()) {
                return new String(readBounded(in, MAX_RESP_BYTES), StandardCharsets.UTF_8);
            }
        } finally {
            if (conn != null) {
                conn.disconnect();
            }
        }
    }

    static String parseGoogleJson(String raw) {
        if (raw == null || raw.trim().isEmpty()) return null;
        try {
            JSONArray root = new JSONArray(raw);
            if (root.length() == 0) return null;
            Object first = root.opt(0);
            if (first instanceof String) {
                return ((String) first).trim();
            }
            if (first instanceof JSONArray) {
                JSONArray inner = (JSONArray) first;
                if (inner.length() == 0) return null;
                // clients5 with sl=auto returns [["translated text", "en"]]
                Object innerFirst = inner.opt(0);
                if (innerFirst instanceof String) {
                    String res = ((String) innerFirst).trim();
                    return res.isEmpty() ? null : res;
                }
                // gtx returns [[["seg1","orig1",...],["seg2","orig2",...]], ...]
                StringBuilder sb = new StringBuilder();
                for (int i = 0; i < inner.length(); i++) {
                    Object item = inner.opt(i);
                    if (item instanceof JSONArray) {
                        Object seg = ((JSONArray) item).opt(0);
                        if (seg instanceof String) {
                            sb.append((String) seg);
                        }
                    }
                }
                String res = sb.toString().trim();
                return res.isEmpty() ? null : res;
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private static byte[] readBounded(InputStream in, int maxBytes) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[4096];
        int n;
        while (out.size() < maxBytes
                && (n = in.read(buf, 0, Math.min(buf.length, maxBytes - out.size()))) != -1) {
            out.write(buf, 0, n);
        }
        return out.toByteArray();
    }

    private static WebResourceResponse jsonResponse(int status, boolean ok, String text, String err) {
        JSONObject obj = new JSONObject();
        try {
            obj.put("ok", ok);
            if (text != null) obj.put("text", text);
            if (err != null) obj.put("error", err);
        } catch (Exception ignored) {
        }
        byte[] bytes = obj.toString().getBytes(StandardCharsets.UTF_8);
        Map<String, String> headers = new HashMap<>();
        headers.put("Access-Control-Allow-Origin", "*");
        headers.put("Cache-Control", "no-store");
        headers.put("Content-Length", String.valueOf(bytes.length));
        String reason = status == 200 ? "OK" : (status == 429 ? "Too Many Requests" : "Error");
        return new WebResourceResponse(
                "application/json",
                "UTF-8",
                status,
                reason,
                headers,
                new ByteArrayInputStream(bytes)
        );
    }
}
