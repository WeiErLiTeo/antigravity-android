package com.agy.ru;

import android.app.Activity;
import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.agy.core.CoreServerService;
import com.agy.core.CoreServiceLauncher;
import com.agy.ui.MainActivity;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.InetSocketAddress;
import java.net.HttpURLConnection;
import java.net.Socket;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import org.json.JSONObject;

public final class AgyProviders {

    private static final String TAG = "AgyProviders";
    private static volatile boolean restarting = false;
    private static final AtomicBoolean softRestarting = new AtomicBoolean(false);

    private final Context ctx;
    private final ConcurrentHashMap<String, String> jobs = new ConcurrentHashMap<String, String>();
    private final AtomicInteger seq = new AtomicInteger(1);

    public AgyProviders(Context context) {
        this.ctx = context.getApplicationContext();
        AgyGateway.start(this.ctx);
    }

    public static File file(Context ctx) {
        File dir = new File(ctx.getFilesDir(), "agy-providers");
        return new File(dir, "providers.json");
    }

    public static String trimUrl(String url) {
        if (url == null) return "";
        String s = url.trim();
        while (s.endsWith("/")) {
            s = s.substring(0, s.length() - 1);
        }
        if (s.endsWith("/chat/completions")) {
            s = s.substring(0, s.length() - "/chat/completions".length());
        } else if (s.endsWith("/responses")) {
            s = s.substring(0, s.length() - "/responses".length());
        }
        while (s.endsWith("/")) {
            s = s.substring(0, s.length() - 1);
        }
        return s;
    }

    public static boolean portAlive(int port) {
        try (Socket s = new Socket()) {
            s.connect(new InetSocketAddress("127.0.0.1", port), 250);
            return true;
        } catch (Throwable t) {
            return false;
        }
    }

    @JavascriptInterface
    public boolean available() {
        return true;
    }

    @JavascriptInterface
    public String load() {
        try {
            File f = file(ctx);
            if (!f.isFile()) return "";
            byte[] buf = new byte[(int) f.length()];
            try (FileInputStream in = new FileInputStream(f)) {
                int off = 0;
                while (off < buf.length) {
                    int n = in.read(buf, off, buf.length - off);
                    if (n <= 0) break;
                    off += n;
                }
            }
            return new String(buf, StandardCharsets.UTF_8);
        } catch (Throwable t) {
            return "";
        }
    }

    @JavascriptInterface
    public String save(String json) {
        if (json == null) json = "{}";
        try {
            File f = file(ctx);
            File dir = f.getParentFile();
            if (dir != null && !dir.exists() && !dir.mkdirs()) {
                return "ERR:mkdir";
            }
            File tmp = new File(dir, "providers.json.tmp");
            try (FileOutputStream out = new FileOutputStream(tmp, false)) {
                out.write(json.getBytes(StandardCharsets.UTF_8));
                out.flush();
            }
            if (!tmp.renameTo(f)) {
                return "ERR:rename";
            }
            AgyEnv.syncCoreModelConfig(ctx);
            return "ok";
        } catch (Throwable t) {
            return "ERR:" + t.getMessage();
        }
    }

    @JavascriptInterface
    public String fetchModels(final String type, final String baseUrl, final String apiKey, final String headersJson) {
        final String jobId = "j" + System.currentTimeMillis() + "_" + seq.getAndIncrement();
        jobs.put(jobId, "0");
        Thread t = new Thread(new Runnable() {
            @Override
            public void run() {
                String[] res = doFetch(type, baseUrl, apiKey, headersJson);
                try {
                    JSONObject obj = new JSONObject();
                    obj.put("done", true);
                    obj.put("status", Integer.parseInt(res[0]));
                    obj.put("body", res[1]);
                    jobs.put(jobId, "1" + obj.toString());
                } catch (Throwable e) {
                    jobs.put(jobId, "1{\"done\":true,\"status\":0,\"body\":\"\"}");
                }
            }
        }, "AgyProvFetch");
        t.setDaemon(true);
        t.start();
        return jobId;
    }

    @JavascriptInterface
    public String readFetch(String jobId) {
        String val = jobs.get(jobId);
        if (val == null) {
            return "{\"done\":true,\"status\":0,\"body\":\"not found\"}";
        }
        if ("0".equals(val)) {
            return "{\"done\":false}";
        }
        jobs.remove(jobId);
        return val.length() > 1 ? val.substring(1) : "{}";
    }

    @JavascriptInterface
    public void restartCore() {
        if (restarting) return;
        restarting = true;
        new Handler(Looper.getMainLooper()).post(new Runnable() {
            @Override
            public void run() {
                try {
                    MainActivity act = MainActivity.activeActivity;
                    if (act != null && !act.isFinishing()) {
                        act.prepareForCoreRestart();
                    }
                } catch (Throwable ignored) {
                }
                Thread worker = new Thread(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            CoreServiceLauncher.stop(ctx);
                            Thread.sleep(350L);
                            CoreServiceLauncher.start(ctx);
                        } catch (Throwable t) {
                            Log.w(TAG, "restartCore failed: " + t.getMessage());
                        } finally {
                            restarting = false;
                        }
                    }
                }, "AgyCoreRestart");
                worker.setDaemon(true);
                worker.start();
            }
        });
    }

    @JavascriptInterface
    public void softRestartCore() {
        if (!softRestarting.compareAndSet(false, true)) return;
        final Handler mainHandler = new Handler(Looper.getMainLooper());
        final Runnable unlockGuard = new Runnable() {
            @Override
            public void run() {
                softRestarting.set(false);
            }
        };
        mainHandler.postDelayed(unlockGuard, 12_000L);

        final Runnable onReady = new Runnable() {
            @Override
            public void run() {
                mainHandler.post(new Runnable() {
                    @Override
                    public void run() {
                        mainHandler.removeCallbacks(unlockGuard);
                        softRestarting.set(false);
                        MainActivity act = MainActivity.activeActivity;
                        if (act != null && !act.isFinishing()) {
                            WebView wv = act.getWebView();
                            if (wv != null) {
                                wv.evaluateJavascript(
                                        "window.dispatchEvent(new CustomEvent('agy:core-soft-reloaded',{detail:{ts:Date.now()}}));",
                                        null
                                );
                            }
                        }
                    }
                });
            }
        };

        boolean accepted = CoreServerService.requestSoftRestartCore(onReady);
        if (!accepted) {
            mainHandler.removeCallbacks(unlockGuard);
            softRestarting.set(false);
            restartCore();
        }
    }

    private static String[] doFetch(String type, String baseUrl, String apiKey, String headersJson) {
        String pType = type == null ? "openai" : type.trim().toLowerCase();
        String base = trimUrl(baseUrl);
        String key = apiKey == null ? "" : apiKey.trim();
        String endpoint;
        if ("gemini".equals(pType)) {
            if (base.isEmpty()) base = "https://generativelanguage.googleapis.com/v1beta";
            endpoint = base + "/models?key=" + key;
        } else if ("anthropic".equals(pType)) {
            if (base.isEmpty()) base = "https://api.anthropic.com";
            endpoint = base.endsWith("/v1") ? (base + "/models") : (base + "/v1/models");
        } else {
            if (base.isEmpty()) base = "https://api.openai.com/v1";
            endpoint = base + "/models";
        }

        HttpURLConnection conn = null;
        try {
            conn = (HttpURLConnection) new URL(endpoint).openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(15000);
            conn.setReadTimeout(30000);
            conn.setRequestProperty("Accept", "application/json");
            if ("anthropic".equals(pType)) {
                if (!key.isEmpty()) conn.setRequestProperty("x-api-key", key);
                conn.setRequestProperty("anthropic-version", "2023-06-01");
            } else if ("openai".equals(pType)) {
                if (!key.isEmpty()) conn.setRequestProperty("Authorization", "Bearer " + key);
            }
            if (headersJson != null && !headersJson.trim().isEmpty()) {
                try {
                    JSONObject hdrs = new JSONObject(headersJson);
                    Iterator<String> keys = hdrs.keys();
                    while (keys.hasNext()) {
                        String hk = keys.next();
                        String hv = hdrs.optString(hk, "");
                        if (!hk.isEmpty() && !hv.isEmpty()) {
                            conn.setRequestProperty(hk, hv);
                        }
                    }
                } catch (Throwable ignored) {
                }
            }
            int code = conn.getResponseCode();
            InputStream is = code >= 200 && code < 400 ? conn.getInputStream() : conn.getErrorStream();
            StringBuilder sb = new StringBuilder();
            if (is != null) {
                try (BufferedReader br = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
                    char[] buf = new char[8192];
                    int n;
                    while ((n = br.read(buf)) > 0) {
                        sb.append(buf, 0, n);
                        if (sb.length() > 1048576) break;
                    }
                }
            }
            return new String[] { String.valueOf(code), sb.toString() };
        } catch (Throwable t) {
            return new String[] { "0", t.getMessage() == null ? "network error" : t.getMessage() };
        } finally {
            if (conn != null) conn.disconnect();
        }
    }
}
