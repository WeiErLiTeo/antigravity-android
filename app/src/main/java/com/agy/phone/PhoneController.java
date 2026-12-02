package com.agy.phone;

import android.content.Context;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;

import org.json.JSONObject;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ConcurrentLinkedQueue;

/**
 * Central state machine coordinating AccessibilityService, ControlOverlay,
 * SafetyGate, interject queue, pause/stop control, and WebView status queries.
 */
public final class PhoneController implements ControlOverlay.OverlayListener {

    private static volatile PhoneController INSTANCE;

    private final Context appContext;
    private final PhonePrefs prefs;
    private final ControlOverlay overlay;
    private final SafetyGate safetyGate = new SafetyGate();
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Object stateLock = new Object();
    private final ConcurrentLinkedQueue<String> interjectQueue = new ConcurrentLinkedQueue<>();
    private final Set<String> sessionAllowedPackages = Collections.synchronizedSet(new HashSet<String>());
    private final Deque<String> recentSteps = new ArrayDeque<>();

    private volatile PhoneA11yService activeService;
    private volatile boolean taskActive = false;
    private volatile boolean previewMode = false;
    private volatile boolean paused = false;
    private volatile boolean inputEditing = false;
    private volatile boolean stopLatched = false;
    private volatile long stoppedAtUptimeMs = 0L;
    private volatile long lastToolUptimeMs = 0L;
    private volatile long taskStartUptimeMs = 0L;
    private volatile int stepCount = 0;
    private volatile long lastShizukuA11yAttemptMs = 0L;

    private String stateTag = "IDLE";
    private String controlledPkg = "";
    private String controlledAppName = "当前应用";
    private String currentAction = "待命";
    private String lastActiveAction = "准备操控手机…";
    private UiTree latestTree;
    private Set<String> prevFingerprints = Collections.emptySet();

    private final Runnable aiThinkingHint = new Runnable() {
        @Override
        public void run() {
            synchronized (stateLock) {
                if (taskActive && !paused && !previewMode && !stopLatched
                        && "RUNNING".equals(stateTag)) {
                    String app = (controlledAppName == null || controlledAppName.isEmpty())
                            ? "当前界面" : controlledAppName;
                    currentAction = "AI 正在分析「" + app + "」并思考下一步…";
                    pushOverlayUpdateLocked(true);
                }
            }
        }
    };

    private final Runnable autoHideIdle = new Runnable() {
        @Override
        public void run() {
            synchronized (stateLock) {
                if (inputEditing) {
                    return;
                }
                if (previewMode) {
                    previewMode = false;
                    taskActive = false;
                    stateTag = "IDLE";
                    overlay.hideAll();
                    return;
                }
                if (taskActive && !paused && !"WAITING_CONFIRM".equals(stateTag)
                        && !"WAITING_HANDOFF".equals(stateTag)) {
                    long idleMs = SystemClock.uptimeMillis() - lastToolUptimeMs;
                    if (idleMs >= 25000L) {
                        taskActive = false;
                        stateTag = "IDLE";
                        overlay.hideAll();
                    }
                }
            }
        }
    };

    private PhoneController(Context context) {
        this.appContext = context.getApplicationContext();
        this.prefs = new PhonePrefs(this.appContext);
        this.overlay = new ControlOverlay(this);
    }

    public static PhoneController getInstance(Context context) {
        if (INSTANCE == null) {
            synchronized (PhoneController.class) {
                if (INSTANCE == null) {
                    INSTANCE = new PhoneController(context);
                }
            }
        }
        return INSTANCE;
    }

    public Context getAppContext() {
        return appContext;
    }

    public PhonePrefs getPrefs() {
        return prefs;
    }

    public ControlOverlay getOverlay() {
        return overlay;
    }

    public SafetyGate getSafetyGate() {
        return safetyGate;
    }

    public PhoneA11yService getService() {
        return activeService;
    }

    public boolean isAccessibilityConnected() {
        return activeService != null;
    }

    public boolean canDrawSystemOverlay() {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(appContext);
    }

    public void attachService(PhoneA11yService service) {
        this.activeService = service;
    }

    public void detachService(PhoneA11yService service) {
        if (this.activeService == service) {
            this.activeService = null;
        }
        stopTask("无障碍服务已断开");
        overlay.teardown();
        if (prefs.isShizukuAutoEnableA11y()) {
            main.postDelayed(new Runnable() {
                @Override
                public void run() {
                    ensureAccessibilityViaShizukuAsync();
                }
            }, 1500L);
        }
    }

    /**
     * Uses Shizuku (UID 2000/0) to append PhoneA11yService into
     * secure.enabled_accessibility_services without removing other enabled services.
     */
    public JSONObject enableAccessibilityViaShizuku() {
        JSONObject out = new JSONObject();
        try {
            if (isAccessibilityConnected()) {
                out.put("ok", true);
                out.put("connected", true);
                out.put("message", "无障碍服务已处于开启状态");
                return out;
            }
            if (!com.agy.shell.ShizukuClient.isBinderAlive()) {
                out.put("ok", false);
                out.put("connected", false);
                out.put("message", "Shizuku 未连接，请先打开 Shizuku 并确保服务正在运行");
                return out;
            }
            if (!com.agy.shell.ShizukuClient.isPermissionGranted()) {
                out.put("ok", false);
                out.put("connected", false);
                out.put("message", "Shizuku 尚未授权，请先点击「授权 Shizuku」");
                return out;
            }
            String svc = appContext.getPackageName() + "/com.agy.phone.PhoneA11yService";
            String cmd = "SVC='" + svc + "'; "
                    + "CUR=$(settings get secure enabled_accessibility_services 2>/dev/null | tr -d '\\r\\n'); "
                    + "case \":$CUR:\" in *\":$SVC:\"*) NEXT=\"$CUR\" ;; *) "
                    + "if [ -z \"$CUR\" ] || [ \"$CUR\" = \"null\" ]; then NEXT=\"$SVC\"; else NEXT=\"$CUR:$SVC\"; fi ;; esac; "
                    + "settings put secure enabled_accessibility_services \"$NEXT\" && "
                    + "settings put secure accessibility_enabled 1";
            com.agy.shell.ShizukuClient.ExecResult res = com.agy.shell.ShizukuClient.exec(cmd, 10000L);
            if (!res.ok) {
                String err = res.combinedOutput();
                if (err.isEmpty()) err = res.error;
                out.put("ok", false);
                out.put("connected", isAccessibilityConnected());
                out.put("message", "Shizuku 开启无障碍失败: " + (err.isEmpty() ? ("exit " + res.exitCode) : err));
                return out;
            }
            // Wait up to 2.5s for Android to bind PhoneA11yService
            long deadline = SystemClock.uptimeMillis() + 2500L;
            while (!isAccessibilityConnected() && SystemClock.uptimeMillis() < deadline) {
                try {
                    Thread.sleep(150L);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                    break;
                }
            }
            boolean connected = isAccessibilityConnected();
            out.put("ok", true);
            out.put("connected", connected);
            out.put("message", connected
                    ? "已通过 Shizuku 成功开启无障碍服务"
                    : "已写入系统无障碍配置，等待系统绑定服务（稍等 1-2 秒刷新）");
        } catch (Throwable t) {
            try {
                out.put("ok", false);
                out.put("connected", isAccessibilityConnected());
                out.put("message", "异常: " + t.getMessage());
            } catch (Exception ignored) {
            }
        }
        return out;
    }

    public boolean tryAutoEnableAccessibilitySync() {
        if (isAccessibilityConnected()) return true;
        if (!prefs.isShizukuAutoEnableA11y()) return false;
        if (!com.agy.shell.ShizukuClient.isBinderAlive()
                || !com.agy.shell.ShizukuClient.isPermissionGranted()) {
            return false;
        }
        long now = SystemClock.uptimeMillis();
        if (now - lastShizukuA11yAttemptMs < 4000L) {
            return isAccessibilityConnected();
        }
        lastShizukuA11yAttemptMs = now;
        enableAccessibilityViaShizuku();
        return isAccessibilityConnected();
    }

    public void ensureAccessibilityViaShizukuAsync() {
        if (isAccessibilityConnected() || !prefs.isShizukuAutoEnableA11y()) {
            return;
        }
        if (!com.agy.shell.ShizukuClient.isBinderAlive()
                || !com.agy.shell.ShizukuClient.isPermissionGranted()) {
            return;
        }
        long now = SystemClock.uptimeMillis();
        if (now - lastShizukuA11yAttemptMs < 6000L) {
            return;
        }
        lastShizukuA11yAttemptMs = now;
        Thread t = new Thread(new Runnable() {
            @Override
            public void run() {
                enableAccessibilityViaShizuku();
            }
        }, "ShizukuA11yKeepAlive");
        t.setDaemon(true);
        t.start();
    }

    public void onForegroundPackageChanged(String pkg) {
        if (pkg == null || pkg.isEmpty() || "com.android.systemui".equals(pkg)) {
            return;
        }
        synchronized (stateLock) {
            if (!pkg.equals(controlledPkg)) {
                controlledPkg = pkg;
                controlledAppName = UiTree.resolveAppLabel(appContext, pkg);
                if (taskActive && !previewMode) {
                    pushOverlayUpdateLocked(true);
                }
            }
        }
    }

    public void onScreenOff() {
        if (taskActive) {
            stopTask("屏幕已关闭，任务自动停止");
        }
    }

    /**
     * Called at the beginning of each MCP tool call. Handles stop latch cooldown,
     * pause waiting, step counting, and brings up the dark minimal floating island.
     */
    public String beginToolStep(String actionLabel, boolean countsAsStep) {
        long now = SystemClock.uptimeMillis();
        synchronized (stateLock) {
            if (stopLatched) {
                if (now - stoppedAtUptimeMs < 6000L) {
                    return "用户刚刚手动停止了手机操控任务，请立即结束当前手机操作并告知用户。";
                }
                // New turn after cooldown: reset stop latch
                stopLatched = false;
            }
            previewMode = false;
            if (!taskActive) {
                taskActive = true;
                paused = false;
                stepCount = 0;
                taskStartUptimeMs = now;
                recentSteps.clear();
                sessionAllowedPackages.clear();
                prevFingerprints = Collections.emptySet();
            }
            lastToolUptimeMs = now;
            if (countsAsStep) {
                stepCount++;
                addRecentStepLocked(stepCount + ". " + actionLabel);
            }
            lastActiveAction = actionLabel;
            currentAction = actionLabel;
            stateTag = paused ? "PAUSED" : "RUNNING";
            main.removeCallbacks(aiThinkingHint);
            pushOverlayUpdateLocked(true);
        }

        // Block cleanly while paused
        while (paused && !stopLatched) {
            synchronized (stateLock) {
                try {
                    stateLock.wait(500L);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    return "任务被中断";
                }
            }
        }
        if (stopLatched) {
            return "用户已手动停止手机操控任务，请立即停止后续手机操作。";
        }
        scheduleAutoHide(26000L);
        return null;
    }

    public void recordActionResult(String pkg, String appName, String detailAction) {
        synchronized (stateLock) {
            if (pkg != null && !pkg.isEmpty() && !"com.android.systemui".equals(pkg)) {
                controlledPkg = pkg;
                controlledAppName = (appName != null && !appName.isEmpty())
                        ? appName
                        : UiTree.resolveAppLabel(appContext, pkg);
            }
            if (detailAction != null && !detailAction.isEmpty()) {
                lastActiveAction = detailAction;
                currentAction = detailAction;
            }
            lastToolUptimeMs = SystemClock.uptimeMillis();
            if (taskActive && !stopLatched) {
                stateTag = paused ? "PAUSED" : "RUNNING";
                pushOverlayUpdateLocked(true);
            }
        }
        main.removeCallbacks(aiThinkingHint);
        if (taskActive && !paused && !previewMode && !stopLatched) {
            main.postDelayed(aiThinkingHint, 1500L);
        }
        scheduleAutoHide(26000L);
    }

    public void updateLatestTree(UiTree tree) {
        synchronized (stateLock) {
            if (latestTree != null && latestTree != tree) {
                prevFingerprints = latestTree.fingerprints;
                latestTree.recycle();
            }
            latestTree = tree;
            if (tree != null && !tree.packageName.isEmpty() && !"com.android.systemui".equals(tree.packageName)) {
                controlledPkg = tree.packageName;
                controlledAppName = tree.appLabel;
                if (taskActive) {
                    pushOverlayUpdateLocked(true);
                }
            }
        }
    }

    public UiTree getLatestTree() {
        synchronized (stateLock) {
            return latestTree;
        }
    }

    public Set<String> getPrevFingerprints() {
        synchronized (stateLock) {
            return prevFingerprints;
        }
    }

    public String drainInterjections() {
        StringBuilder sb = new StringBuilder();
        String item;
        while ((item = interjectQueue.poll()) != null) {
            if (sb.length() > 0) sb.append("\n");
            sb.append("[用户插话]: ").append(item);
        }
        return sb.toString();
    }

    public boolean isStopRequested() {
        return stopLatched;
    }

    public boolean isAppSessionAllowed(String pkg) {
        return pkg != null && sessionAllowedPackages.contains(pkg);
    }

    public void allowAppForSession(String pkg) {
        if (pkg != null && !pkg.isEmpty()) {
            sessionAllowedPackages.add(pkg);
        }
    }

    public void onWaitingPrompt(boolean isHandoff, String reason, String targetSummary,
                                String pkg, String appLabel, boolean allowAppOption,
                                ControlOverlay.ConfirmCallback callback) {
        Context hostCtx;
        synchronized (stateLock) {
            stateTag = isHandoff ? "WAITING_HANDOFF" : "WAITING_CONFIRM";
            currentAction = isHandoff ? "等待你手动处理…" : "等待确认敏感操作…";
            if (pkg != null && !pkg.isEmpty()) {
                controlledPkg = pkg;
                controlledAppName = appLabel != null && !appLabel.isEmpty()
                        ? appLabel
                        : UiTree.resolveAppLabel(appContext, pkg);
            }
            hostCtx = resolveOverlayHostContext();
            pushOverlayUpdateLocked(true);
        }
        main.removeCallbacks(aiThinkingHint);
        main.removeCallbacks(autoHideIdle);
        overlay.showConfirmCard(hostCtx, prefs.isCompatOverlay(),
                isHandoff, reason, targetSummary, pkg, appLabel, allowAppOption, callback);
    }

    public void onPromptFinished() {
        overlay.dismissConfirmCard();
        synchronized (stateLock) {
            if (taskActive && !stopLatched) {
                stateTag = paused ? "PAUSED" : "RUNNING";
                currentAction = (lastActiveAction != null && !lastActiveAction.isEmpty())
                        ? ("已放行：" + lastActiveAction)
                        : "已放行，正在执行…";
                lastToolUptimeMs = SystemClock.uptimeMillis();
                pushOverlayUpdateLocked(true);
            }
        }
        main.removeCallbacks(aiThinkingHint);
        if (taskActive && !paused && !previewMode && !stopLatched) {
            main.postDelayed(aiThinkingHint, 1500L);
        }
        scheduleAutoHide(26000L);
    }

    public boolean showPreviewOverlay() {
        Context hostCtx = resolveOverlayHostContext();
        if (hostCtx == null) {
            return false;
        }
        synchronized (stateLock) {
            previewMode = true;
            taskActive = true;
            paused = false;
            stopLatched = false;
            stateTag = "RUNNING";
            String pkg = controlledPkg.isEmpty() ? appContext.getPackageName() : controlledPkg;
            String label = UiTree.resolveAppLabel(appContext, pkg);
            overlay.showPreview(hostCtx, prefs.isCompatOverlay(), prefs.isEdgeGlow(), pkg, label);
        }
        scheduleAutoHide(15000L);
        return true;
    }

    public void stopTask(String reason) {
        main.removeCallbacks(aiThinkingHint);
        main.removeCallbacks(autoHideIdle);
        synchronized (stateLock) {
            previewMode = false;
            taskActive = false;
            paused = false;
            stopLatched = true;
            stoppedAtUptimeMs = SystemClock.uptimeMillis();
            stateTag = "STOPPED";
            currentAction = (reason != null && !reason.isEmpty()) ? reason : "已停止";
            stateLock.notifyAll();
        }
        safetyGate.cancelAll(SafetyGate.Decision.STOP);
        overlay.hideAll();
    }

    @Override
    public void onTogglePause() {
        synchronized (stateLock) {
            if (!taskActive) return;
            paused = !paused;
            stateTag = paused ? "PAUSED" : "RUNNING";
            currentAction = paused ? "已暂停（点继续恢复）" : "已恢复执行，等待 AI 继续…";
            main.removeCallbacks(aiThinkingHint);
            stateLock.notifyAll();
            pushOverlayUpdateLocked(true);
            if (!paused && !previewMode) {
                main.postDelayed(aiThinkingHint, 1500L);
            }
        }
    }

    @Override
    public void onHardStop() {
        stopTask("用户已停止任务");
    }

    @Override
    public void onInterject(String text) {
        if (text == null || text.trim().isEmpty()) return;
        String clean = text.trim();
        interjectQueue.offer(clean);
        synchronized (stateLock) {
            addRecentStepLocked("插话: " + clean);
            currentAction = "已收到插话，下一步生效";
            if (paused) {
                paused = false;
                stateTag = "RUNNING";
                stateLock.notifyAll();
            }
            pushOverlayUpdateLocked(true);
        }
    }

    @Override
    public void onInputEditingChanged(boolean editing) {
        this.inputEditing = editing;
        if (editing) {
            main.removeCallbacks(autoHideIdle);
        } else {
            scheduleAutoHide(previewMode ? 15000L : 26000L);
        }
    }

    public String getStatusJson() {
        JSONObject out = new JSONObject();
        try {
            out.put("accessibilityConnected", isAccessibilityConnected());
            out.put("overlayPermissionGranted", canDrawSystemOverlay());
            out.put("mcpRunning", PhoneMcpServer.isRunning());
            out.put("mcpPort", PhoneMcpServer.PORT);
            out.put("mcpLastEvent", PhoneMcpServer.getLastEvent());
            out.put("mcpRequestCount", PhoneMcpServer.getRequestCount());
            out.put("apiLevel", Build.VERSION.SDK_INT);
            out.put("taskActive", taskActive);
            out.put("state", stateTag);
            out.put("controlledPackage", controlledPkg);
            out.put("controlledAppName", controlledAppName);
            out.put("stepCount", stepCount);
            out.put("config", prefs.toJson());
            out.put("shizuku", com.agy.shell.ShizukuClient.getStatusJsonObject(appContext));
        } catch (Exception ignored) {
        }
        return out.toString();
    }

    private Context resolveOverlayHostContext() {
        PhoneA11yService svc = activeService;
        if (prefs.isCompatOverlay() && canDrawSystemOverlay()) {
            return appContext;
        }
        if (svc != null) {
            return svc;
        }
        if (canDrawSystemOverlay()) {
            return appContext;
        }
        return null;
    }

    private void pushOverlayUpdateLocked(boolean showNow) {
        Context hostCtx = resolveOverlayHostContext();
        if (hostCtx == null) return;
        List<String> stepsCopy = new ArrayList<>(recentSteps);
        overlay.updateState(hostCtx, prefs.isCompatOverlay(), prefs.isEdgeGlow(),
                stateTag, controlledPkg, controlledAppName, currentAction,
                stepCount, taskStartUptimeMs, stepsCopy, paused, showNow);
    }

    private void addRecentStepLocked(String line) {
        recentSteps.addLast(line);
        while (recentSteps.size() > 3) {
            recentSteps.removeFirst();
        }
    }

    private void scheduleAutoHide(long delayMs) {
        main.removeCallbacks(autoHideIdle);
        main.postDelayed(autoHideIdle, delayMs);
    }
}
