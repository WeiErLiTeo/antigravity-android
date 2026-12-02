package com.agy.phone;

import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

/**
 * Identifies system-critical packages and Settings pages that require
 * explicit user confirmation before any automated write/tap/type action.
 */
public final class ProtectedPages {

    private static final Set<String> HARD_PROTECTED_PACKAGES = Collections.unmodifiableSet(
            new HashSet<>(Arrays.asList(
                    "com.android.packageinstaller",
                    "com.google.android.packageinstaller",
                    "com.miui.packageinstaller",
                    "com.oplus.appdetail",
                    "com.coloros.appdetail",
                    "com.vivo.appinstaller",
                    "com.huawei.appmarket.installer",
                    "com.android.permissioncontroller",
                    "com.google.android.permissioncontroller",
                    "com.lbe.security.miui",
                    "com.android.certinstaller",
                    "com.android.vpndialogs",
                    "com.android.keychain"
            ))
    );

    private static final Set<String> SETTINGS_PACKAGES = Collections.unmodifiableSet(
            new HashSet<>(Arrays.asList(
                    "com.android.settings",
                    "com.miui.securitycenter",
                    "com.oplus.safecenter",
                    "com.coloros.safecenter",
                    "com.huawei.systemmanager",
                    "com.iqoo.secure"
            ))
    );

    private static final String[] SENSITIVE_SETTINGS_KEYWORDS = {
            "无障碍", "accessibility", "权限", "permission", "设备管理", "device admin",
            "密码", "password", "指纹", "fingerprint", "面容", "face unlock", "锁屏",
            "安全", "security", "usb 调试", "usb debugging", "开发者选项", "developer options",
            "安装未知应用", "unknown apps", "恢复出厂", "factory reset", "受限设置", "restricted settings"
    };

    private ProtectedPages() {
    }

    public static boolean isSelfPackage(String pkg) {
        return "com.agy".equals(pkg);
    }

    public static boolean isHardProtectedPackage(String pkg) {
        if (pkg == null || pkg.isEmpty()) {
            return false;
        }
        return HARD_PROTECTED_PACKAGES.contains(pkg);
    }

    public static boolean isSensitiveSettingsScreen(String pkg, String screenSummaryText) {
        if (pkg == null || !SETTINGS_PACKAGES.contains(pkg)) {
            return false;
        }
        if (screenSummaryText == null || screenSummaryText.isEmpty()) {
            return false;
        }
        String lower = screenSummaryText.toLowerCase(Locale.ROOT);
        for (String kw : SENSITIVE_SETTINGS_KEYWORDS) {
            if (lower.contains(kw)) {
                return true;
            }
        }
        return false;
    }

    public static String describeHardReason(String pkg, String screenSummaryText) {
        if (isSelfPackage(pkg)) {
            return "禁止在 Antigravity 自身界面执行自动点击或输入";
        }
        if (isHardProtectedPackage(pkg)) {
            return "当前处于系统安装/权限授权页面 (" + pkg + ")";
        }
        if (isSensitiveSettingsScreen(pkg, screenSummaryText)) {
            return "当前处于系统安全/权限/无障碍敏感设置页面";
        }
        return null;
    }
}
