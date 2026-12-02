package com.agy.ru;

import android.content.Context;
import java.io.File;
import java.io.RandomAccessFile;
import java.lang.reflect.Method;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

public final class AgyEffort {
    public static String TEST_FILE = null;
    private static final String RELAY_PREFIX = "__agyr__";

    private AgyEffort() {
    }

    public static String[] decodeRoute(String rawModel) {
        if (rawModel == null) {
            return new String[] { null, "" };
        }
        if (rawModel.startsWith(RELAY_PREFIX)) {
            int sep = rawModel.indexOf("__", RELAY_PREFIX.length());
            if (sep > RELAY_PREFIX.length()) {
                return new String[] {
                    rawModel.substring(RELAY_PREFIX.length(), sep),
                    rawModel.substring(sep + 2)
                };
            }
        }
        return new String[] { null, rawModel };
    }

    static boolean isOffEffort(String effort) {
        return "none".equals(effort) || "off".equals(effort) || "disabled".equals(effort);
    }

    static int anthropicBudget(String effort, JSONObject meta) {
        try {
            if (meta != null && meta.optInt("thinkingBudget", 0) > 0) {
                return meta.optInt("thinkingBudget", 0);
            }
        } catch (Throwable ignored) {
        }
        if ("minimal".equals(effort)) return 1024;
        if ("low".equals(effort)) return 2048;
        if ("medium".equals(effort)) return 4096;
        if ("high".equals(effort)) return 8192;
        if ("xhigh".equals(effort)) return 16384;
        if ("max".equals(effort)) return 32768;
        return 0;
    }

    public static String configuredEffort(Context ctx, String model, String connId) {
        return effortFor(ctx, model, connId);
    }

    static String effortFor(Context ctx, String model, String connId) {
        try {
            JSONObject meta = readMeta(ctx, model, connId);
            if (meta == null) return null;
            String effort = meta.optString("effort", "").trim().toLowerCase(Locale.US);
            return effort.isEmpty() ? null : effort;
        } catch (Throwable t) {
            return null;
        }
    }

    static String geminiLevel(String effort) {
        if ("minimal".equals(effort)) return "minimal";
        if ("low".equals(effort)) return "low";
        if ("medium".equals(effort)) return "medium";
        return "high";
    }

    static String openaiEffort(String effort) {
        if (effort == null || effort.isEmpty()) return null;
        String norm = effort.trim().toLowerCase(Locale.US);
        if (isOffEffort(norm)) return "none";
        if ("minimal".equals(norm) || "low".equals(norm) || "medium".equals(norm)
                || "high".equals(norm) || "xhigh".equals(norm) || "max".equals(norm)) {
            return norm;
        }
        return null;
    }

    public static JSONObject injectAnthropic(Context ctx, JSONObject body, String model, String connId) {
        try {
            if (body == null) return body;
            String effort = effortFor(ctx, model, connId);
            if (effort == null) return body;
            if (isOffEffort(effort)) {
                body.put("thinking", new JSONObject().put("type", "disabled"));
                return body;
            }
            JSONObject meta = readMeta(ctx, model, connId);
            int budget = anthropicBudget(effort, meta);
            if (budget <= 0) return body;
            body.put("thinking", new JSONObject().put("type", "enabled").put("budget_tokens", budget));
            // Anthropic rejects temperature / top_p when extended thinking is enabled
            body.remove("temperature");
            body.remove("top_p");
            int curMax = body.optInt("max_tokens", 0);
            if (curMax <= budget) {
                body.put("max_tokens", budget + 8192);
            }
        } catch (Throwable ignored) {
        }
        return body;
    }

    public static JSONObject injectGemini(Context ctx, JSONObject body, String model, String connId) {
        if (body == null) return body;
        try {
            String effort = effortFor(ctx, model, connId);
            if (effort == null) return body;
            JSONObject genCfg = body.optJSONObject("generationConfig");
            if (genCfg == null) {
                genCfg = new JSONObject();
                body.put("generationConfig", genCfg);
            }
            JSONObject tc = new JSONObject();
            if (isOffEffort(effort)) {
                tc.put("thinkingBudget", 0);
            } else {
                tc.put("thinkingLevel", geminiLevel(effort));
                tc.put("includeThoughts", true);
            }
            genCfg.put("thinkingConfig", tc);
        } catch (Throwable ignored) {
        }
        return body;
    }

    public static JSONObject injectOpenAI(Context ctx, JSONObject body, String model, String connId) {
        try {
            if (body == null) return body;
            String mapped = openaiEffort(effortFor(ctx, model, connId));
            if (mapped == null) return body;
            body.put("reasoning_effort", mapped);
        } catch (Throwable ignored) {
        }
        return body;
    }

    static JSONObject readMeta(Context ctx, String model, String connId) {
        try {
            String[] dec = decodeRoute(model);
            String targetConnId = (connId != null && !connId.isEmpty()) ? connId : dec[0];
            String targetModel = dec[1];
            String raw = readProvidersRaw(ctx);
            if (raw == null || raw.isEmpty()) return null;

            JSONArray conns = new JSONObject(raw).optJSONArray("connections");
            if (conns == null) return null;

            for (int i = 0; i < conns.length(); i++) {
                JSONObject conn = conns.optJSONObject(i);
                if (conn == null) continue;
                String id = conn.optString("id", "");
                if ("__agy_relay__".equals(id)) continue;
                if (targetConnId != null && !targetConnId.equals(id)) continue;

                JSONArray sel = conn.optJSONArray("selected");
                boolean matched = false;
                if (sel != null) {
                    for (int j = 0; j < sel.length(); j++) {
                        String s = sel.optString(j);
                        if (targetModel != null && (targetModel.equals(s) || targetModel.endsWith("/" + s))) {
                            matched = true;
                            break;
                        }
                    }
                }
                if (!matched && targetConnId == null) continue;
                JSONObject modelMeta = conn.optJSONObject("modelMeta");
                if (modelMeta == null) return null;
                JSONObject exact = modelMeta.optJSONObject(targetModel);
                return exact != null ? exact : modelMeta.optJSONObject(model);
            }
            return null;
        } catch (Throwable t) {
            return null;
        }
    }

    private static String readProvidersRaw(Context ctx) {
        try {
            File pf = null;
            if (TEST_FILE != null) {
                pf = new File(TEST_FILE);
            } else if (ctx != null) {
                pf = new File(ctx.getFilesDir(), "agy-providers/providers.json");
            } else {
                Class<?> atClass = Class.forName("android.app.ActivityThread");
                Method curApp = atClass.getMethod("currentApplication");
                Object app = curApp.invoke(null);
                if (app != null) {
                    File filesDir = (File) app.getClass().getMethod("getFilesDir").invoke(app);
                    pf = new File(filesDir, "agy-providers/providers.json");
                }
            }
            if (pf == null || !pf.isFile()) return null;
            try (RandomAccessFile raf = new RandomAccessFile(pf, "r")) {
                byte[] b = new byte[(int) raf.length()];
                raf.readFully(b);
                return new String(b, StandardCharsets.UTF_8);
            }
        } catch (Throwable t) {
            return null;
        }
    }
}
