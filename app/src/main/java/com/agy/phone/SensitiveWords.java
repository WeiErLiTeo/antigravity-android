package com.agy.phone;

import java.util.Locale;

/**
 * Detects potentially destructive, payment, auth, or outbound-message UI controls.
 */
public final class SensitiveWords {

    private static final String[] CN_KEYWORDS = {
            "支付", "付款", "转账", "立即支付", "确认支付", "去支付", "免密支付",
            "确认下单", "提交订单", "立即购买", "购买", "充值", "提现", "打赏",
            "删除", "清空", "卸载", "注销", "解散", "退出登录", "移出",
            "发送", "发布", "发表", "群发", "拨打", "呼叫",
            "授权", "允许", "同意并继续", "确认授权", "绑定", "解绑",
            "密码", "验证码", "口令"
    };

    private static final String[] EN_KEYWORDS = {
            "pay", "payment", "transfer", "checkout", "purchase", "buy now",
            "place order", "confirm order", "delete", "remove", "uninstall",
            "erase", "reset", "send", "publish", "post", "authorize", "allow",
            "grant", "password", "passcode", "otp"
    };

    private SensitiveWords() {
    }

    public static String match(String label) {
        if (label == null || label.trim().isEmpty()) {
            return null;
        }
        String trimmed = label.trim();
        for (String kw : CN_KEYWORDS) {
            if (trimmed.contains(kw)) {
                return kw;
            }
        }
        String lower = trimmed.toLowerCase(Locale.ROOT);
        for (String kw : EN_KEYWORDS) {
            if (containsWordOrPrefix(lower, kw)) {
                return kw;
            }
        }
        return null;
    }

    private static boolean containsWordOrPrefix(String text, String kw) {
        int idx = text.indexOf(kw);
        while (idx >= 0) {
            boolean leftOk = idx == 0 || !Character.isLetterOrDigit(text.charAt(idx - 1));
            int end = idx + kw.length();
            boolean rightOk = end >= text.length() || !Character.isLetterOrDigit(text.charAt(end));
            if (leftOk && rightOk) {
                return true;
            }
            idx = text.indexOf(kw, idx + 1);
        }
        return false;
    }
}
