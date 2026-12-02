package com.agy.phone;

import java.util.Set;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Coordinates user approval prompts before high-risk automated phone actions
 * (system installers/permissions, sensitive Settings pages, password fields,
 * protected apps like WeChat/Alipay, and sensitive labels).
 */
public final class SafetyGate {

    public enum Decision {
        ALLOW_ONCE,
        ALLOW_APP_SESSION,
        DENY,
        STOP
    }

    private static final long WAIT_TIMEOUT_SEC = 120L;

    private final Object lock = new Object();
    private CountDownLatch activeLatch;
    private AtomicReference<Decision> activeDecision;

    public Decision evaluateAndAwait(PhoneController controller,
                                     String pkg,
                                     String appLabel,
                                     String screenSummary,
                                     String actionTitle,
                                     String targetLabel,
                                     boolean isPasswordField,
                                     String sensitiveWord) {
        if (controller.isStopRequested()) {
            return Decision.STOP;
        }
        PhonePrefs prefs = controller.getPrefs();
        String mode = prefs.getConfirmMode();

        String hardReason = ProtectedPages.describeHardReason(pkg, screenSummary);
        if (ProtectedPages.isSelfPackage(pkg)) {
            return Decision.DENY;
        }

        boolean allowAppOption = false;
        String promptReason = null;

        if (hardReason != null) {
            promptReason = hardReason;
            allowAppOption = false;
        } else if (isPasswordField) {
            promptReason = "目标为密码/敏感输入框，请确认是否允许自动输入";
            allowAppOption = false;
        } else if (PhonePrefs.MODE_EVERY_WRITE.equals(mode)) {
            promptReason = "当前已开启「每次操作前确认」";
            allowAppOption = false;
        } else if (PhonePrefs.MODE_SENSITIVE_ONLY.equals(mode)) {
            Set<String> protectedPkgs = prefs.getProtectedPackages();
            boolean isProtectedApp = pkg != null && protectedPkgs.contains(pkg)
                    && !controller.isAppSessionAllowed(pkg);
            if (isProtectedApp) {
                promptReason = "「" + appLabel + "」位于受保护应用名单中";
                allowAppOption = true;
            } else if (sensitiveWord != null && !sensitiveWord.isEmpty()) {
                promptReason = "检测到敏感操作关键词「" + sensitiveWord + "」";
                allowAppOption = false;
            }
        }

        if (promptReason == null) {
            return Decision.ALLOW_ONCE;
        }

        return awaitUserDecision(controller, false, promptReason,
                actionTitle + (targetLabel != null && !targetLabel.isEmpty() ? " · " + targetLabel : ""),
                pkg, appLabel, allowAppOption);
    }

    public Decision awaitHandoff(PhoneController controller, String reason, String pkg, String appLabel) {
        if (controller.isStopRequested()) {
            return Decision.STOP;
        }
        String msg = (reason == null || reason.trim().isEmpty())
                ? "请手动完成当前步骤（如登录、验证码或支付）后点击继续"
                : reason.trim();
        return awaitUserDecision(controller, true, msg, "等待手动接管", pkg, appLabel, false);
    }

    private Decision awaitUserDecision(PhoneController controller,
                                       boolean isHandoff,
                                       String reason,
                                       String targetSummary,
                                       String pkg,
                                       String appLabel,
                                       boolean allowAppOption) {
        final CountDownLatch latch = new CountDownLatch(1);
        final AtomicReference<Decision> ref = new AtomicReference<>(Decision.DENY);
        synchronized (lock) {
            if (activeLatch != null) {
                activeLatch.countDown();
            }
            activeLatch = latch;
            activeDecision = ref;
        }

        controller.onWaitingPrompt(isHandoff, reason, targetSummary, pkg, appLabel, allowAppOption,
                new ControlOverlay.ConfirmCallback() {
                    @Override
                    public void onDecision(Decision decision) {
                        resolve(decision);
                    }
                });

        try {
            boolean ok = latch.await(WAIT_TIMEOUT_SEC, TimeUnit.SECONDS);
            if (!ok) {
                return Decision.DENY;
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return Decision.STOP;
        } finally {
            synchronized (lock) {
                if (activeLatch == latch) {
                    activeLatch = null;
                    activeDecision = null;
                }
            }
            controller.onPromptFinished();
        }

        Decision d = ref.get();
        if (d == Decision.ALLOW_APP_SESSION && pkg != null && !pkg.isEmpty()) {
            controller.allowAppForSession(pkg);
            return Decision.ALLOW_ONCE;
        }
        return d == null ? Decision.DENY : d;
    }

    public void resolve(Decision decision) {
        synchronized (lock) {
            if (activeDecision != null) {
                activeDecision.set(decision);
            }
            if (activeLatch != null) {
                activeLatch.countDown();
            }
        }
    }

    public void cancelAll(Decision reason) {
        resolve(reason);
    }
}
