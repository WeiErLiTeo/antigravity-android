package com.agy.core;

import android.content.Context;
import android.util.Log;

import com.agy.runtime.RuntimeManager;
import com.agy.util.CoreUrl;
import com.agy.util.ErrorText;
import com.agy.util.ProcessUtils;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.Writer;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Supervises the core for its whole life. One pass = install, launch, wait for
 * ready, then block until exit. Intentional stops end the loop; an unexpected
 * exit is auto-restarted with exponential backoff up to MAX_RESTARTS, the
 * budget refilling after SUSTAINED_READY_MS of uptime.
 */
public final class CoreProcessSupervisor {

    private static final String TAG = "CoreProcessSupervisor";

    private final Context appContext;
    private final RuntimeManager runtime;
    private final OpenUrlWatcher openUrlWatcher;

    private volatile Process process;
    private volatile boolean stopping = false;
    private final AtomicBoolean softRestarting = new AtomicBoolean(false);
    private volatile Runnable onSoftRestartReady = null;
    private Thread worker;

    public CoreProcessSupervisor(Context context, RuntimeManager runtime,
                                 OpenUrlWatcher openUrlWatcher) {
        this.appContext = context.getApplicationContext();
        this.runtime = runtime;
        this.openUrlWatcher = openUrlWatcher;
    }

    public void start() {
        stopping = false;
        worker = new Thread(this::runCore, "CoreServerThread");
        worker.start();
    }

    public void stop() {
        stopping = true;
        softRestarting.set(false);
        onSoftRestartReady = null;
        WakeLockHolder.setCoreProcess(null);
        destroy(process);
        if (worker != null) {
            worker.interrupt();
        }
    }

    /**
     * Intentionally respawns the core process in place with the same port and
     * csrf_token, without touching {@link CoreRuntimeState#lastError},
     * {@link CoreRuntimeState#restarting}, {@link CoreRuntimeState#serverUrl},
     * or {@link CoreRuntimeState#readyGeneration} (so MainActivity never flashes
     * the splash or reloads WebView).
     */
    public boolean requestSoftRestart(Runnable onReady) {
        Process proc = this.process;
        if (proc == null || this.stopping) {
            return false;
        }
        if (!softRestarting.compareAndSet(false, true)) {
            if (onReady != null) {
                this.onSoftRestartReady = onReady;
            }
            return true;
        }
        this.onSoftRestartReady = onReady;
        destroy(proc);
        return true;
    }

    private void runCore() {
        int attempt = 0;
        boolean softRespawn = false;
        while (!stopping) {
            final boolean isSoftPass = softRespawn;
            softRespawn = false;
            Writer log = CoreLogWriter.open(appContext.getFilesDir(), isSoftPass);
            try {
                if (!isSoftPass) {
                    CoreRuntimeState.lastError = null;
                    CoreRuntimeState.restarting = false;
                }
                Process proc;
                boolean ready;
                WakeLockHolder.beginTask("core_startup");
                try {
                    proc = isSoftPass
                            ? CoreLauncher.launchFast(runtime, appContext.getFilesDir())
                            : CoreLauncher.launch(runtime, appContext.getFilesDir());
                    process = proc;
                    WakeLockHolder.setCoreProcess(proc);

                    final Writer streamWriter = log;
                    final Process logProc = proc;
                    Thread streamer = new Thread(() -> streamLog(logProc, streamWriter), "CoreStreamThread");
                    streamer.setDaemon(true);
                    streamer.start();

                    ready = waitForReady(proc, log, isSoftPass);
                } finally {
                    WakeLockHolder.endTask("core_startup");
                }

                if (!ready) {
                    softRestarting.set(false);
                    this.onSoftRestartReady = null;
                    if (stopping) {
                        break;
                    }
                    // Ready timeout / launch death is fatal: no blind auto-restart.
                    if (CoreRuntimeState.lastError == null) {
                        CoreRuntimeState.lastError =
                                "core did not become ready within " + CoreReadyProbe.READY_TIMEOUT_MS + "ms";
                        CoreLogWriter.writeLine(log, CoreRuntimeState.lastError);
                    }
                    WakeLockHolder.setCoreProcess(null);
                    destroy(proc);
                    break;
                }

                if (isSoftPass) {
                    Runnable cb = this.onSoftRestartReady;
                    if (cb != null) {
                        this.onSoftRestartReady = null;
                        try {
                            cb.run();
                        } catch (Throwable ignored) {
                        }
                    }
                }

                long readyAt = System.currentTimeMillis();
                try {
                    proc.waitFor();
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                }
                WakeLockHolder.setCoreProcess(null);
                if (stopping) {
                    softRestarting.set(false);
                    this.onSoftRestartReady = null;
                    break;
                }

                if (softRestarting.compareAndSet(true, false)) {
                    Log.i(TAG, "intentional soft restart: respawning core immediately with same csrf_token");
                    CoreLogWriter.writeLine(log, "intentional soft restart: respawning core");
                    CoreLogWriter.closeQuietly(log);
                    log = null;
                    softRespawn = true;
                    continue;
                }

                int code = ProcessUtils.exitCode(proc);
                if (System.currentTimeMillis() - readyAt >= CoreRestartPolicy.SUSTAINED_READY_MS) {
                    attempt = 0;
                }
                CoreRuntimeState.serverUrl = null;
                attempt++;
                String tail = getLastLinesFromLog(appContext.getFilesDir(), 15);
                if (attempt > CoreRestartPolicy.MAX_RESTARTS) {
                    CoreRuntimeState.restarting = false;
                    CoreRuntimeState.lastError = "core crashed " + CoreRestartPolicy.MAX_RESTARTS
                            + " times; giving up (last exit code " + code + ")"
                            + (tail.isEmpty() ? "" : "\n--- core.log tail ---\n" + tail);
                    CoreLogWriter.writeLine(log, CoreRuntimeState.lastError);
                    break;
                }
                long delay = CoreRestartPolicy.delayFor(attempt);
                CoreRuntimeState.restarting = true;
                CoreRuntimeState.lastError = "core exited unexpectedly (code " + code
                        + "); restarting in " + (delay / 1000) + "s (attempt "
                        + attempt + "/" + CoreRestartPolicy.MAX_RESTARTS + ")"
                        + (tail.isEmpty() ? "" : "\n--- core.log tail ---\n" + tail);
                Log.w(TAG, CoreRuntimeState.lastError);
                CoreLogWriter.writeLine(log, CoreRuntimeState.lastError);
                CoreLogWriter.closeQuietly(log);
                log = null;
                sleepInterruptible(delay);
            } catch (Exception e) {
                softRestarting.set(false);
                this.onSoftRestartReady = null;
                if (stopping) {
                    break;
                }
                Log.e(TAG, "core start failed", e);
                CoreRuntimeState.lastError = ErrorText.describe(e);
                CoreLogWriter.writeLine(log, "core start failed: " + CoreRuntimeState.lastError);
                // install/launch failure: fail-closed, user retries from the splash.
                break;
            } finally {
                CoreLogWriter.closeQuietly(log);
            }
        }
    }

    private boolean waitForReady(Process proc, Writer log, boolean isSoftRespawn) {
        long start = System.currentTimeMillis();
        String csrf = runtime.getCsrfToken();
        int port = CoreRuntimeState.httpsPort;
        while (System.currentTimeMillis() - start < CoreReadyProbe.READY_TIMEOUT_MS) {
            if (stopping) {
                return false;
            }
            if (!ProcessUtils.isAlive(proc)) {
                int code = ProcessUtils.exitCode(proc);
                ProcessUtils.sleep(200);
                String lastLogs = getLastLinesFromLog(appContext.getFilesDir(), 10);
                CoreRuntimeState.lastError = "core process exited before it became ready (exit code " + code + ")"
                        + (lastLogs.isEmpty() ? "" : "\n--- core.log tail ---\n" + lastLogs);
                CoreLogWriter.writeLine(log, CoreRuntimeState.lastError);
                return false;
            }
            if (CoreReadyProbe.probeOnce(port)) {
                CoreRuntimeState.lastError = null;
                CoreRuntimeState.restarting = false;
                if (!isSoftRespawn || CoreRuntimeState.readyGeneration == 0) {
                    CoreRuntimeState.readyGeneration++;
                }
                CoreRuntimeState.serverUrl = CoreUrl.startUrl(port, csrf);
                String safeUrl = CoreUrl.startUrl(port);
                String readyMsg = isSoftRespawn
                        ? "core soft-restarted ready: " + safeUrl
                        : "core ready: " + safeUrl;
                Log.i(TAG, readyMsg);
                CoreLogWriter.writeLine(log, readyMsg);
                return true;
            }
        }
        return false;
    }

    private void streamLog(Process proc, Writer log) {
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(proc.getInputStream()))) {
            String line;
            while ((line = reader.readLine()) != null) {
                Log.d(TAG, line);
                CoreLogWriter.writeLine(log, line);
                openUrlWatcher.handleStreamLine(line);
            }
        } catch (Exception e) {
            Log.w(TAG, "log stream ended", e);
        }
    }

    private void sleepInterruptible(long ms) {
        long end = System.currentTimeMillis() + ms;
        while (!stopping) {
            long left = end - System.currentTimeMillis();
            if (left <= 0) {
                return;
            }
            ProcessUtils.sleep(Math.min(left, 250));
        }
    }

    private static void destroy(Process proc) {
        if (proc != null) {
            proc.destroy();
        }
    }

    private static String getLastLinesFromLog(java.io.File filesDir, int maxLines) {
        java.io.File logFile = new java.io.File(filesDir, "logs/core.log");
        if (!logFile.isFile()) {
            return "";
        }
        java.util.List<String> lines = new java.util.ArrayList<>();
        try (BufferedReader br = new BufferedReader(new java.io.FileReader(logFile))) {
            String l;
            while ((l = br.readLine()) != null) {
                lines.add(l);
                if (lines.size() > maxLines) {
                    lines.remove(0);
                }
            }
        } catch (Exception ignored) {
        }
        return String.join("\n", lines);
    }
}
