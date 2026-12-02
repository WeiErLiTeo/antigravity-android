package com.agy.shell;

import android.content.Context;
import android.util.Log;

/**
 * Rootless shell access through the bundled Shizuku `rish` bridge.
 * No Shizuku API library is linked; `rish` is executed as a child process.
 */
public final class ShizukuBridge {

    private static final String TAG = "ShizukuBridge";

    private final Context appContext;
    private final RishLocator locator;
    private final RishExecutor executor;

    public ShizukuBridge(Context context) {
        this.appContext = context.getApplicationContext();
        this.locator = new RishLocator(context);
        this.executor = new RishExecutor(context);
    }

    public boolean isAvailable() {
        if (ShizukuClient.isBinderAlive() && ShizukuClient.isPermissionGranted()) {
            return true;
        }
        java.io.File rish = locator.rishBinary();
        return rish.exists() && rish.canExecute();
    }

    /** Runs `cmd` via native Shizuku Binder IPC first, falling back to rish. */
    public String exec(String cmd) {
        if (ShizukuClient.isBinderAlive() && ShizukuClient.isPermissionGranted()) {
            ShizukuClient.ExecResult res = ShizukuClient.exec(cmd, 25000L);
            String out = res.combinedOutput();
            if (!res.ok) {
                if (!out.isEmpty()) return "error: " + out;
                if (!res.error.isEmpty()) return "error: " + res.error;
                return "error: shizuku exited " + res.exitCode;
            }
            return out;
        }
        return executor.exec(cmd);
    }

    /**
     * Best-effort background pass via Shizuku (`rish`) to whitelist only this app's
     * own package from Doze / background appops restriction without touching any
     * global Android system or Developer Options settings.
     */
    public void applyBackgroundSurvivabilityTweaksAsync() {
        Thread t = new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    if (!isAvailable()) {
                        return;
                    }
                    String pkg = appContext.getPackageName();
                    String cmd = "dumpsys deviceidle whitelist +" + pkg + " >/dev/null 2>&1 || true; "
                            + "cmd appops set " + pkg + " RUN_IN_BACKGROUND allow >/dev/null 2>&1 || true; "
                            + "cmd appops set " + pkg + " RUN_ANY_IN_BACKGROUND allow >/dev/null 2>&1 || true";
                    String res = exec(cmd);
                    if (res != null && res.startsWith("error:")) {
                        Log.d(TAG, "Shizuku survivability tweaks skipped (" + res + ")");
                    } else {
                        Log.i(TAG, "Applied Shizuku per-app Doze/background whitelist for " + pkg);
                    }
                } catch (Throwable e) {
                    Log.d(TAG, "Shizuku survivability tweaks error: " + e.getMessage());
                }
            }
        }, "ShizukuTweaksThread");
        t.setDaemon(true);
        t.start();
    }
}

