package com.agy.theme;

import android.app.Activity;
import android.content.Context;
import android.graphics.Color;

import com.agy.util.MainThreadPost;

/** Owns the persisted theme mode, resolved context, and edge-sampled system bar colors. */
public final class ThemeController {

    private final Context appContext;
    private Context currentContext;
    private int mode;

    public ThemeController(Context context) {
        this.appContext = context.getApplicationContext();
        this.currentContext = context;
        this.mode = ThemePrefs.load(this.appContext);
    }

    public void updateContext(Context context) {
        if (context != null) {
            this.currentContext = context;
        }
    }

    public int mode() {
        return mode;
    }

    public void setMode(int newMode) {
        if (newMode < ThemeColors.MODE_SYSTEM || newMode > ThemeColors.MODE_LIGHT) {
            return;
        }
        this.mode = newMode;
        ThemePrefs.save(appContext, newMode);
    }

    /**
     * Persist and apply an explicit "light"/"dark"/"system" choice (from the Web UI).
     * Returns false for any other value.
     */
    public boolean setTheme(String theme) {
        if (ThemeColors.THEME_LIGHT.equalsIgnoreCase(theme)) {
            setMode(ThemeColors.MODE_LIGHT);
        } else if (ThemeColors.THEME_DARK.equalsIgnoreCase(theme)) {
            setMode(ThemeColors.MODE_DARK);
        } else if ("system".equalsIgnoreCase(theme) || "default".equalsIgnoreCase(theme)) {
            setMode(ThemeColors.MODE_SYSTEM);
        } else {
            return false;
        }
        ThemeColors.HAS_CUSTOM_BARS = false;
        postApply(isDark());
        return true;
    }

    /**
     * User explicitly selected a theme mode in Settings.
     * Updates theme and schedules the launcher icon update without abruptly closing the app.
     */
    public boolean setThemeByUser(String theme) {
        boolean changed = setTheme(theme);
        if (changed) {
            LauncherIconSwitcher.scheduleSwitch(isLauncherDark());
        }
        return changed;
    }

    private void postApply(final boolean dark) {
        final Activity activity = currentContext instanceof Activity
                ? (Activity) currentContext : null;
        if (activity != null) {
            MainThreadPost.post(new Runnable() {
                @Override
                public void run() {
                    ActivityPainter.apply(activity, dark);
                    if (activity instanceof com.agy.ui.MainActivity) {
                        int bg = ThemeColors.HAS_CUSTOM_BARS
                                ? ThemeColors.CUSTOM_BG_COLOR
                                : (dark ? ThemeColors.COLOR_DARK : ThemeColors.COLOR_LIGHT);
                        ((com.agy.ui.MainActivity) activity).applyThemeBackgroundToViews(bg);
                    }
                }
            });
        }
    }

    private static int parseColorSafe(String s, int fallback) {
        try {
            return Color.parseColor(s.trim());
        } catch (Throwable t) {
            return fallback;
        }
    }

    /** Called when the Web UI paints a visual theme or edge-sampled bar colors, without altering user mode preference. */
    public void onVisualThemeChanged(final String visual) {
        if (visual == null) {
            return;
        }
        String trimmed = visual.trim();

        // Format 1: "bars:#RRGGBB,#RRGGBB,statusDarkBit,navDarkBit[,#BGHEX]"
        if (trimmed.startsWith("bars:")) {
            try {
                String[] parts = trimmed.substring(5).split(",");
                if (parts.length >= 4) {
                    int sCol = parseColorSafe(parts[0], ThemeColors.COLOR_DARK);
                    int nCol = parseColorSafe(parts[1], sCol);
                    int bgCol = parts.length >= 5 ? parseColorSafe(parts[4], nCol) : nCol;
                    boolean sDark = "1".equals(parts[2].trim()) || "true".equalsIgnoreCase(parts[2].trim());
                    boolean nDark = "1".equals(parts[3].trim()) || "true".equalsIgnoreCase(parts[3].trim());
                    ThemeColors.CUSTOM_STATUS_COLOR = sCol;
                    ThemeColors.CUSTOM_NAV_COLOR = nCol;
                    ThemeColors.CUSTOM_BG_COLOR = bgCol;
                    ThemeColors.CUSTOM_STATUS_DARK = sDark;
                    ThemeColors.CUSTOM_NAV_DARK = nDark;
                    ThemeColors.HAS_CUSTOM_BARS = true;
                    if (nDark) {
                        ThemeColors.COLOR_DARK = bgCol;
                    } else {
                        ThemeColors.COLOR_LIGHT = bgCol;
                    }
                    postApply(nDark);
                    return;
                }
            } catch (Throwable ignored) {
            }
        }

        // Format 2: legacy "dark" / "light"
        if (ThemeColors.THEME_DARK.equalsIgnoreCase(trimmed) || ThemeColors.THEME_LIGHT.equalsIgnoreCase(trimmed)) {
            boolean dark = ThemeColors.THEME_DARK.equalsIgnoreCase(trimmed);
            ThemeColors.HAS_CUSTOM_BARS = false;
            postApply(dark);
            return;
        }

        // Format 3: signed packed ARGB int string (bit 0 of blue channel = isDark)
        try {
            int packed = Integer.parseInt(trimmed);
            boolean dark = (packed & 1) != 0;
            int col = packed | 0xFF000000;
            ThemeColors.CUSTOM_STATUS_COLOR = col;
            ThemeColors.CUSTOM_NAV_COLOR = col;
            ThemeColors.CUSTOM_BG_COLOR = col;
            ThemeColors.CUSTOM_STATUS_DARK = dark;
            ThemeColors.CUSTOM_NAV_DARK = dark;
            ThemeColors.HAS_CUSTOM_BARS = true;
            if (dark) {
                ThemeColors.COLOR_DARK = col;
            } else {
                ThemeColors.COLOR_LIGHT = col;
            }
            postApply(dark);
        } catch (Throwable ignored) {
        }
    }

    /** Effective theme as a "light"/"dark" string (system mode is resolved). */
    public String getTheme() {
        return isDark() ? ThemeColors.THEME_DARK : ThemeColors.THEME_LIGHT;
    }

    public boolean isDark() {
        return isDark(currentContext != null ? currentContext : appContext);
    }

    public boolean isDark(Context context) {
        Context ctx = context != null ? context
                : (currentContext != null ? currentContext : appContext);
        return ThemeResolver.isDark(mode, ctx);
    }

    public int getBackgroundColor() {
        if (ThemeColors.HAS_CUSTOM_BARS) {
            return ThemeColors.CUSTOM_BG_COLOR;
        }
        return isDark() ? ThemeColors.COLOR_DARK : ThemeColors.COLOR_LIGHT;
    }

    public String getBackgroundHex() {
        return isDark() ? ThemeColors.BG_DARK_HEX : ThemeColors.BG_LIGHT_HEX;
    }

    public String getForegroundHex() {
        return isDark() ? ThemeColors.FG_DARK_HEX : ThemeColors.FG_LIGHT_HEX;
    }

    public boolean isLauncherDark() {
        return mode == ThemeColors.MODE_DARK;
    }

    public void applyLauncherIcon() {
        LauncherIconSwitcher.apply(currentContext != null ? currentContext : appContext, isLauncherDark());
    }
}
