package com.agy.phone;

import android.os.SystemClock;

/**
 * Guards overlay confirmation and stop controls against self-triggered
 * accessibility gestures/clicks by ignoring touches within a short window
 * immediately after an automated input injection.
 */
public final class InjectGuard {

    private static final long WINDOW_MS = 450L;
    private static volatile long lastInjectedUptimeMs = 0L;

    private InjectGuard() {
    }

    public static void mark() {
        lastInjectedUptimeMs = SystemClock.uptimeMillis();
    }

    public static boolean isRecentlyInjected() {
        long dt = SystemClock.uptimeMillis() - lastInjectedUptimeMs;
        return dt >= 0L && dt <= WINDOW_MS;
    }
}
