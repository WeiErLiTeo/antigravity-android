package com.agy.i18n;

import android.content.Context;
import android.content.SharedPreferences;

import java.util.Locale;

/**
 * Persists and resolves the user's UI language preference
 * ("auto", "en", "zh-cn") across both the Web UI and native Android overlays/notifications.
 * Trimmed to Simplified Chinese & English only; all Chinese variants map to "zh-cn".
 */
public final class AppLanguageManager {

    private static final String PREFS_NAME = "agy_i18n_prefs";
    private static final String KEY_LANG_MODE = "app_language";

    private AppLanguageManager() {
    }

    public static String normalizeMode(String mode) {
        if (mode == null) {
            return "auto";
        }
        String m = mode.trim().toLowerCase(Locale.US).replace('_', '-');
        if ("en".equals(m) || "zh-cn".equals(m) || "auto".equals(m)) {
            return m;
        }
        if (m.startsWith("zh")) {
            return "zh-cn";
        }
        return "auto";
    }

    public static String getMode(Context context) {
        if (context == null) {
            return "auto";
        }
        try {
            SharedPreferences sp = context.getApplicationContext()
                    .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String saved = sp.getString(KEY_LANG_MODE, null);
            if (saved != null) {
                return normalizeMode(saved);
            }
            // One-time migration from legacy agy_prefs ("zh" / "en" / "system") if user previously set one.
            SharedPreferences legacy = context.getApplicationContext()
                    .getSharedPreferences("agy_prefs", Context.MODE_PRIVATE);
            String legacyLang = legacy.getString("ui_lang", null);
            if (legacyLang != null && !legacyLang.isEmpty()) {
                String migrated = "system".equalsIgnoreCase(legacyLang) ? "auto" : normalizeMode(legacyLang);
                sp.edit().putString(KEY_LANG_MODE, migrated).apply();
                return migrated;
            }
            return "auto";
        } catch (Throwable ignored) {
            return "auto";
        }
    }

    public static boolean setMode(Context context, String mode) {
        if (context == null) {
            return false;
        }
        String clean = normalizeMode(mode);
        try {
            Context appCtx = context.getApplicationContext();
            appCtx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                    .edit()
                    .putString(KEY_LANG_MODE, clean)
                    .apply();
            // Keep ~/.gemini/config/rules/agy_zh_thinking_dispatch.md & AGENTS.md synced
            try {
                com.agy.ru.AgyLang.syncLanguageRules(appCtx);
            } catch (Throwable ignored) {
            }
            return true;
        } catch (Throwable ignored) {
            return false;
        }
    }

    public static String resolveLanguage(Context context) {
        String mode = getMode(context);
        if (!"auto".equals(mode)) {
            return mode;
        }
        try {
            Locale loc = Locale.getDefault();
            String sys = loc.getLanguage();
            if (sys != null && sys.trim().toLowerCase(Locale.US).startsWith("zh")) {
                return "zh-cn";
            }
        } catch (Throwable ignored) {
        }
        return "en";
    }

    public static boolean isChineseUi(Context context) {
        return "zh-cn".equals(resolveLanguage(context));
    }

    public static boolean isRtl(Context context) {
        return false;
    }

    public static String tr(Context context, String en, String zhCn) {
        if (isChineseUi(context)) {
            return zhCn != null ? zhCn : en;
        }
        return en;
    }

    public static String tr(Context context, String en, String es, String ar) {
        return en;
    }

    public static String tr(Context context, String en, String es, String ar, String zhCn, String zhTw) {
        return tr(context, en, zhCn);
    }
}
