package com.agy.phone;

import android.animation.ValueAnimator;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.hardware.display.DisplayManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.text.TextUtils;
import android.util.DisplayMetrics;
import android.util.Log;
import android.util.TypedValue;
import android.view.Display;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import com.agy.ui.MainActivity;

import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * dsh-Go style dark minimal floating overlay controller:
 * - Floating Capsule (bottom): left = controlled App icon + status dot,
 *   center = live action + monospace step/timer, right = Pause/Hold-1s-Stop + Return.
 * - Upward Expanded Card: last 3 steps, inline interject text box, minimize-to-ball, Stop.
 * - Edge-Snapped 48dp Ball: draggable, snaps to left/right edge, idle dim & half-tuck,
 *   API 29+ system gesture exclusion.
 * - Confirm / Handoff Card: bottom dark minimal approval card protected by InjectGuard.
 * - EdgeBeamView: subtle breathing perimeter glow while running.
 */
public final class ControlOverlay {

    private static final String TAG = "PhoneOverlay";

    public interface ConfirmCallback {
        void onDecision(SafetyGate.Decision decision);
    }

    public interface OverlayListener {
        void onTogglePause();
        void onHardStop();
        void onInterject(String text);
        void onInputEditingChanged(boolean editing);
    }

    private enum DisplayMode {
        HIDDEN,
        CAPSULE,
        EXPANDED,
        BALL
    }

    private final Handler main = new Handler(Looper.getMainLooper());
    private final OverlayListener listener;
    private final Map<String, Drawable> iconCache = new HashMap<>();
    private final AtomicInteger captureHideCount = new AtomicInteger(0);

    private Context windowCtx;
    private WindowManager wm;
    private int currentWindowType = -1;

    private DisplayMode displayMode = DisplayMode.HIDDEN;
    private boolean showingConfirm = false;

    // Views attached to WindowManager
    private OverlayViews.EdgeBeamView edgeBeamView;
    private FrameLayout capsuleContainer;
    private WindowManager.LayoutParams capsuleLp;
    private FrameLayout ballContainer;
    private WindowManager.LayoutParams ballLp;
    private FrameLayout confirmContainer;
    private WindowManager.LayoutParams confirmLp;

    // Capsule / Expanded subviews
    private ImageView capAppIcon;
    private OverlayViews.FallbackAppIconView capFallbackIcon;
    private OverlayViews.StatusDotView capDot;
    private TextView capActionText;
    private TextView capMetaText;
    private OverlayViews.PauseHoldButton capPauseBtn;

    private LinearLayout expandedCard;
    private ImageView expAppIcon;
    private OverlayViews.FallbackAppIconView expFallbackIcon;
    private TextView expTitleText;
    private TextView expStepsText;
    private EditText expInterjectInput;
    private TextView expPauseLabel;

    // Ball subviews
    private ImageView ballAppIcon;
    private OverlayViews.FallbackAppIconView ballFallbackIcon;
    private OverlayViews.StatusDotView ballDot;

    // Cached live state for UI rendering
    private String stateTag = "IDLE";
    private String currentPkg = "";
    private String currentAppName = "待命";
    private String currentAction = "准备操控手机…";
    private int currentStep = 0;
    private long taskStartUptimeMs = 0L;
    private List<String> recentSteps = Collections.emptyList();
    private boolean paused = false;
    private boolean edgeGlowEnabled = true;
    private boolean inputEditing = false;

    // Capsule draggable position state (relative to Gravity.BOTTOM | Gravity.START)
    private int capsuleWidthPx = 0;
    private int capsuleSavedX = 0;
    private int capsuleSavedY = 0;
    private boolean capsuleHasSavedPos = false;
    private boolean capsuleTempAdjustedForExpand = false;
    private int capsulePreExpandY = 0;
    private int timerPulseStep = 0;

    // Ball idle tuck runnable
    private final Runnable ballIdleTuck = new Runnable() {
        @Override
        public void run() {
            if (ballContainer != null && displayMode == DisplayMode.BALL) {
                ballContainer.animate().alpha(0.62f).setDuration(260L).start();
            }
        }
    };

    // Timer ticker + running dot pulse
    private final Runnable timerTick = new Runnable() {
        @Override
        public void run() {
            if (displayMode == DisplayMode.CAPSULE || displayMode == DisplayMode.EXPANDED) {
                refreshMetaLine();
                if (capDot != null) {
                    if ("RUNNING".equals(stateTag) && !paused) {
                        timerPulseStep = (timerPulseStep + 1) % 2;
                        capDot.animate().alpha(timerPulseStep == 0 ? 1f : 0.42f).setDuration(550L).start();
                    } else {
                        capDot.animate().cancel();
                        capDot.setAlpha(1f);
                    }
                }
                main.postDelayed(this, 650L);
            }
        }
    };

    public ControlOverlay(OverlayListener listener) {
        this.listener = listener;
    }

    public boolean ensureHost(Context serviceOrAppCtx, boolean useCompatLayer) {
        int desiredType = resolveWindowType(serviceOrAppCtx, useCompatLayer);
        if (desiredType < 0) {
            return false;
        }
        if (wm != null && currentWindowType == desiredType && windowCtx != null) {
            return true;
        }
        teardownSync();
        Context ctx = createWindowAwareContext(serviceOrAppCtx, desiredType);
        WindowManager manager = (WindowManager) ctx.getSystemService(Context.WINDOW_SERVICE);
        if (manager == null) {
            return false;
        }
        this.windowCtx = ctx;
        this.wm = manager;
        this.currentWindowType = desiredType;
        return true;
    }

    private static int resolveWindowType(Context ctx, boolean useCompatLayer) {
        boolean isA11yService = ctx instanceof android.accessibilityservice.AccessibilityService;
        boolean canSystemOverlay = Build.VERSION.SDK_INT < Build.VERSION_CODES.M
                || Settings.canDrawOverlays(ctx);
        if (useCompatLayer && canSystemOverlay) {
            return Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                    ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                    : WindowManager.LayoutParams.TYPE_PHONE;
        }
        if (isA11yService) {
            return WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY;
        }
        if (canSystemOverlay) {
            return Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                    ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                    : WindowManager.LayoutParams.TYPE_PHONE;
        }
        return -1;
    }

    private static Context createWindowAwareContext(Context base, int windowType) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            try {
                DisplayManager dm = (DisplayManager) base.getSystemService(Context.DISPLAY_SERVICE);
                Display display = dm != null ? dm.getDisplay(Display.DEFAULT_DISPLAY) : null;
                if (display != null) {
                    return base.createDisplayContext(display).createWindowContext(windowType, null);
                }
            } catch (Throwable t) {
                Log.w(TAG, "createWindowContext fallback: " + t.getMessage());
            }
        }
        return base;
    }

    public void updateState(final Context hostCtx, final boolean compatOverlay, final boolean edgeGlow,
                            final String stateTag, final String pkg, final String appName,
                            final String action, final int step, final long startUptimeMs,
                            final List<String> steps, final boolean paused, final boolean showNow) {
        main.post(new Runnable() {
            @Override
            public void run() {
                ControlOverlay.this.edgeGlowEnabled = edgeGlow;
                ControlOverlay.this.stateTag = stateTag;
                ControlOverlay.this.currentPkg = pkg == null ? "" : pkg;
                ControlOverlay.this.currentAppName = (appName == null || appName.isEmpty()) ? "当前应用" : appName;
                ControlOverlay.this.currentAction = (action == null || action.isEmpty()) ? "执行中…" : action;
                ControlOverlay.this.currentStep = step;
                ControlOverlay.this.taskStartUptimeMs = startUptimeMs;
                ControlOverlay.this.recentSteps = steps == null ? Collections.<String>emptyList() : steps;
                ControlOverlay.this.paused = paused;

                if (!showNow) {
                    hideAllSync();
                    return;
                }
                if (!ensureHost(hostCtx, compatOverlay)) {
                    return;
                }
                if (displayMode == DisplayMode.HIDDEN) {
                    showCapsuleSync(false);
                } else {
                    refreshViewsSync();
                }
                updateEdgeBeamSync();
            }
        });
    }

    public void showPreview(final Context hostCtx, final boolean compatOverlay, final boolean edgeGlow,
                            final String pkg, final String appName) {
        updateState(hostCtx, compatOverlay, edgeGlow, "RUNNING", pkg, appName,
                "长条可随意拖动 · 点文字展开插话 / 长按暂停停止", 3,
                SystemClock.uptimeMillis() - 14000L,
                Collections.singletonList("1. 预览状态：可拖动悬浮长条，左侧实时显示被控 App 与当前动作"),
                false, true);
    }

    public void showConfirmCard(final Context hostCtx, final boolean compatOverlay,
                                final boolean isHandoff, final String reason,
                                final String targetSummary, final String pkg, final String appName,
                                final boolean allowAppOption, final ConfirmCallback callback) {
        main.post(new Runnable() {
            @Override
            public void run() {
                if (!ensureHost(hostCtx, compatOverlay)) {
                    if (callback != null) {
                        callback.onDecision(SafetyGate.Decision.DENY);
                    }
                    return;
                }
                removeConfirmSync();
                showingConfirm = true;
                confirmContainer = buildConfirmCard(isHandoff, reason, targetSummary, pkg, appName,
                        allowAppOption, callback);
                confirmLp = new WindowManager.LayoutParams(
                        WindowManager.LayoutParams.MATCH_PARENT,
                        WindowManager.LayoutParams.WRAP_CONTENT,
                        currentWindowType,
                        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                                | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                        PixelFormat.TRANSLUCENT);
                confirmLp.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL;
                confirmLp.y = OverlayViews.dp(windowCtx, 92f);
                try {
                    wm.addView(confirmContainer, confirmLp);
                    applyCaptureVisibilitySync();
                } catch (Throwable t) {
                    Log.w(TAG, "add confirm card failed: " + t.getMessage());
                    showingConfirm = false;
                    confirmContainer = null;
                    if (callback != null) {
                        callback.onDecision(SafetyGate.Decision.DENY);
                    }
                }
            }
        });
    }

    public void dismissConfirmCard() {
        main.post(new Runnable() {
            @Override
            public void run() {
                removeConfirmSync();
            }
        });
    }

    public void hideAll() {
        main.post(new Runnable() {
            @Override
            public void run() {
                hideAllSync();
            }
        });
    }

    public void teardown() {
        main.post(new Runnable() {
            @Override
            public void run() {
                teardownSync();
            }
        });
    }

    public void acquireCaptureHide() {
        int c = captureHideCount.incrementAndGet();
        if (c == 1) {
            main.post(new Runnable() {
                @Override
                public void run() {
                    applyCaptureVisibilitySync();
                }
            });
        }
    }

    public void releaseCaptureHide() {
        int c = captureHideCount.decrementAndGet();
        if (c <= 0) {
            captureHideCount.set(0);
            main.post(new Runnable() {
                @Override
                public void run() {
                    applyCaptureVisibilitySync();
                }
            });
        }
    }

    private void applyCaptureVisibilitySync() {
        int vis = captureHideCount.get() > 0 ? View.INVISIBLE : View.VISIBLE;
        if (edgeBeamView != null) edgeBeamView.setVisibility(vis);
        if (capsuleContainer != null) capsuleContainer.setVisibility(vis);
        if (ballContainer != null) ballContainer.setVisibility(vis);
        if (confirmContainer != null) confirmContainer.setVisibility(vis);
    }

    private void hideAllSync() {
        if (inputEditing) {
            exitInputEditMode();
        }
        main.removeCallbacks(timerTick);
        main.removeCallbacks(ballIdleTuck);
        displayMode = DisplayMode.HIDDEN;
        removeViewSafe(capsuleContainer);
        capsuleContainer = null;
        removeViewSafe(ballContainer);
        ballContainer = null;
        removeConfirmSync();
        removeEdgeBeamSync();
    }

    private void teardownSync() {
        hideAllSync();
        wm = null;
        windowCtx = null;
        currentWindowType = -1;
    }

    private void removeConfirmSync() {
        showingConfirm = false;
        removeViewSafe(confirmContainer);
        confirmContainer = null;
    }

    private void updateEdgeBeamSync() {
        boolean shouldGlow = edgeGlowEnabled
                && displayMode != DisplayMode.HIDDEN
                && "RUNNING".equals(stateTag)
                && !paused;
        if (!shouldGlow) {
            removeEdgeBeamSync();
            return;
        }
        if (edgeBeamView == null && wm != null && windowCtx != null) {
            edgeBeamView = new OverlayViews.EdgeBeamView(windowCtx);
            WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                    WindowManager.LayoutParams.MATCH_PARENT,
                    WindowManager.LayoutParams.MATCH_PARENT,
                    currentWindowType,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                            | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
                            | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN
                            | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                    PixelFormat.TRANSLUCENT);
            try {
                wm.addView(edgeBeamView, lp);
                edgeBeamView.startPulse();
                applyCaptureVisibilitySync();
            } catch (Throwable t) {
                edgeBeamView = null;
            }
        }
    }

    private void removeEdgeBeamSync() {
        if (edgeBeamView != null) {
            edgeBeamView.stopPulse();
            removeViewSafe(edgeBeamView);
            edgeBeamView = null;
        }
    }

    private void showCapsuleSync(boolean expanded) {
        removeViewSafe(ballContainer);
        ballContainer = null;
        main.removeCallbacks(ballIdleTuck);

        DisplayMetrics dm = windowCtx.getResources().getDisplayMetrics();
        capsuleWidthPx = Math.min(dm.widthPixels - OverlayViews.dp(windowCtx, 24f),
                OverlayViews.dp(windowCtx, 356f));
        if (!capsuleHasSavedPos) {
            capsuleSavedX = Math.max(0, (dm.widthPixels - capsuleWidthPx) / 2);
            capsuleSavedY = OverlayViews.dp(windowCtx, 24f);
            capsuleHasSavedPos = true;
        }
        capsuleSavedX = clampCapsuleX(capsuleSavedX, capsuleWidthPx);
        capsuleSavedY = clampCapsuleY(capsuleSavedY, expanded);

        if (capsuleContainer == null) {
            capsuleContainer = buildCapsuleAndExpanded();
            capsuleLp = new WindowManager.LayoutParams(
                    WindowManager.LayoutParams.WRAP_CONTENT,
                    WindowManager.LayoutParams.WRAP_CONTENT,
                    currentWindowType,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                            | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                    PixelFormat.TRANSLUCENT);
            capsuleLp.gravity = Gravity.BOTTOM | Gravity.START;
            capsuleLp.x = capsuleSavedX;
            capsuleLp.y = capsuleSavedY;
            try {
                wm.addView(capsuleContainer, capsuleLp);
            } catch (Throwable t) {
                Log.w(TAG, "add capsule failed: " + t.getMessage());
                capsuleContainer = null;
                return;
            }
        }
        displayMode = expanded ? DisplayMode.EXPANDED : DisplayMode.CAPSULE;
        expandedCard.setVisibility(expanded ? View.VISIBLE : View.GONE);
        setCapsuleFocusable(false);
        refreshViewsSync();
        applyCaptureVisibilitySync();
        main.removeCallbacks(timerTick);
        main.postDelayed(timerTick, 650L);
    }

    private int clampCapsuleX(int rawX, int widthPx) {
        if (windowCtx == null) return Math.max(0, rawX);
        DisplayMetrics dm = windowCtx.getResources().getDisplayMetrics();
        int pad = OverlayViews.dp(windowCtx, 6f);
        int w = widthPx > 0 ? widthPx : (capsuleContainer != null && capsuleContainer.getWidth() > 0
                ? capsuleContainer.getWidth() : OverlayViews.dp(windowCtx, 320f));
        int maxX = Math.max(pad, dm.widthPixels - w - pad);
        return Math.max(pad, Math.min(maxX, rawX));
    }

    private int clampCapsuleY(int rawY, boolean expanded) {
        if (windowCtx == null) return Math.max(0, rawY);
        DisplayMetrics dm = windowCtx.getResources().getDisplayMetrics();
        int minY = OverlayViews.dp(windowCtx, 12f);
        int estH = expanded
                ? (capsuleContainer != null && capsuleContainer.getHeight() > 0
                        ? capsuleContainer.getHeight() : OverlayViews.dp(windowCtx, 250f))
                : OverlayViews.dp(windowCtx, 68f);
        int maxY = Math.max(minY, dm.heightPixels - estH - OverlayViews.dp(windowCtx, 32f));
        return Math.max(minY, Math.min(maxY, rawY));
    }

    private void showBallSync() {
        main.removeCallbacks(timerTick);
        removeViewSafe(capsuleContainer);
        capsuleContainer = null;

        ballContainer = buildEdgeBall();
        DisplayMetrics dm = windowCtx.getResources().getDisplayMetrics();
        int size = OverlayViews.dp(windowCtx, 48f);
        ballLp = new WindowManager.LayoutParams(
                size,
                size,
                currentWindowType,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                        | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                PixelFormat.TRANSLUCENT);
        ballLp.gravity = Gravity.TOP | Gravity.START;
        ballLp.x = dm.widthPixels - size - OverlayViews.dp(windowCtx, 8f);
        ballLp.y = Math.round(dm.heightPixels * 0.44f);
        try {
            wm.addView(ballContainer, ballLp);
            displayMode = DisplayMode.BALL;
            refreshViewsSync();
            applyCaptureVisibilitySync();
            scheduleBallIdleTuck();
        } catch (Throwable t) {
            Log.w(TAG, "add ball failed: " + t.getMessage());
            ballContainer = null;
        }
    }

    private void scheduleBallIdleTuck() {
        main.removeCallbacks(ballIdleTuck);
        if (ballContainer != null) {
            ballContainer.animate().alpha(1f).setDuration(140L).start();
            main.postDelayed(ballIdleTuck, 3500L);
        }
    }

    private void enterInputEditMode() {
        if (capsuleContainer == null || capsuleLp == null || wm == null || expInterjectInput == null) {
            return;
        }
        if (!inputEditing) {
            inputEditing = true;
            if (listener != null) {
                listener.onInputEditingChanged(true);
            }
        }
        DisplayMetrics dm = windowCtx.getResources().getDisplayMetrics();
        capsuleLp.flags = WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL
                | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH
                | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN;
        capsuleLp.softInputMode = WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE
                | WindowManager.LayoutParams.SOFT_INPUT_ADJUST_PAN;
        // Lift the floating card cleanly into the upper half so no keyboard can cover it
        capsuleLp.gravity = Gravity.TOP | Gravity.START;
        capsuleLp.x = clampCapsuleX(capsuleSavedX, capsuleWidthPx);
        capsuleLp.y = Math.max(OverlayViews.dp(windowCtx, 68f), Math.round(dm.heightPixels * 0.14f));
        try {
            wm.updateViewLayout(capsuleContainer, capsuleLp);
        } catch (Throwable ignored) {
        }

        final Runnable showImeNow = new Runnable() {
            @Override
            public void run() {
                if (!inputEditing || expInterjectInput == null || windowCtx == null) return;
                expInterjectInput.requestFocus();
                expInterjectInput.setSelection(expInterjectInput.getText() != null ? expInterjectInput.getText().length() : 0);
                InputMethodManager imm = (InputMethodManager) windowCtx.getSystemService(Context.INPUT_METHOD_SERVICE);
                if (imm != null) {
                    imm.showSoftInput(expInterjectInput, InputMethodManager.SHOW_FORCED);
                }
            }
        };

        if (capsuleContainer.hasWindowFocus()) {
            showImeNow.run();
        } else {
            final android.view.ViewTreeObserver vto = capsuleContainer.getViewTreeObserver();
            vto.addOnWindowFocusChangeListener(new android.view.ViewTreeObserver.OnWindowFocusChangeListener() {
                @Override
                public void onWindowFocusChanged(boolean hasFocus) {
                    if (hasFocus) {
                        try {
                            if (capsuleContainer != null && capsuleContainer.getViewTreeObserver().isAlive()) {
                                capsuleContainer.getViewTreeObserver().removeOnWindowFocusChangeListener(this);
                            }
                        } catch (Throwable ignored) {
                        }
                        main.post(showImeNow);
                    }
                }
            });
            main.postDelayed(showImeNow, 55L);
        }
    }

    private void exitInputEditMode() {
        boolean wasEditing = inputEditing;
        inputEditing = false;
        if (expInterjectInput != null && windowCtx != null) {
            InputMethodManager imm = (InputMethodManager) windowCtx.getSystemService(Context.INPUT_METHOD_SERVICE);
            if (imm != null) {
                imm.hideSoftInputFromWindow(expInterjectInput.getWindowToken(), 0);
            }
            expInterjectInput.clearFocus();
        }
        if (capsuleContainer != null && capsuleLp != null && wm != null) {
            capsuleLp.flags = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                    | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN;
            capsuleLp.softInputMode = WindowManager.LayoutParams.SOFT_INPUT_STATE_UNCHANGED;
            capsuleLp.gravity = Gravity.BOTTOM | Gravity.START;
            capsuleLp.x = clampCapsuleX(capsuleSavedX, capsuleWidthPx);
            capsuleLp.y = clampCapsuleY(capsuleSavedY, displayMode == DisplayMode.EXPANDED);
            try {
                wm.updateViewLayout(capsuleContainer, capsuleLp);
            } catch (Throwable ignored) {
            }
        }
        if (wasEditing && listener != null) {
            listener.onInputEditingChanged(false);
        }
    }

    private void setCapsuleFocusable(boolean focusable) {
        if (focusable) {
            enterInputEditMode();
        } else {
            exitInputEditMode();
        }
    }

    private FrameLayout buildCapsuleAndExpanded() {
        Context ctx = windowCtx;
        FrameLayout root = new FrameLayout(ctx) {
            @Override
            public boolean dispatchKeyEvent(android.view.KeyEvent event) {
                if (inputEditing
                        && event.getKeyCode() == android.view.KeyEvent.KEYCODE_BACK
                        && event.getAction() == android.view.KeyEvent.ACTION_UP) {
                    exitInputEditMode();
                    return true;
                }
                return super.dispatchKeyEvent(event);
            }

            @Override
            public boolean onTouchEvent(MotionEvent event) {
                if (inputEditing && event.getActionMasked() == MotionEvent.ACTION_OUTSIDE) {
                    exitInputEditMode();
                    return true;
                }
                return super.onTouchEvent(event);
            }
        };

        LinearLayout stack = new LinearLayout(ctx);
        stack.setOrientation(LinearLayout.VERTICAL);
        stack.setGravity(Gravity.CENTER_HORIZONTAL);
        int maxW = Math.min(ctx.getResources().getDisplayMetrics().widthPixels - OverlayViews.dp(ctx, 24f),
                OverlayViews.dp(ctx, 356f));

        // 1. Upward Expanded Card
        expandedCard = new LinearLayout(ctx);
        expandedCard.setOrientation(LinearLayout.VERTICAL);
        expandedCard.setBackground(OverlayViews.islandBackground(ctx, 22f));
        expandedCard.setPadding(OverlayViews.dp(ctx, 14f), OverlayViews.dp(ctx, 12f),
                OverlayViews.dp(ctx, 14f), OverlayViews.dp(ctx, 12f));
        expandedCard.setElevation(OverlayViews.dp(ctx, 10f));
        expandedCard.setVisibility(View.GONE);

        // Header row: App icon + title + Minimize-to-ball pill
        LinearLayout expHeader = new LinearLayout(ctx);
        expHeader.setOrientation(LinearLayout.HORIZONTAL);
        expHeader.setGravity(Gravity.CENTER_VERTICAL);

        FrameLayout expIconBox = createAppIconSlot(ctx, 24);
        expAppIcon = (ImageView) expIconBox.getChildAt(0);
        expFallbackIcon = (OverlayViews.FallbackAppIconView) expIconBox.getChildAt(1);
        expHeader.addView(expIconBox);

        expTitleText = new TextView(ctx);
        expTitleText.setTextColor(OverlayViews.COLOR_TEXT_PRIMARY);
        expTitleText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.5f);
        expTitleText.setTypeface(Typeface.DEFAULT_BOLD);
        expTitleText.setSingleLine(true);
        expTitleText.setEllipsize(TextUtils.TruncateAt.END);
        LinearLayout.LayoutParams titleLp = new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f);
        titleLp.leftMargin = OverlayViews.dp(ctx, 8f);
        titleLp.rightMargin = OverlayViews.dp(ctx, 8f);
        expHeader.addView(expTitleText, titleLp);

        TextView minBtn = makeActionPill(ctx, "收成小球", OverlayViews.COLOR_BTN_BG, OverlayViews.COLOR_TEXT_SECONDARY);
        minBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                if (InjectGuard.isRecentlyInjected()) return;
                showBallSync();
            }
        });
        expHeader.addView(minBtn);
        attachCapsuleDragListener(expHeader, false);
        expandedCard.addView(expHeader);

        // Recent 3 steps log
        expStepsText = new TextView(ctx);
        expStepsText.setTextColor(OverlayViews.COLOR_TEXT_SECONDARY);
        expStepsText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f);
        expStepsText.setTypeface(Typeface.MONOSPACE);
        expStepsText.setLineSpacing(OverlayViews.dp(ctx, 2f), 1f);
        LinearLayout.LayoutParams stepsLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        stepsLp.topMargin = OverlayViews.dp(ctx, 8f);
        stepsLp.bottomMargin = OverlayViews.dp(ctx, 8f);
        expandedCard.addView(expStepsText, stepsLp);

        // Interject input row
        LinearLayout inputRow = new LinearLayout(ctx);
        inputRow.setOrientation(LinearLayout.HORIZONTAL);
        inputRow.setGravity(Gravity.CENTER_VERTICAL);

        expInterjectInput = new EditText(ctx);
        expInterjectInput.setHint("插话给 AI，下一步立刻生效…");
        expInterjectInput.setHintTextColor(0x889CA3AF);
        expInterjectInput.setTextColor(OverlayViews.COLOR_TEXT_PRIMARY);
        expInterjectInput.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f);
        expInterjectInput.setSingleLine(true);
        expInterjectInput.setImeOptions(EditorInfo.IME_ACTION_SEND);
        expInterjectInput.setBackground(OverlayViews.pillBackground(ctx, 0xFF1A1B21, OverlayViews.COLOR_BORDER, 14f));
        expInterjectInput.setPadding(OverlayViews.dp(ctx, 10f), OverlayViews.dp(ctx, 7f),
                OverlayViews.dp(ctx, 10f), OverlayViews.dp(ctx, 7f));
        expInterjectInput.setOnTouchListener(new View.OnTouchListener() {
            @Override
            public boolean onTouch(View v, MotionEvent event) {
                if (event.getActionMasked() == MotionEvent.ACTION_DOWN && !inputEditing) {
                    enterInputEditMode();
                } else if (event.getActionMasked() == MotionEvent.ACTION_UP) {
                    enterInputEditMode();
                }
                return false;
            }
        });
        expInterjectInput.setOnEditorActionListener(new TextView.OnEditorActionListener() {
            @Override
            public boolean onEditorAction(TextView v, int actionId, android.view.KeyEvent event) {
                if (actionId == EditorInfo.IME_ACTION_SEND) {
                    submitInterject();
                    return true;
                }
                return false;
            }
        });
        LinearLayout.LayoutParams inputLp = new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f);
        inputLp.rightMargin = OverlayViews.dp(ctx, 6f);
        inputRow.addView(expInterjectInput, inputLp);

        TextView sendBtn = makeActionPill(ctx, "发送", 0xFF2563EB, Color.WHITE);
        sendBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                if (InjectGuard.isRecentlyInjected()) return;
                submitInterject();
            }
        });
        inputRow.addView(sendBtn);
        expandedCard.addView(inputRow);

        // Footer buttons: Pause/Resume + Stop
        LinearLayout footerRow = new LinearLayout(ctx);
        footerRow.setOrientation(LinearLayout.HORIZONTAL);
        footerRow.setGravity(Gravity.END | Gravity.CENTER_VERTICAL);
        LinearLayout.LayoutParams footerLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        footerLp.topMargin = OverlayViews.dp(ctx, 8f);

        expPauseLabel = makeActionPill(ctx, "暂停", OverlayViews.COLOR_BTN_BG, OverlayViews.COLOR_TEXT_PRIMARY);
        expPauseLabel.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                if (InjectGuard.isRecentlyInjected()) return;
                if (listener != null) listener.onTogglePause();
            }
        });
        LinearLayout.LayoutParams pBtnLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        pBtnLp.rightMargin = OverlayViews.dp(ctx, 8f);
        footerRow.addView(expPauseLabel, pBtnLp);

        TextView stopBtn = makeActionPill(ctx, "停止任务", 0xFFDC2626, Color.WHITE);
        stopBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                if (InjectGuard.isRecentlyInjected()) return;
                if (listener != null) listener.onHardStop();
            }
        });
        footerRow.addView(stopBtn);
        expandedCard.addView(footerRow, footerLp);

        LinearLayout.LayoutParams expCardLp = new LinearLayout.LayoutParams(maxW, LinearLayout.LayoutParams.WRAP_CONTENT);
        expCardLp.bottomMargin = OverlayViews.dp(ctx, 8f);
        stack.addView(expandedCard, expCardLp);

        // 2. Main Dark Minimal Capsule (dsh-Go style: left = controlled App icon)
        LinearLayout capsule = new LinearLayout(ctx);
        capsule.setOrientation(LinearLayout.HORIZONTAL);
        capsule.setGravity(Gravity.CENTER_VERTICAL);
        capsule.setBackground(OverlayViews.islandBackground(ctx, 24f));
        capsule.setElevation(OverlayViews.dp(ctx, 10f));
        capsule.setPadding(OverlayViews.dp(ctx, 10f), OverlayViews.dp(ctx, 8f),
                OverlayViews.dp(ctx, 10f), OverlayViews.dp(ctx, 8f));

        // Left: Controlled App Icon + corner status dot
        FrameLayout iconBadgeWrap = new FrameLayout(ctx);
        int slotPx = OverlayViews.dp(ctx, 32f);
        FrameLayout appSlot = createAppIconSlot(ctx, 30);
        capAppIcon = (ImageView) appSlot.getChildAt(0);
        capFallbackIcon = (OverlayViews.FallbackAppIconView) appSlot.getChildAt(1);
        iconBadgeWrap.addView(appSlot, new FrameLayout.LayoutParams(
                OverlayViews.dp(ctx, 30f), OverlayViews.dp(ctx, 30f), Gravity.CENTER));

        capDot = new OverlayViews.StatusDotView(ctx);
        int dotPx = OverlayViews.dp(ctx, 10f);
        iconBadgeWrap.addView(capDot, new FrameLayout.LayoutParams(dotPx, dotPx, Gravity.BOTTOM | Gravity.END));
        capsule.addView(iconBadgeWrap, new LinearLayout.LayoutParams(slotPx, slotPx));

        // Center: 2-line live status + monospace meta
        LinearLayout centerCol = new LinearLayout(ctx);
        centerCol.setOrientation(LinearLayout.VERTICAL);

        capActionText = new TextView(ctx);
        capActionText.setTextColor(OverlayViews.COLOR_TEXT_PRIMARY);
        capActionText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.2f);
        capActionText.setTypeface(Typeface.DEFAULT_BOLD);
        capActionText.setSingleLine(false);
        capActionText.setMaxLines(2);
        capActionText.setLineSpacing(OverlayViews.dp(ctx, 1f), 1f);
        capActionText.setEllipsize(TextUtils.TruncateAt.END);
        centerCol.addView(capActionText);

        capMetaText = new TextView(ctx);
        capMetaText.setTextColor(OverlayViews.COLOR_TEXT_SECONDARY);
        capMetaText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 10.5f);
        capMetaText.setTypeface(Typeface.MONOSPACE);
        capMetaText.setSingleLine(true);
        capMetaText.setEllipsize(TextUtils.TruncateAt.END);
        centerCol.addView(capMetaText);

        LinearLayout.LayoutParams centerLp = new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f);
        centerLp.leftMargin = OverlayViews.dp(ctx, 10f);
        centerLp.rightMargin = OverlayViews.dp(ctx, 8f);
        capsule.addView(centerCol, centerLp);

        // Right 1: Pause / Hold-1s-to-Stop button
        int btnSize = OverlayViews.dp(ctx, 32f);
        capPauseBtn = new OverlayViews.PauseHoldButton(ctx);
        attachHoldToStopListener(capPauseBtn, new Runnable() {
            @Override
            public void run() {
                if (listener != null) listener.onTogglePause();
            }
        }, new Runnable() {
            @Override
            public void run() {
                if (listener != null) listener.onHardStop();
            }
        });
        LinearLayout.LayoutParams pauseLp = new LinearLayout.LayoutParams(btnSize, btnSize);
        pauseLp.rightMargin = OverlayViews.dp(ctx, 6f);
        capsule.addView(capPauseBtn, pauseLp);

        // Right 2: Return to Antigravity
        OverlayViews.ReturnButton returnBtn = new OverlayViews.ReturnButton(ctx);
        returnBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                if (InjectGuard.isRecentlyInjected()) return;
                bringAntigravityToFront();
            }
        });
        capsule.addView(returnBtn, new LinearLayout.LayoutParams(btnSize, btnSize));
        attachCapsuleDragListener(capsule, true);

        stack.addView(capsule, new LinearLayout.LayoutParams(maxW, LinearLayout.LayoutParams.WRAP_CONTENT));
        root.addView(stack, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.WRAP_CONTENT, FrameLayout.LayoutParams.WRAP_CONTENT));
        return root;
    }

    private void toggleExpandedFromCapsule() {
        if (expandedCard == null || capsuleContainer == null || capsuleLp == null || wm == null) {
            return;
        }
        boolean nextExpanded = displayMode != DisplayMode.EXPANDED;
        displayMode = nextExpanded ? DisplayMode.EXPANDED : DisplayMode.CAPSULE;
        expandedCard.setVisibility(nextExpanded ? View.VISIBLE : View.GONE);
        if (!nextExpanded) {
            if (inputEditing) {
                hideImeAndBlur();
            } else if (capsuleTempAdjustedForExpand) {
                capsuleTempAdjustedForExpand = false;
                capsuleSavedY = clampCapsuleY(capsulePreExpandY, false);
                capsuleLp.y = capsuleSavedY;
                try {
                    wm.updateViewLayout(capsuleContainer, capsuleLp);
                } catch (Throwable ignored) {
                }
            }
        } else if (!inputEditing) {
            int maxSafeExpandedY = clampCapsuleY(capsuleSavedY, true);
            if (capsuleSavedY > maxSafeExpandedY) {
                capsulePreExpandY = capsuleSavedY;
                capsuleTempAdjustedForExpand = true;
                capsuleLp.y = maxSafeExpandedY;
                try {
                    wm.updateViewLayout(capsuleContainer, capsuleLp);
                } catch (Throwable ignored) {
                }
            } else {
                capsuleTempAdjustedForExpand = false;
            }
        }
    }

    private void attachCapsuleDragListener(View dragHandle, final boolean tapTogglesExpand) {
        if (windowCtx == null || dragHandle == null) return;
        final int touchSlop = ViewConfiguration.get(windowCtx).getScaledTouchSlop();
        dragHandle.setOnTouchListener(new View.OnTouchListener() {
            float downRawX, downRawY;
            int startX, startY;
            boolean dragging;

            @Override
            public boolean onTouch(View v, MotionEvent e) {
                if (InjectGuard.isRecentlyInjected()) return true;
                if (inputEditing || capsuleContainer == null || capsuleLp == null || wm == null) {
                    return false;
                }
                switch (e.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN:
                        downRawX = e.getRawX();
                        downRawY = e.getRawY();
                        startX = capsuleLp.x;
                        startY = capsuleLp.y;
                        dragging = false;
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        float dx = e.getRawX() - downRawX;
                        float dy = e.getRawY() - downRawY;
                        if (!dragging && (Math.abs(dx) > touchSlop || Math.abs(dy) > touchSlop)) {
                            dragging = true;
                        }
                        if (dragging) {
                            capsuleLp.gravity = Gravity.BOTTOM | Gravity.START;
                            int w = capsuleContainer.getWidth() > 0 ? capsuleContainer.getWidth() : capsuleWidthPx;
                            capsuleLp.x = clampCapsuleX(Math.round(startX + dx), w);
                            capsuleLp.y = clampCapsuleY(Math.round(startY - dy),
                                    displayMode == DisplayMode.EXPANDED);
                            capsuleSavedX = capsuleLp.x;
                            capsuleSavedY = capsuleLp.y;
                            capsuleHasSavedPos = true;
                            capsuleTempAdjustedForExpand = false;
                            try {
                                wm.updateViewLayout(capsuleContainer, capsuleLp);
                            } catch (Throwable ignored) {
                            }
                        }
                        return true;
                    case MotionEvent.ACTION_UP:
                    case MotionEvent.ACTION_CANCEL:
                        if (!dragging && tapTogglesExpand && e.getActionMasked() == MotionEvent.ACTION_UP) {
                            toggleExpandedFromCapsule();
                        }
                        return true;
                }
                return false;
            }
        });
    }

    private FrameLayout buildEdgeBall() {
        final Context ctx = windowCtx;
        final int size = OverlayViews.dp(ctx, 48f);
        final FrameLayout ball = new FrameLayout(ctx);
        ball.setBackground(OverlayViews.islandBackground(ctx, 24f));
        ball.setElevation(OverlayViews.dp(ctx, 8f));

        FrameLayout slot = createAppIconSlot(ctx, 28);
        ballAppIcon = (ImageView) slot.getChildAt(0);
        ballFallbackIcon = (OverlayViews.FallbackAppIconView) slot.getChildAt(1);
        ball.addView(slot, new FrameLayout.LayoutParams(
                OverlayViews.dp(ctx, 28f), OverlayViews.dp(ctx, 28f), Gravity.CENTER));

        ballDot = new OverlayViews.StatusDotView(ctx);
        int dotPx = OverlayViews.dp(ctx, 11f);
        FrameLayout.LayoutParams dotLp = new FrameLayout.LayoutParams(dotPx, dotPx, Gravity.BOTTOM | Gravity.END);
        dotLp.rightMargin = OverlayViews.dp(ctx, 5f);
        dotLp.bottomMargin = OverlayViews.dp(ctx, 5f);
        ball.addView(ballDot, dotLp);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ball.addOnLayoutChangeListener(new View.OnLayoutChangeListener() {
                @Override
                public void onLayoutChange(View v, int l, int t, int r, int b,
                                           int ol, int ot, int or, int ob) {
                    v.setSystemGestureExclusionRects(
                            Collections.singletonList(new Rect(0, 0, v.getWidth(), v.getHeight())));
                }
            });
        }

        final int touchSlop = ViewConfiguration.get(ctx).getScaledTouchSlop();
        ball.setOnTouchListener(new View.OnTouchListener() {
            float downRawX, downRawY;
            int startX, startY;
            boolean dragging;
            boolean longStopped;
            final Runnable holdStop = new Runnable() {
                @Override
                public void run() {
                    if (!dragging && !InjectGuard.isRecentlyInjected()) {
                        longStopped = true;
                        if (listener != null) listener.onHardStop();
                    }
                }
            };

            @Override
            public boolean onTouch(View v, MotionEvent e) {
                if (InjectGuard.isRecentlyInjected()) return true;
                switch (e.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN:
                        downRawX = e.getRawX();
                        downRawY = e.getRawY();
                        startX = ballLp != null ? ballLp.x : 0;
                        startY = ballLp != null ? ballLp.y : 0;
                        dragging = false;
                        longStopped = false;
                        main.removeCallbacks(ballIdleTuck);
                        ball.animate().alpha(1f).setDuration(100L).start();
                        main.postDelayed(holdStop, 1000L);
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        float dx = e.getRawX() - downRawX;
                        float dy = e.getRawY() - downRawY;
                        if (!dragging && (Math.abs(dx) > touchSlop || Math.abs(dy) > touchSlop)) {
                            dragging = true;
                            main.removeCallbacks(holdStop);
                        }
                        if (dragging && ballLp != null && wm != null) {
                            DisplayMetrics dm = ctx.getResources().getDisplayMetrics();
                            ballLp.x = Math.max(0, Math.min(dm.widthPixels - size, Math.round(startX + dx)));
                            ballLp.y = Math.max(OverlayViews.dp(ctx, 24f),
                                    Math.min(dm.heightPixels - size - OverlayViews.dp(ctx, 24f), Math.round(startY + dy)));
                            try {
                                wm.updateViewLayout(ball, ballLp);
                            } catch (Throwable ignored) {
                            }
                        }
                        return true;
                    case MotionEvent.ACTION_UP:
                    case MotionEvent.ACTION_CANCEL:
                        main.removeCallbacks(holdStop);
                        if (longStopped) return true;
                        if (!dragging) {
                            showCapsuleSync(false);
                        } else if (ballLp != null && wm != null) {
                            DisplayMetrics dm = ctx.getResources().getDisplayMetrics();
                            int edgePad = OverlayViews.dp(ctx, 8f);
                            int targetX = (ballLp.x + size / 2 < dm.widthPixels / 2)
                                    ? edgePad
                                    : (dm.widthPixels - size - edgePad);
                            animateBallSnapX(ball, ballLp.x, targetX);
                            scheduleBallIdleTuck();
                        }
                        return true;
                }
                return false;
            }
        });

        return ball;
    }

    private void animateBallSnapX(final View ball, int fromX, int toX) {
        ValueAnimator anim = ValueAnimator.ofInt(fromX, toX);
        anim.setDuration(190L);
        anim.addUpdateListener(new ValueAnimator.AnimatorUpdateListener() {
            @Override
            public void onAnimationUpdate(ValueAnimator animation) {
                if (ballContainer == ball && ballLp != null && wm != null) {
                    ballLp.x = (Integer) animation.getAnimatedValue();
                    try {
                        wm.updateViewLayout(ball, ballLp);
                    } catch (Throwable ignored) {
                    }
                }
            }
        });
        anim.start();
    }

    private FrameLayout buildConfirmCard(final boolean isHandoff, final String reason,
                                         final String targetSummary, final String pkg,
                                         final String appName, final boolean allowAppOption,
                                         final ConfirmCallback callback) {
        Context ctx = windowCtx;
        FrameLayout outer = new FrameLayout(ctx);
        int side = OverlayViews.dp(ctx, 14f);
        outer.setPadding(side, 0, side, 0);

        LinearLayout card = new LinearLayout(ctx);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setBackground(OverlayViews.islandBackground(ctx, 22f));
        card.setElevation(OverlayViews.dp(ctx, 12f));
        card.setPadding(OverlayViews.dp(ctx, 16f), OverlayViews.dp(ctx, 14f),
                OverlayViews.dp(ctx, 16f), OverlayViews.dp(ctx, 14f));

        // Title line
        LinearLayout top = new LinearLayout(ctx);
        top.setOrientation(LinearLayout.HORIZONTAL);
        top.setGravity(Gravity.CENTER_VERTICAL);

        FrameLayout slot = createAppIconSlot(ctx, 24);
        bindAppIcon((ImageView) slot.getChildAt(0), (OverlayViews.FallbackAppIconView) slot.getChildAt(1), pkg);
        top.addView(slot);

        TextView title = new TextView(ctx);
        title.setText(isHandoff ? "需要你手动处理" : "敏感操作确认");
        title.setTextColor(isHandoff ? OverlayViews.COLOR_ACCENT : OverlayViews.COLOR_AMBER);
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13.5f);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        LinearLayout.LayoutParams tLp = new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f);
        tLp.leftMargin = OverlayViews.dp(ctx, 8f);
        top.addView(title, tLp);
        card.addView(top);

        TextView reasonTv = new TextView(ctx);
        reasonTv.setText(reason);
        reasonTv.setTextColor(OverlayViews.COLOR_TEXT_PRIMARY);
        reasonTv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f);
        LinearLayout.LayoutParams rLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        rLp.topMargin = OverlayViews.dp(ctx, 8f);
        card.addView(reasonTv, rLp);

        if (targetSummary != null && !targetSummary.isEmpty()) {
            TextView subTv = new TextView(ctx);
            subTv.setText((appName != null && !appName.isEmpty() ? appName + " · " : "") + targetSummary);
            subTv.setTextColor(OverlayViews.COLOR_TEXT_SECONDARY);
            subTv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11.5f);
            LinearLayout.LayoutParams sLp = new LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
            sLp.topMargin = OverlayViews.dp(ctx, 4f);
            card.addView(subTv, sLp);
        }

        LinearLayout btnRow = new LinearLayout(ctx);
        btnRow.setOrientation(LinearLayout.HORIZONTAL);
        btnRow.setGravity(Gravity.END | Gravity.CENTER_VERTICAL);
        LinearLayout.LayoutParams rowLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        rowLp.topMargin = OverlayViews.dp(ctx, 12f);

        if (isHandoff) {
            TextView stopBtn = makeActionPill(ctx, "停止任务", 0xFFDC2626, Color.WHITE);
            stopBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    if (InjectGuard.isRecentlyInjected()) return;
                    removeConfirmSync();
                    if (callback != null) callback.onDecision(SafetyGate.Decision.STOP);
                }
            });
            LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
            sp.rightMargin = OverlayViews.dp(ctx, 8f);
            btnRow.addView(stopBtn, sp);

            TextView contBtn = makeActionPill(ctx, "我处理好了，继续", 0xFF2563EB, Color.WHITE);
            contBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    if (InjectGuard.isRecentlyInjected()) return;
                    removeConfirmSync();
                    if (callback != null) callback.onDecision(SafetyGate.Decision.ALLOW_ONCE);
                }
            });
            btnRow.addView(contBtn);
        } else {
            TextView denyBtn = makeActionPill(ctx, "拒绝", OverlayViews.COLOR_BTN_BG, OverlayViews.COLOR_TEXT_PRIMARY);
            denyBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    if (InjectGuard.isRecentlyInjected()) return;
                    removeConfirmSync();
                    if (callback != null) callback.onDecision(SafetyGate.Decision.DENY);
                }
            });
            LinearLayout.LayoutParams dpLp = new LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
            dpLp.rightMargin = OverlayViews.dp(ctx, 6f);
            btnRow.addView(denyBtn, dpLp);

            if (allowAppOption) {
                TextView allowAppBtn = makeActionPill(ctx, "本次放行该应用", 0xFF374151, OverlayViews.COLOR_TEXT_PRIMARY);
                allowAppBtn.setOnClickListener(new View.OnClickListener() {
                    @Override
                    public void onClick(View v) {
                        if (InjectGuard.isRecentlyInjected()) return;
                        removeConfirmSync();
                        if (callback != null) callback.onDecision(SafetyGate.Decision.ALLOW_APP_SESSION);
                    }
                });
                LinearLayout.LayoutParams apLp = new LinearLayout.LayoutParams(
                        LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
                apLp.rightMargin = OverlayViews.dp(ctx, 6f);
                btnRow.addView(allowAppBtn, apLp);
            }

            TextView allowBtn = makeActionPill(ctx, "允许一次", 0xFF2563EB, Color.WHITE);
            allowBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    if (InjectGuard.isRecentlyInjected()) return;
                    removeConfirmSync();
                    if (callback != null) callback.onDecision(SafetyGate.Decision.ALLOW_ONCE);
                }
            });
            btnRow.addView(allowBtn);
        }

        card.addView(btnRow, rowLp);
        outer.addView(card, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.WRAP_CONTENT));
        return outer;
    }

    private void attachHoldToStopListener(final OverlayViews.PauseHoldButton btn,
                                          final Runnable onShortTap,
                                          final Runnable onHoldComplete) {
        btn.setOnTouchListener(new View.OnTouchListener() {
            ValueAnimator holdAnim;
            boolean triggered;

            @Override
            public boolean onTouch(View v, MotionEvent event) {
                if (InjectGuard.isRecentlyInjected()) return true;
                switch (event.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN:
                        triggered = false;
                        if (holdAnim != null) holdAnim.cancel();
                        holdAnim = ValueAnimator.ofFloat(0f, 1f);
                        holdAnim.setDuration(1000L);
                        holdAnim.addUpdateListener(new ValueAnimator.AnimatorUpdateListener() {
                            @Override
                            public void onAnimationUpdate(ValueAnimator animation) {
                                float val = (Float) animation.getAnimatedValue();
                                btn.setHoldProgress(val);
                                if (val >= 0.999f && !triggered) {
                                    triggered = true;
                                    btn.setHoldProgress(0f);
                                    onHoldComplete.run();
                                }
                            }
                        });
                        holdAnim.start();
                        return true;
                    case MotionEvent.ACTION_UP:
                    case MotionEvent.ACTION_CANCEL:
                        if (holdAnim != null) {
                            holdAnim.cancel();
                            holdAnim = null;
                        }
                        btn.setHoldProgress(0f);
                        if (!triggered && event.getActionMasked() == MotionEvent.ACTION_UP) {
                            onShortTap.run();
                        }
                        return true;
                }
                return false;
            }
        });
    }

    private void submitInterject() {
        if (expInterjectInput == null) return;
        String text = expInterjectInput.getText() != null ? expInterjectInput.getText().toString().trim() : "";
        expInterjectInput.setText("");
        hideImeAndBlur();
        if (!text.isEmpty() && listener != null) {
            listener.onInterject(text);
        }
    }

    private void hideImeAndBlur() {
        exitInputEditMode();
    }

    private void bringAntigravityToFront() {
        if (windowCtx == null) return;
        try {
            Intent i = new Intent(windowCtx, MainActivity.class);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
            windowCtx.startActivity(i);
        } catch (Throwable ignored) {
        }
    }

    private void refreshViewsSync() {
        int dotColor = resolveStatusColor();
        if (capActionText != null) {
            capActionText.setText(currentAction);
        }
        refreshMetaLine();
        if (capDot != null) {
            capDot.setDotColor(dotColor);
        }
        if (capPauseBtn != null) {
            capPauseBtn.setPaused(paused);
        }
        if (capAppIcon != null && capFallbackIcon != null) {
            bindAppIcon(capAppIcon, capFallbackIcon, currentPkg);
        }
        if (expAppIcon != null && expFallbackIcon != null) {
            bindAppIcon(expAppIcon, expFallbackIcon, currentPkg);
        }
        if (expTitleText != null) {
            expTitleText.setText(currentAppName + (paused ? " · 已暂停" : " · 运行中"));
        }
        if (expPauseLabel != null) {
            expPauseLabel.setText(paused ? "继续" : "暂停");
        }
        if (expStepsText != null) {
            if (recentSteps.isEmpty()) {
                expStepsText.setText("暂无步骤记录");
            } else {
                StringBuilder sb = new StringBuilder();
                for (int i = 0; i < recentSteps.size(); i++) {
                    if (i > 0) sb.append('\n');
                    sb.append(recentSteps.get(i));
                }
                expStepsText.setText(sb.toString());
            }
        }
        if (ballAppIcon != null && ballFallbackIcon != null) {
            bindAppIcon(ballAppIcon, ballFallbackIcon, currentPkg);
        }
        if (ballDot != null) {
            ballDot.setDotColor(dotColor);
        }
    }

    private void refreshMetaLine() {
        if (capMetaText == null) return;
        long sec = taskStartUptimeMs > 0L
                ? Math.max(0L, (SystemClock.uptimeMillis() - taskStartUptimeMs) / 1000L)
                : 0L;
        String elapsed = String.format(Locale.US, "%d:%02d", sec / 60L, sec % 60L);
        String prefix = paused ? "已暂停" : currentAppName;
        capMetaText.setText(prefix + " · 第 " + currentStep + " 步 · " + elapsed);
    }

    private int resolveStatusColor() {
        if ("STOPPED".equals(stateTag)) return OverlayViews.COLOR_RED;
        if ("DONE".equals(stateTag)) return OverlayViews.COLOR_GREEN;
        if (paused || "PAUSED".equals(stateTag) || "WAITING_CONFIRM".equals(stateTag) || "WAITING_HANDOFF".equals(stateTag)) {
            return OverlayViews.COLOR_AMBER;
        }
        return OverlayViews.COLOR_ACCENT;
    }

    private FrameLayout createAppIconSlot(Context ctx, int sizeDp) {
        int px = OverlayViews.dp(ctx, sizeDp);
        FrameLayout box = new FrameLayout(ctx);
        box.setLayoutParams(new LinearLayout.LayoutParams(px, px));

        ImageView iv = new ImageView(ctx);
        iv.setScaleType(ImageView.ScaleType.FIT_CENTER);
        iv.setVisibility(View.GONE);
        box.addView(iv, new FrameLayout.LayoutParams(px, px));

        OverlayViews.FallbackAppIconView fb = new OverlayViews.FallbackAppIconView(ctx);
        box.addView(fb, new FrameLayout.LayoutParams(px, px));
        return box;
    }

    private void bindAppIcon(ImageView iv, OverlayViews.FallbackAppIconView fb, String pkg) {
        Drawable icon = loadAppIcon(pkg);
        if (icon != null) {
            iv.setImageDrawable(icon);
            iv.setVisibility(View.VISIBLE);
            fb.setVisibility(View.GONE);
        } else {
            iv.setVisibility(View.GONE);
            fb.setVisibility(View.VISIBLE);
        }
    }

    private Drawable loadAppIcon(String pkg) {
        if (windowCtx == null || pkg == null || pkg.isEmpty()) {
            return null;
        }
        if (iconCache.containsKey(pkg)) {
            return iconCache.get(pkg);
        }
        try {
            PackageManager pm = windowCtx.getPackageManager();
            Drawable d = pm.getApplicationIcon(pkg);
            if (iconCache.size() > 40) {
                iconCache.clear();
            }
            iconCache.put(pkg, d);
            return d;
        } catch (Throwable ignored) {
            return null;
        }
    }

    private TextView makeActionPill(Context ctx, String label, int bg, int fg) {
        TextView tv = new TextView(ctx);
        tv.setText(label);
        tv.setTextColor(fg);
        tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11.5f);
        tv.setTypeface(Typeface.DEFAULT_BOLD);
        tv.setBackground(OverlayViews.pillBackground(ctx, bg, OverlayViews.COLOR_BORDER, 14f));
        tv.setPadding(OverlayViews.dp(ctx, 11f), OverlayViews.dp(ctx, 6f),
                OverlayViews.dp(ctx, 11f), OverlayViews.dp(ctx, 6f));
        return tv;
    }

    private void removeViewSafe(View v) {
        if (v != null && wm != null) {
            try {
                wm.removeViewImmediate(v);
            } catch (Throwable ignored) {
            }
        }
    }
}
