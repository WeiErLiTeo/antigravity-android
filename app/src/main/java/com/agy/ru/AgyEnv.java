package com.agy.ru;

import android.content.Context;
import android.util.Log;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

public final class AgyEnv {

    private static final String TAG = "AgyEnv";
    private static final String RELAY_PREFIX = "__agyr__";

    private AgyEnv() {
    }

    private static String readUtf8(File f) {
        if (f == null || !f.isFile() || f.length() == 0L) {
            return null;
        }
        try {
            byte[] data = new byte[(int) f.length()];
            try (FileInputStream in = new FileInputStream(f)) {
                int off = 0;
                while (off < data.length) {
                    int n = in.read(data, off, data.length - off);
                    if (n <= 0) break;
                    off += n;
                }
            }
            return new String(data, StandardCharsets.UTF_8);
        } catch (Throwable ignored) {
            return null;
        }
    }

    private static boolean hasInputMode(JSONObject md, String mode) {
        if (md == null || mode == null) return false;
        JSONArray modes = md.optJSONArray("inputModes");
        if (modes == null) return false;
        for (int i = 0; i < modes.length(); i++) {
            String v = modes.optString(i, "").trim().toLowerCase(Locale.US);
            if (mode.equals(v)) return true;
        }
        return false;
    }

    private static boolean resolveCap(JSONObject md, String key, boolean fallback) {
        if (md == null) return fallback;
        JSONObject ov = md.optJSONObject("overrides");
        if (ov != null && ov.has(key) && !ov.isNull(key)) {
            return ov.optBoolean(key, fallback);
        }
        if (md.has(key) && !md.isNull(key)) {
            return md.optBoolean(key, fallback);
        }
        return fallback;
    }

    public static void syncCoreModelConfig(Context ctx) {
        if (ctx == null) return;
        try {
            String raw = readUtf8(AgyProviders.file(ctx));
            JSONObject root = (raw != null && !raw.trim().isEmpty()) ? new JSONObject(raw) : null;
            syncCoreModelConfig(ctx, root);
        } catch (Throwable t) {
            Log.w(TAG, "syncCoreModelConfig error: " + t.getMessage());
        }
    }

    public static void syncCoreModelConfig(Context ctx, JSONObject providersRoot) {
        if (ctx == null) return;
        try {
            File cfgDir = new File(ctx.getFilesDir(), ".gemini/config");
            File cfgFile = new File(cfgDir, "config.json");
            JSONObject cfg = new JSONObject();
            String existingRaw = readUtf8(cfgFile);
            if (existingRaw != null && !existingRaw.trim().isEmpty()) {
                try {
                    cfg = new JSONObject(existingRaw);
                } catch (Throwable ignored) {
                    cfg = new JSONObject();
                }
            }

            boolean useProviders = providersRoot != null && providersRoot.optBoolean("useProviders", false);
            JSONArray conns = providersRoot != null ? providersRoot.optJSONArray("connections") : null;
            JSONArray list = new JSONArray();
            if (useProviders && conns != null) {
                Set<String> seen = new HashSet<String>();
                for (int i = 0; i < conns.length(); i++) {
                    JSONObject c = conns.optJSONObject(i);
                    if (c == null) continue;
                    String cid = c.optString("id", "").trim();
                    if (cid.isEmpty() || "__agy_relay__".equals(cid)) continue;
                    JSONArray sel = c.optJSONArray("selected");
                    if (sel == null || sel.length() == 0) continue;
                    JSONObject metaMap = c.optJSONObject("modelMeta");
                    for (int j = 0; j < sel.length(); j++) {
                        String modelId = sel.optString(j, "").trim();
                        if (modelId.isEmpty()) continue;
                        String routeId = RELAY_PREFIX + cid + "__" + modelId;
                        if (!seen.add(routeId)) continue;

                        JSONObject md = metaMap != null ? metaMap.optJSONObject(modelId) : null;
                        boolean supportsImages = resolveCap(md, "images", true);
                        boolean supportsThinking = resolveCap(md, "thinking", true);
                        boolean supportsPdf = hasInputMode(md, "pdf") || hasInputMode(md, "document");
                        boolean supportsVideo = hasInputMode(md, "video");

                        int ctxTokens = 0;
                        int outTokens = 0;
                        int thinkBudget = 32768;
                        if (md != null) {
                            ctxTokens = Math.max(md.optInt("ctx", 0), md.optInt("reportedCtx", 0));
                            outTokens = md.optInt("reportedMaxOutput", 0);
                            int mb = md.optInt("thinkingBudget", 0);
                            if (mb > 0) thinkBudget = mb;
                        }
                        if (ctxTokens <= 0) ctxTokens = 200000;
                        if (outTokens <= 0) {
                            String lowModel = modelId.toLowerCase(Locale.US);
                            outTokens = lowModel.contains("deepseek") ? 65536 : 32768;
                        }

                        JSONObject entry = new JSONObject();
                        entry.put("modelId", routeId);
                        entry.put("maxTokens", ctxTokens);
                        entry.put("maxOutputTokens", outTokens);
                        entry.put("supportsImages", supportsImages);
                        if (supportsPdf) entry.put("supportsPdf", true);
                        if (supportsVideo) entry.put("supportsVideo", true);

                        JSONObject mimes = new JSONObject();
                        if (supportsImages) {
                            mimes.put("image/png", true);
                            mimes.put("image/jpeg", true);
                            mimes.put("image/webp", true);
                            mimes.put("image/gif", true);
                            mimes.put("image/heic", true);
                            mimes.put("image/heif", true);
                        }
                        if (supportsPdf) {
                            mimes.put("application/pdf", true);
                        }
                        if (supportsVideo) {
                            mimes.put("video/mp4", true);
                        }
                        if (mimes.length() > 0) {
                            entry.put("supportedMimeTypes", mimes);
                        }

                        entry.put("supportsThinking", supportsThinking);
                        if (supportsThinking) {
                            entry.put("thinkingBudget", thinkBudget);
                            entry.put("supportsThoughtCirculation", true);
                        }
                        list.put(entry);
                    }
                }
            }

            if (list.length() > 0) {
                JSONObject modelsObj = new JSONObject();
                modelsObj.put("list", list);
                cfg.put("models", modelsObj);
            } else if (cfg.has("models")) {
                cfg.remove("models");
            } else {
                return;
            }

            if (!cfgDir.exists() && !cfgDir.mkdirs()) {
                return;
            }
            File tmp = new File(cfgDir, "config.json.tmp");
            try (FileOutputStream out = new FileOutputStream(tmp, false)) {
                out.write(cfg.toString(2).getBytes(StandardCharsets.UTF_8));
                out.flush();
            }
            if (!tmp.renameTo(cfgFile)) {
                try (FileOutputStream out = new FileOutputStream(cfgFile, false)) {
                    out.write(cfg.toString(2).getBytes(StandardCharsets.UTF_8));
                    out.flush();
                }
                tmp.delete();
            }
        } catch (Throwable t) {
            Log.w(TAG, "syncCoreModelConfig write error: " + t.getMessage());
        }
    }

    public static void apply(Context ctx, ProcessBuilder pb) {
        if (ctx == null || pb == null) {
            return;
        }
        try {
            String raw = readUtf8(AgyProviders.file(ctx));
            if (raw == null || raw.trim().isEmpty()) {
                syncCoreModelConfig(ctx, null);
                return;
            }
            JSONObject root = new JSONObject(raw);
            syncCoreModelConfig(ctx, root);
            if (!root.optBoolean("useProviders", false)) {
                return;
            }
            JSONArray conns = root.optJSONArray("connections");
            if (conns == null || conns.length() == 0) {
                return;
            }
            boolean hasAnyModel = false;
            for (int i = 0; i < conns.length(); i++) {
                JSONObject c = conns.optJSONObject(i);
                if (c == null || "__agy_relay__".equals(c.optString("id"))) {
                    continue;
                }
                JSONArray sel = c.optJSONArray("selected");
                if (sel != null && sel.length() > 0) {
                    hasAnyModel = true;
                    break;
                }
            }
            if (!hasAnyModel) {
                return;
            }

            AgyGateway.start(ctx);
            pb.environment().put("AGY_LLM_GATEWAY_URL", "http://127.0.0.1:" + AgyConst.GATEWAY_PORT);
            pb.environment().put("AGY_LLM_GATEWAY_API_KEY", "agy-gateway");
            pb.environment().put("AGY_LLM_GATEWAY_WIRE_PROTOCOL", "openai");
            pb.environment().put("AGY_LLM_GATEWAY_HEADERS", "{}");
        } catch (Throwable ignored) {
        }
    }
}

