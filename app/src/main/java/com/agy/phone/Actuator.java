package com.agy.phone;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.GestureDescription;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.graphics.Path;
import android.graphics.Rect;
import android.os.Bundle;
import android.util.DisplayMetrics;
import android.view.accessibility.AccessibilityNodeInfo;

import java.util.Locale;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Executes Accessibility actions and gesture fallbacks (click, tap, long press,
 * swipe, scroll, text input, and global navigation keys).
 */
public final class Actuator {

    private Actuator() {
    }

    public static boolean clickNode(AccessibilityService service, UiTree.UiNode target,
                                    boolean longPress, boolean doubleTap) {
        if (service == null || target == null) {
            return false;
        }
        InjectGuard.mark();
        if (doubleTap) {
            boolean first = dispatchTap(service, target.bounds.centerX(), target.bounds.centerY(), false);
            sleepQuietly(85L);
            boolean second = dispatchTap(service, target.bounds.centerX(), target.bounds.centerY(), false);
            return first || second;
        }

        AccessibilityNodeInfo cur = target.node;
        if (cur != null) {
            int action = longPress
                    ? AccessibilityNodeInfo.ACTION_LONG_CLICK
                    : AccessibilityNodeInfo.ACTION_CLICK;
            if (tryActionUpward(cur, action, 4)) {
                return true;
            }
        }
        return dispatchTap(service, target.bounds.centerX(), target.bounds.centerY(), longPress);
    }

    public static boolean dispatchTap(AccessibilityService service, int x, int y, boolean longPress) {
        if (service == null) return false;
        DisplayMetrics dm = service.getResources().getDisplayMetrics();
        float cx = clamp(x, 2, Math.max(2, dm.widthPixels - 2));
        float cy = clamp(y, 2, Math.max(2, dm.heightPixels - 2));
        Path path = new Path();
        path.moveTo(cx, cy);
        long duration = longPress ? 650L : 65L;
        return runGesture(service, path, duration);
    }

    public static boolean dispatchSwipe(AccessibilityService service,
                                        float x1, float y1, float x2, float y2, long durationMs) {
        if (service == null) return false;
        DisplayMetrics dm = service.getResources().getDisplayMetrics();
        float sx = clamp(x1, 4, Math.max(4, dm.widthPixels - 4));
        float sy = clamp(y1, 4, Math.max(4, dm.heightPixels - 4));
        float ex = clamp(x2, 4, Math.max(4, dm.widthPixels - 4));
        float ey = clamp(y2, 4, Math.max(4, dm.heightPixels - 4));
        Path path = new Path();
        path.moveTo(sx, sy);
        path.lineTo(ex, ey);
        long dur = Math.max(120L, Math.min(2000L, durationMs));
        return runGesture(service, path, dur);
    }

    public static boolean typeText(AccessibilityService service, UiTree.UiNode target,
                                   String text, boolean clear) {
        if (service == null || target == null) return false;
        InjectGuard.mark();
        String safe = text == null ? "" : text;
        AccessibilityNodeInfo node = target.node;

        // Ensure focus first
        if (node != null) {
            try {
                node.performAction(AccessibilityNodeInfo.ACTION_FOCUS);
                node.performAction(AccessibilityNodeInfo.ACTION_CLICK);
            } catch (Throwable ignored) {
            }
        } else {
            dispatchTap(service, target.bounds.centerX(), target.bounds.centerY(), false);
        }
        sleepQuietly(120L);

        if (node != null) {
            try {
                String finalText = safe;
                if (!clear) {
                    CharSequence existing = node.getText();
                    if (existing != null && existing.length() > 0 && !node.isPassword()) {
                        finalText = existing.toString() + safe;
                    }
                }
                Bundle args = new Bundle();
                args.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, finalText);
                if (node.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args)) {
                    return true;
                }
            } catch (Throwable ignored) {
            }

            // Clipboard paste fallback
            try {
                ClipboardManager cm = (ClipboardManager) service.getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm != null) {
                    cm.setPrimaryClip(ClipData.newPlainText("agy_input", safe));
                    if (clear) {
                        Bundle sel = new Bundle();
                        sel.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_SELECTION_START_INT, 0);
                        sel.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_SELECTION_END_INT, 100000);
                        node.performAction(AccessibilityNodeInfo.ACTION_SET_SELECTION, sel);
                    }
                    if (node.performAction(AccessibilityNodeInfo.ACTION_PASTE)) {
                        return true;
                    }
                }
            } catch (Throwable ignored) {
            }
        }
        return false;
    }

    public static boolean scroll(AccessibilityService service, UiTree.UiNode target,
                                 String direction, float fraction) {
        if (service == null) return false;
        String dir = direction == null ? "down" : direction.trim().toLowerCase(Locale.ROOT);
        float frac = Math.max(0.2f, Math.min(0.85f, fraction <= 0f ? 0.55f : fraction));

        if (target != null && target.node != null && ("down".equals(dir) || "up".equals(dir))) {
            InjectGuard.mark();
            int action = "down".equals(dir)
                    ? AccessibilityNodeInfo.ACTION_SCROLL_FORWARD
                    : AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD;
            if (tryActionUpward(target.node, action, 4)) {
                return true;
            }
        }

        DisplayMetrics dm = service.getResources().getDisplayMetrics();
        Rect area = (target != null && target.bounds.width() > 80 && target.bounds.height() > 80)
                ? target.bounds
                : new Rect(0, (int) (dm.heightPixels * 0.15f), dm.widthPixels, (int) (dm.heightPixels * 0.85f));
        float cx = area.centerX();
        float cy = area.centerY();
        float dy = area.height() * frac * 0.5f;
        float dx = area.width() * frac * 0.5f;

        if ("up".equals(dir)) {
            return dispatchSwipe(service, cx, cy - dy, cx, cy + dy, 320L);
        } else if ("left".equals(dir)) {
            return dispatchSwipe(service, cx - dx, cy, cx + dx, cy, 300L);
        } else if ("right".equals(dir)) {
            return dispatchSwipe(service, cx + dx, cy, cx - dx, cy, 300L);
        } else {
            // "down" = reveal lower content = finger swipes up
            return dispatchSwipe(service, cx, cy + dy, cx, cy - dy, 320L);
        }
    }

    public static boolean globalKey(AccessibilityService service, String key) {
        if (service == null || key == null) return false;
        InjectGuard.mark();
        String k = key.trim().toLowerCase(Locale.ROOT);
        int action;
        switch (k) {
            case "back":
                action = AccessibilityService.GLOBAL_ACTION_BACK;
                break;
            case "home":
                action = AccessibilityService.GLOBAL_ACTION_HOME;
                break;
            case "recents":
            case "overview":
                action = AccessibilityService.GLOBAL_ACTION_RECENTS;
                break;
            case "notifications":
                action = AccessibilityService.GLOBAL_ACTION_NOTIFICATIONS;
                break;
            case "quick_settings":
                action = AccessibilityService.GLOBAL_ACTION_QUICK_SETTINGS;
                break;
            default:
                return false;
        }
        return service.performGlobalAction(action);
    }

    private static boolean tryActionUpward(AccessibilityNodeInfo start, int action, int maxDepth) {
        AccessibilityNodeInfo cur = start;
        boolean needRecycle = false;
        try {
            for (int depth = 0; depth <= maxDepth && cur != null; depth++) {
                try {
                    if (cur.performAction(action)) {
                        return true;
                    }
                } catch (Throwable ignored) {
                }
                AccessibilityNodeInfo parent = null;
                try {
                    parent = cur.getParent();
                } catch (Throwable ignored) {
                }
                if (needRecycle) {
                    try {
                        cur.recycle();
                    } catch (Throwable ignored) {
                    }
                }
                cur = parent;
                needRecycle = true;
            }
        } finally {
            if (needRecycle && cur != null) {
                try {
                    cur.recycle();
                } catch (Throwable ignored) {
                }
            }
        }
        return false;
    }

    private static boolean runGesture(AccessibilityService service, Path path, long durationMs) {
        InjectGuard.mark();
        GestureDescription.StrokeDescription stroke =
                new GestureDescription.StrokeDescription(path, 0L, durationMs);
        GestureDescription gesture = new GestureDescription.Builder()
                .addStroke(stroke)
                .build();

        final CountDownLatch latch = new CountDownLatch(1);
        final AtomicBoolean completed = new AtomicBoolean(false);
        boolean dispatched = service.dispatchGesture(gesture, new AccessibilityService.GestureResultCallback() {
            @Override
            public void onCompleted(GestureDescription gestureDescription) {
                completed.set(true);
                latch.countDown();
            }

            @Override
            public void onCancelled(GestureDescription gestureDescription) {
                completed.set(false);
                latch.countDown();
            }
        }, null);

        if (!dispatched) {
            return false;
        }
        try {
            latch.await(durationMs + 1500L, TimeUnit.MILLISECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        return completed.get();
    }

    private static float clamp(float v, float min, float max) {
        return Math.max(min, Math.min(max, v));
    }

    private static void sleepQuietly(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
