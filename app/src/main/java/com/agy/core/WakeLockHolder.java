package com.agy.core;

import android.content.Context;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.PowerManager;
import android.os.SystemClock;
import android.util.Log;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileReader;
import java.lang.reflect.Field;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Demand-driven PARTIAL_WAKE_LOCK controller for 'agy::core'.
 *
 * Instead of holding a partial wake lock 24/7 while the phone sits idle, this
 * acquires 'agy::core' when:
 *   - core startup / restart is active,
 *   - the WebView reports an active streaming / agent turn,
 *   - an in-process MCP tool call is executing, or
 *   - the Go language_server has active child processes (terminal/ffmpeg/python)
 *     or sustained CPU activity (e.g. background Swarm workers).
 *
 * After IDLE_GRACE_MS (45s) with zero active signals, the wake lock is
 * automatically released and the watchdog stops completely (zero polling while idle).
 */
public final class WakeLockHolder {

    private static final String TAG = "WakeLockHolder";
    private static final long IDLE_GRACE_MS = 45_000L;
    private static final long CHECK_INTERVAL_MS = 15_000L;
    private static final long ACTIVE_CPU_DELTA_JIFFIES = 120L; // ~8% of 1 core over 15s (filters Go GC/keepalive)
    private static final long CHILD_ACTIVE_CPU_DELTA_JIFFIES = 45L; // ~3% of 1 core over 15s (filters idle MCP servers)
    private static final long NEW_CHILD_MIN_CPU_JIFFIES = 15L;

    private static final Object LOCK = new Object();
    private static volatile Context appContext;
    private static PowerManager.WakeLock wakeLock;
    private static Handler watchdogHandler;
    private static boolean watchdogScheduled = false;

    private static volatile boolean webAgentBusy = false;
    private static final AtomicInteger activeTaskRefs = new AtomicInteger(0);
    private static final AtomicInteger activeMcpCalls = new AtomicInteger(0);
    private static volatile long lastActivityElapsedMs = 0L;

    private static volatile int corePid = -1;
    private static long lastCoreCpuJiffies = -1L;
    private static final Map<Integer, Long> lastChildCpuJiffies = new HashMap<>();

    private static final Runnable WATCHDOG_TICK = new Runnable() {
        @Override
        public void run() {
            synchronized (LOCK) {
                watchdogScheduled = false;
                if (wakeLock == null || !wakeLock.isHeld()) {
                    return;
                }
                long now = SystemClock.elapsedRealtime();
                if (activeTaskRefs.get() > 0 || webAgentBusy || activeMcpCalls.get() > 0) {
                    lastActivityElapsedMs = now;
                    // Keep baselines fresh while explicitly active so idle transition starts clean.
                    int pid = corePid;
                    if (pid > 0) {
                        long cur = readProcCpuJiffies(pid);
                        if (cur >= 0) lastCoreCpuJiffies = cur;
                    }
                    scheduleWatchdogLocked();
                    return;
                }
                if (isCoreActivelyWorking()) {
                    lastActivityElapsedMs = now;
                    scheduleWatchdogLocked();
                    return;
                }
                long idleMs = now - lastActivityElapsedMs;
                if (idleMs >= IDLE_GRACE_MS) {
                    releaseLocked("idle_timeout_" + (idleMs / 1000) + "s");
                } else {
                    long delay = Math.max(2_000L, Math.min(CHECK_INTERVAL_MS, IDLE_GRACE_MS - idleMs + 500L));
                    scheduleWatchdogLocked(delay);
                }
            }
        }
    };

    private WakeLockHolder() {
    }

    public static void init(Context context) {
        if (context == null) return;
        synchronized (LOCK) {
            appContext = context.getApplicationContext();
            ensureWatchdogLocked();
            ensureWakeLockLocked();
        }
    }

    public static void beginTask(String reason) {
        activeTaskRefs.incrementAndGet();
        touchActivity(reason);
    }

    public static void endTask(String reason) {
        int left = activeTaskRefs.decrementAndGet();
        if (left < 0) {
            activeTaskRefs.set(0);
        }
        synchronized (LOCK) {
            lastActivityElapsedMs = SystemClock.elapsedRealtime();
            if (wakeLock != null && wakeLock.isHeld()) {
                scheduleWatchdogLocked();
            }
        }
    }

    public static void setCoreProcess(Process proc) {
        int pid = extractPid(proc);
        synchronized (LOCK) {
            corePid = pid;
            lastCoreCpuJiffies = pid > 0 ? readProcCpuJiffies(pid) : -1L;
            lastChildCpuJiffies.clear();
            if (pid <= 0 && wakeLock != null && wakeLock.isHeld()) {
                lastActivityElapsedMs = SystemClock.elapsedRealtime();
                scheduleWatchdogLocked();
            }
        }
    }

    public static void setWebAgentBusy(boolean busy) {
        webAgentBusy = busy;
        if (busy) {
            touchActivity("web_agent_busy");
        } else {
            synchronized (LOCK) {
                lastActivityElapsedMs = SystemClock.elapsedRealtime();
                if (wakeLock != null && wakeLock.isHeld()) {
                    scheduleWatchdogLocked();
                }
            }
        }
    }

    public static void beginMcpCall() {
        activeMcpCalls.incrementAndGet();
        touchActivity("mcp_call");
    }

    public static void endMcpCall() {
        int left = activeMcpCalls.decrementAndGet();
        if (left < 0) {
            activeMcpCalls.set(0);
        }
        synchronized (LOCK) {
            lastActivityElapsedMs = SystemClock.elapsedRealtime();
            if (wakeLock != null && wakeLock.isHeld()) {
                scheduleWatchdogLocked();
            }
        }
    }

    /** Extends/acquires 'agy::core' wake lock and resets the 45s idle countdown. */
    public static void touchActivity(String reason) {
        synchronized (LOCK) {
            lastActivityElapsedMs = SystemClock.elapsedRealtime();
            if (appContext == null) {
                return;
            }
            ensureWatchdogLocked();
            ensureWakeLockLocked();
            if (wakeLock != null && !wakeLock.isHeld()) {
                try {
                    // Safety cap of 30 minutes per acquire cycle in case of unexpected stalls;
                    // active tasks refresh via watchdog/events.
                    wakeLock.acquire(30L * 60L * 1000L);
                    lastCoreCpuJiffies = corePid > 0 ? readProcCpuJiffies(corePid) : -1L;
                    Log.i(TAG, "acquired agy::core (" + reason + ")");
                } catch (Throwable t) {
                    Log.w(TAG, "wakelock acquire failed", t);
                }
            }
            scheduleWatchdogLocked();
        }
    }

    public static void shutdown() {
        synchronized (LOCK) {
            webAgentBusy = false;
            activeTaskRefs.set(0);
            activeMcpCalls.set(0);
            corePid = -1;
            lastCoreCpuJiffies = -1L;
            lastChildCpuJiffies.clear();
            if (watchdogHandler != null) {
                watchdogHandler.removeCallbacks(WATCHDOG_TICK);
                watchdogScheduled = false;
            }
            releaseLocked("service_destroy");
        }
    }

    private static void ensureWatchdogLocked() {
        if (watchdogHandler == null) {
            HandlerThread ht = new HandlerThread("AgyWakeLockWatchdog");
            ht.setDaemon(true);
            ht.start();
            watchdogHandler = new Handler(ht.getLooper());
        }
    }

    private static void ensureWakeLockLocked() {
        if (wakeLock == null && appContext != null) {
            try {
                PowerManager pm = (PowerManager) appContext.getSystemService(Context.POWER_SERVICE);
                if (pm != null) {
                    wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "agy::core");
                    wakeLock.setReferenceCounted(false);
                }
            } catch (Throwable t) {
                Log.w(TAG, "newWakeLock failed", t);
            }
        }
    }

    private static void scheduleWatchdogLocked() {
        scheduleWatchdogLocked(CHECK_INTERVAL_MS);
    }

    private static void scheduleWatchdogLocked(long delayMs) {
        if (watchdogHandler == null || watchdogScheduled) {
            return;
        }
        watchdogScheduled = true;
        watchdogHandler.postDelayed(WATCHDOG_TICK, delayMs);
    }

    private static void releaseLocked(String reason) {
        if (wakeLock != null && wakeLock.isHeld()) {
            try {
                wakeLock.release();
                Log.i(TAG, "released agy::core (" + reason + ")");
            } catch (Throwable t) {
                Log.w(TAG, "wakelock release failed", t);
            }
        }
    }

    private static boolean isCoreActivelyWorking() {
        int pid = corePid;
        if (pid <= 0) {
            return false;
        }
        // Always advance core CPU baseline on every tick so multi-tick windows never accumulate.
        boolean coreBusy = false;
        long curJiffies = readProcCpuJiffies(pid);
        if (curJiffies >= 0) {
            long prev = lastCoreCpuJiffies;
            lastCoreCpuJiffies = curJiffies;
            coreBusy = prev >= 0 && (curJiffies - prev) >= ACTIVE_CPU_DELTA_JIFFIES;
        }
        // Check if language_server has child processes actively burning CPU (shell/ffmpeg/python),
        // ignoring idle long-lived MCP servers sleeping on stdio.
        boolean childBusy = hasActiveChildProcesses(pid);
        return coreBusy || childBusy;
    }

    private static boolean hasActiveChildProcesses(int pid) {
        File taskDir = new File("/proc/" + pid + "/task");
        File[] tasks = taskDir.listFiles();
        if (tasks == null) {
            lastChildCpuJiffies.clear();
            return false;
        }
        Set<Integer> liveChildren = new HashSet<>();
        boolean anyActive = false;
        for (File t : tasks) {
            File children = new File(t, "children");
            if (!children.isFile()) continue;
            try (BufferedReader br = new BufferedReader(new FileReader(children))) {
                String line = br.readLine();
                if (line == null) continue;
                String trimmed = line.trim();
                if (trimmed.isEmpty()) continue;
                String[] parts = trimmed.split("\\s+");
                for (String part : parts) {
                    if (part.isEmpty()) continue;
                    int childPid;
                    try {
                        childPid = Integer.parseInt(part);
                    } catch (NumberFormatException ignored) {
                        continue;
                    }
                    if (childPid <= 0) continue;
                    liveChildren.add(childPid);
                    long[] stat = readProcStateAndJiffies(childPid);
                    if (stat == null) continue;
                    boolean running = stat[0] == 1L;
                    long cur = stat[1];
                    Long prev = lastChildCpuJiffies.put(childPid, cur);
                    if (prev == null) {
                        if (running || cur >= NEW_CHILD_MIN_CPU_JIFFIES) {
                            anyActive = true;
                        }
                    } else if ((cur - prev) >= CHILD_ACTIVE_CPU_DELTA_JIFFIES) {
                        anyActive = true;
                    }
                }
            } catch (Throwable ignored) {
            }
        }
        lastChildCpuJiffies.keySet().retainAll(liveChildren);
        return anyActive;
    }

    private static long readProcCpuJiffies(int pid) {
        long[] stat = readProcStateAndJiffies(pid);
        return stat != null ? stat[1] : -1L;
    }

    /** Returns [isRunning(0|1), utime+stime jiffies], or null if unreadable. */
    private static long[] readProcStateAndJiffies(int pid) {
        File stat = new File("/proc/" + pid + "/stat");
        if (!stat.isFile()) {
            return null;
        }
        try (BufferedReader br = new BufferedReader(new FileReader(stat))) {
            String line = br.readLine();
            if (line == null) return null;
            int rparen = line.lastIndexOf(')');
            if (rparen < 0 || rparen + 2 >= line.length()) return null;
            String[] fields = line.substring(rparen + 2).trim().split("\\s+");
            // After ") ", field[0] = state (3), field[11] = utime (14), field[12] = stime (15)
            if (fields.length > 12) {
                long isRunning = "R".equals(fields[0]) ? 1L : 0L;
                long jiffies = Long.parseLong(fields[11]) + Long.parseLong(fields[12]);
                return new long[] { isRunning, jiffies };
            }
        } catch (Throwable ignored) {
        }
        return null;
    }

    private static int extractPid(Process proc) {
        if (proc == null) return -1;
        try {
            Field f = proc.getClass().getDeclaredField("pid");
            f.setAccessible(true);
            return f.getInt(proc);
        } catch (Throwable ignored) {
        }
        return -1;
    }
}
