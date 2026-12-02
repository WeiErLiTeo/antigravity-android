package com.agy.core;

import android.app.Service;
import android.content.Intent;
import android.os.IBinder;
import android.util.Log;

import com.agy.runtime.RuntimeManager;
import com.agy.shell.ShizukuBridge;
import com.agy.usb.UsbOtgBridgeServer;

/**
 * Foreground host for the patched core (language_server). Holds a wake lock,
 * streams the process log to files/logs/core.log, and publishes serverUrl once
 * ready.
 */
public final class CoreServerService extends Service {

    private static final String TAG = "CoreServer";
    private static volatile CoreProcessSupervisor activeSupervisor;

    public static boolean requestSoftRestartCore(Runnable onReady) {
        CoreProcessSupervisor sup = activeSupervisor;
        return sup != null && sup.requestSoftRestart(onReady);
    }

    private RuntimeManager runtime;
    private OpenUrlWatcher openUrlWatcher;
    private CoreProcessSupervisor supervisor;
    private UsbOtgBridgeServer usbOtgBridge;

    @Override
    public void onCreate() {
        super.onCreate();
        runtime = new RuntimeManager(this);
        // Stable user-state locations, logged so an update can be verified:
        // HOME=<filesDir>, state=$HOME/.gemini/antigravity-app, config under
        // $HOME/.gemini/config. These never point at a temp dir.
        Log.i(TAG, "state paths: HOME=" + getFilesDir().getAbsolutePath()
                + " appData=" + runtime.getAppDataDir().getAbsolutePath()
                + " projects=" + runtime.getProjectsDir().getAbsolutePath()
                + " runtime=" + runtime.getRuntimeDir().getAbsolutePath());
        CoreRuntimeState.httpsPort = runtime.getHttpsPort();
        CoreRuntimeState.csrfToken = runtime.getCsrfToken();
        CoreRuntimeState.restarting = false;
        CoreRuntimeState.lastError = null;
        CoreRuntimeState.serverUrl = null;

        ForegroundNotification.start(this);
        WakeLockHolder.init(this);

        openUrlWatcher = new OpenUrlWatcher(this);
        openUrlWatcher.start();

        com.agy.phone.PhoneMcpServer.ensureStarted(this);

        usbOtgBridge = new UsbOtgBridgeServer(this);
        usbOtgBridge.start();

        supervisor = new CoreProcessSupervisor(this, runtime, openUrlWatcher);
        activeSupervisor = supervisor;
        supervisor.start();

        new ShizukuBridge(this).applyBackgroundSurvivabilityTweaksAsync();
    }

    @Override
    public void onDestroy() {
        // Intentional stop: the watchdog must not treat the exit as a crash.
        if (activeSupervisor == supervisor) {
            activeSupervisor = null;
        }
        if (supervisor != null) {
            supervisor.stop();
        }
        if (usbOtgBridge != null) {
            usbOtgBridge.stop();
        }
        if (openUrlWatcher != null) {
            openUrlWatcher.stop();
        }
        com.agy.phone.PhoneMcpServer.stopServer();
        WakeLockHolder.shutdown();
        CoreRuntimeState.serverUrl = null;
        CoreRuntimeState.lastError = null;
        CoreRuntimeState.restarting = false;
        super.onDestroy();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        ForegroundNotification.start(this);
        return START_STICKY;
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
