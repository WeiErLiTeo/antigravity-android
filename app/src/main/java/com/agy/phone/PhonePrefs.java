package com.agy.phone;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.Set;

/**
 * Persisted settings for the phone control accessibility & overlay module.
 */
public final class PhonePrefs {

    public static final String MODE_SENSITIVE_ONLY = "SENSITIVE_ONLY";
    public static final String MODE_EVERY_WRITE = "EVERY_WRITE";
    public static final String MODE_AUTO_HARD_ONLY = "AUTO_HARD_ONLY";

    private static final String PREFS_NAME = "agy_phone_control";
    private static final String KEY_ENABLED = "enabled";
    private static final String KEY_CONFIRM_MODE = "confirm_mode";
    private static final String KEY_COMPAT_OVERLAY = "compat_overlay";
    private static final String KEY_EDGE_GLOW = "edge_glow";
    private static final String KEY_PROTECTED_PKGS = "protected_pkgs";
    private static final String KEY_SHIZUKU_AUTO_A11Y = "shizuku_auto_a11y";

    public static final Set<String> DEFAULT_PROTECTED_PACKAGES = Collections.unmodifiableSet(
            new LinkedHashSet<>(Arrays.asList(
                    "com.tencent.mm",
                    "com.eg.android.AlipayGphone",
                    "com.unionpay",
                    "com.chinamworld.main",
                    "com.icbc",
                    "com.cmbchina.ccd.pluto.cmbActivity"
            ))
    );

    private final SharedPreferences prefs;

    public PhonePrefs(Context context) {
        this.prefs = context.getApplicationContext()
                .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    public boolean isEnabled() {
        return prefs.getBoolean(KEY_ENABLED, true);
    }

    public void setEnabled(boolean enabled) {
        prefs.edit().putBoolean(KEY_ENABLED, enabled).apply();
    }

    public String getConfirmMode() {
        String v = prefs.getString(KEY_CONFIRM_MODE, MODE_SENSITIVE_ONLY);
        if (MODE_EVERY_WRITE.equals(v) || MODE_AUTO_HARD_ONLY.equals(v) || MODE_SENSITIVE_ONLY.equals(v)) {
            return v;
        }
        return MODE_SENSITIVE_ONLY;
    }

    public void setConfirmMode(String mode) {
        if (MODE_EVERY_WRITE.equals(mode) || MODE_AUTO_HARD_ONLY.equals(mode) || MODE_SENSITIVE_ONLY.equals(mode)) {
            prefs.edit().putString(KEY_CONFIRM_MODE, mode).apply();
        }
    }

    public boolean isCompatOverlay() {
        return prefs.getBoolean(KEY_COMPAT_OVERLAY, false);
    }

    public void setCompatOverlay(boolean compat) {
        prefs.edit().putBoolean(KEY_COMPAT_OVERLAY, compat).apply();
    }

    public boolean isEdgeGlow() {
        return prefs.getBoolean(KEY_EDGE_GLOW, true);
    }

    public void setEdgeGlow(boolean glow) {
        prefs.edit().putBoolean(KEY_EDGE_GLOW, glow).apply();
    }

    public boolean isShizukuAutoEnableA11y() {
        return prefs.getBoolean(KEY_SHIZUKU_AUTO_A11Y, false);
    }

    public void setShizukuAutoEnableA11y(boolean enabled) {
        prefs.edit().putBoolean(KEY_SHIZUKU_AUTO_A11Y, enabled).apply();
    }

    public Set<String> getProtectedPackages() {
        if (!prefs.contains(KEY_PROTECTED_PKGS)) {
            return new LinkedHashSet<>(DEFAULT_PROTECTED_PACKAGES);
        }
        Set<String> saved = prefs.getStringSet(KEY_PROTECTED_PKGS, null);
        if (saved == null) {
            return new LinkedHashSet<>();
        }
        return new LinkedHashSet<>(saved);
    }

    public void setProtectedPackages(Set<String> pkgs) {
        Set<String> clean = new LinkedHashSet<>();
        if (pkgs != null) {
            for (String p : pkgs) {
                if (p != null) {
                    String t = p.trim();
                    if (!t.isEmpty()) {
                        clean.add(t);
                    }
                }
            }
        }
        prefs.edit().putStringSet(KEY_PROTECTED_PKGS, clean).apply();
    }

    public JSONObject toJson() {
        JSONObject out = new JSONObject();
        try {
            out.put("enabled", isEnabled());
            out.put("confirmMode", getConfirmMode());
            out.put("compatOverlay", isCompatOverlay());
            out.put("edgeGlow", isEdgeGlow());
            out.put("shizukuAutoEnableA11y", isShizukuAutoEnableA11y());
            JSONArray arr = new JSONArray();
            for (String pkg : getProtectedPackages()) {
                arr.put(pkg);
            }
            out.put("protectedPackages", arr);
        } catch (Exception ignored) {
        }
        return out;
    }

    public void applyJson(String json) {
        if (json == null || json.trim().isEmpty()) {
            return;
        }
        try {
            JSONObject obj = new JSONObject(json);
            if (obj.has("enabled")) {
                setEnabled(obj.optBoolean("enabled", true));
            }
            if (obj.has("confirmMode")) {
                setConfirmMode(obj.optString("confirmMode", MODE_SENSITIVE_ONLY));
            }
            if (obj.has("compatOverlay")) {
                setCompatOverlay(obj.optBoolean("compatOverlay", false));
            }
            if (obj.has("edgeGlow")) {
                setEdgeGlow(obj.optBoolean("edgeGlow", true));
            }
            if (obj.has("shizukuAutoEnableA11y")) {
                setShizukuAutoEnableA11y(obj.optBoolean("shizukuAutoEnableA11y", false));
            }
            if (obj.has("protectedPackages")) {
                JSONArray arr = obj.optJSONArray("protectedPackages");
                if (arr != null) {
                    Set<String> next = new LinkedHashSet<>();
                    for (int i = 0; i < arr.length(); i++) {
                        String p = arr.optString(i, "").trim();
                        if (!p.isEmpty()) {
                            next.add(p);
                        }
                    }
                    setProtectedPackages(next);
                }
            }
        } catch (Exception ignored) {
        }
    }
}
