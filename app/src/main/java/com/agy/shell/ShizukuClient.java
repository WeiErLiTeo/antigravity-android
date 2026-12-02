package com.agy.shell;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Binder;
import android.os.Bundle;
import android.os.IBinder;
import android.os.Parcel;
import android.os.ParcelFileDescriptor;
import android.os.RemoteException;
import android.util.Log;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.FileInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Pure-Java Shizuku v13 Binder IPC client (no external Shizuku AAR needed).
 * Receives IShizukuService binder via ShizukuBinderProvider, performs the
 * attachApplication handshake, manages permission checks/requests, and runs
 * shell commands directly via IShizukuService.newProcess without app_process
 * broadcast timeouts.
 */
public final class ShizukuClient {

    public static final String MANAGER_PACKAGE = "moe.shizuku.privileged.api";
    private static final String TAG = "ShizukuClient";
    private static final String SERVICE_DESCRIPTOR = "moe.shizuku.server.IShizukuService";
    private static final String APP_DESCRIPTOR = "moe.shizuku.server.IShizukuApplication";
    private static final String PROCESS_DESCRIPTOR = "moe.shizuku.server.IRemoteProcess";

    // IShizukuService AIDL explicit IDs + FIRST_CALL_TRANSACTION (1)
    private static final int TX_GET_VERSION = IBinder.FIRST_CALL_TRANSACTION + 2;              // 3
    private static final int TX_GET_UID = IBinder.FIRST_CALL_TRANSACTION + 3;                  // 4
    private static final int TX_NEW_PROCESS = IBinder.FIRST_CALL_TRANSACTION + 7;              // 8
    private static final int TX_ATTACH_APP_V11 = IBinder.FIRST_CALL_TRANSACTION + 13;          // 14
    private static final int TX_REQUEST_PERMISSION = IBinder.FIRST_CALL_TRANSACTION + 14;      // 15
    private static final int TX_CHECK_SELF_PERMISSION = IBinder.FIRST_CALL_TRANSACTION + 15;   // 16
    private static final int TX_ATTACH_APP_V13 = IBinder.FIRST_CALL_TRANSACTION + 17;          // 18

    // IShizukuApplication AIDL explicit IDs + FIRST_CALL_TRANSACTION (1)
    private static final int APP_TX_BIND_APPLICATION = IBinder.FIRST_CALL_TRANSACTION + 1;     // 2
    private static final int APP_TX_DISPATCH_PERM_RESULT = IBinder.FIRST_CALL_TRANSACTION + 2; // 3

    // IRemoteProcess sequential AIDL transaction codes
    private static final int PROC_TX_GET_OUTPUT_STREAM = IBinder.FIRST_CALL_TRANSACTION;       // 1 (stdin)
    private static final int PROC_TX_GET_INPUT_STREAM = IBinder.FIRST_CALL_TRANSACTION + 1;    // 2 (stdout)
    private static final int PROC_TX_GET_ERROR_STREAM = IBinder.FIRST_CALL_TRANSACTION + 2;    // 3 (stderr)
    private static final int PROC_TX_WAIT_FOR = IBinder.FIRST_CALL_TRANSACTION + 3;            // 4
    private static final int PROC_TX_DESTROY = IBinder.FIRST_CALL_TRANSACTION + 5;             // 6

    private static final String ARG_ATTACH_PACKAGE = "shizuku:attach-package-name";
    private static final String ARG_ATTACH_API_VER = "shizuku:attach-api-version";
    private static final String REPLY_VERSION = "shizuku:attach-reply-version";
    private static final String REPLY_UID = "shizuku:attach-reply-uid";
    private static final String REPLY_PERM_GRANTED = "shizuku:attach-reply-permission-granted";
    private static final String REPLY_REQ_ALLOWED = "shizuku:request-permission-reply-allowed";

    public interface Listener {
        void onShizukuStateChanged();
    }

    public static final class ExecResult {
        public final boolean ok;
        public final int exitCode;
        public final String stdout;
        public final String stderr;
        public final String error;

        public ExecResult(boolean ok, int exitCode, String stdout, String stderr, String error) {
            this.ok = ok;
            this.exitCode = exitCode;
            this.stdout = stdout != null ? stdout : "";
            this.stderr = stderr != null ? stderr : "";
            this.error = error != null ? error : "";
        }

        public String combinedOutput() {
            if (stderr.isEmpty()) return stdout.trim();
            if (stdout.isEmpty()) return stderr.trim();
            return (stdout + "\n" + stderr).trim();
        }
    }

    private static final Object LOCK = new Object();
    private static volatile IBinder serviceBinder;
    private static volatile boolean permissionGranted = false;
    private static volatile int serverUid = -1;
    private static volatile int serverVersion = -1;
    private static volatile String lastError = "";
    private static volatile Context savedContext;
    private static final CopyOnWriteArrayList<Listener> listeners = new CopyOnWriteArrayList<>();

    private static final Binder APP_CALLBACK_BINDER = new Binder() {
        @Override
        protected boolean onTransact(int code, Parcel data, Parcel reply, int flags) throws RemoteException {
            if (code == INTERFACE_TRANSACTION) {
                reply.writeString(APP_DESCRIPTOR);
                return true;
            }
            if (code == APP_TX_BIND_APPLICATION) {
                data.enforceInterface(APP_DESCRIPTOR);
                Bundle b = data.readInt() != 0 ? Bundle.CREATOR.createFromParcel(data) : null;
                if (b != null) {
                    serverVersion = b.getInt(REPLY_VERSION, serverVersion);
                    serverUid = b.getInt(REPLY_UID, serverUid);
                    permissionGranted = b.getBoolean(REPLY_PERM_GRANTED, permissionGranted);
                    lastError = "";
                    Log.i(TAG, "bindApplication callback: ver=" + serverVersion
                            + " uid=" + serverUid + " granted=" + permissionGranted);
                }
                notifyListeners();
                return true;
            }
            if (code == APP_TX_DISPATCH_PERM_RESULT) {
                data.enforceInterface(APP_DESCRIPTOR);
                int reqCode = data.readInt();
                Bundle b = data.readInt() != 0 ? Bundle.CREATOR.createFromParcel(data) : null;
                boolean allowed = b != null && b.getBoolean(REPLY_REQ_ALLOWED, false);
                permissionGranted = allowed;
                lastError = allowed ? "" : "permission_denied";
                Log.i(TAG, "permission result req=" + reqCode + " allowed=" + allowed);
                notifyListeners();
                return true;
            }
            return super.onTransact(code, data, reply, flags);
        }
    };

    private static final IBinder.DeathRecipient DEATH_RECIPIENT = new IBinder.DeathRecipient() {
        @Override
        public void binderDied() {
            synchronized (LOCK) {
                serviceBinder = null;
                permissionGranted = false;
                serverUid = -1;
                serverVersion = -1;
                lastError = "binder_died";
            }
            Log.w(TAG, "Shizuku binder died");
            notifyListeners();
        }
    };

    private ShizukuClient() {
    }

    public static void addListener(Listener l) {
        if (l != null) listeners.addIfAbsent(l);
    }

    public static void removeListener(Listener l) {
        if (l != null) listeners.remove(l);
    }

    private static void notifyListeners() {
        for (Listener l : listeners) {
            try {
                l.onShizukuStateChanged();
            } catch (Throwable ignored) {
            }
        }
    }

    public static IBinder getBinder() {
        IBinder b = serviceBinder;
        return (b != null && b.pingBinder()) ? b : null;
    }

    public static boolean isBinderAlive() {
        IBinder b = serviceBinder;
        return b != null && b.pingBinder();
    }

    public static boolean isManagerInstalled(Context context) {
        if (context == null) return false;
        try {
            context.getPackageManager().getPackageInfo(MANAGER_PACKAGE, 0);
            return true;
        } catch (Throwable ignored) {
            return false;
        }
    }

    public static void onBinderReceived(IBinder newBinder, Context context) {
        if (context != null) {
            savedContext = context.getApplicationContext();
        }
        String pkg = savedContext != null ? savedContext.getPackageName() : "com.agy";
        synchronized (LOCK) {
            if (serviceBinder == newBinder && newBinder != null && newBinder.pingBinder()) {
                return;
            }
            if (serviceBinder != null) {
                try {
                    serviceBinder.unlinkToDeath(DEATH_RECIPIENT, 0);
                } catch (Throwable ignored) {
                }
            }
            serviceBinder = newBinder;
            permissionGranted = false;
            serverUid = -1;
            serverVersion = -1;
            lastError = "";
            if (newBinder == null) {
                notifyListeners();
                return;
            }
            try {
                newBinder.linkToDeath(DEATH_RECIPIENT, 0);
            } catch (Throwable t) {
                Log.w(TAG, "linkToDeath failed: " + t.getMessage());
            }
        }
        try {
            attachApplication(newBinder, pkg);
        } catch (Throwable t) {
            lastError = "attach_failed:" + t.getMessage();
            Log.w(TAG, "attachApplication failed", t);
        }
        queryServerInfoBestEffort(newBinder);
        notifyListeners();
    }

    private static void attachApplication(IBinder binder, String packageName) throws RemoteException {
        Bundle args = new Bundle();
        args.putInt(ARG_ATTACH_API_VER, 13);
        args.putString(ARG_ATTACH_PACKAGE, packageName);
        Parcel data = Parcel.obtain();
        Parcel reply = Parcel.obtain();
        try {
            data.writeInterfaceToken(SERVICE_DESCRIPTOR);
            data.writeStrongBinder(APP_CALLBACK_BINDER);
            data.writeInt(1);
            args.writeToParcel(data, 0);
            boolean ok = binder.transact(TX_ATTACH_APP_V13, data, reply, 0);
            reply.readException();
            if (ok) {
                Log.i(TAG, "attachApplication v13 ok for " + packageName);
                return;
            }
        } catch (Throwable v13Err) {
            Log.d(TAG, "attachApplication v13 fallback to v11: " + v13Err.getMessage());
        } finally {
            reply.recycle();
            data.recycle();
        }

        // Fallback to v11 signature
        Parcel data11 = Parcel.obtain();
        Parcel reply11 = Parcel.obtain();
        try {
            data11.writeInterfaceToken(SERVICE_DESCRIPTOR);
            data11.writeStrongBinder(APP_CALLBACK_BINDER);
            data11.writeString(packageName);
            binder.transact(TX_ATTACH_APP_V11, data11, reply11, 0);
            reply11.readException();
            Log.i(TAG, "attachApplication v11 ok for " + packageName);
        } finally {
            reply11.recycle();
            data11.recycle();
        }
    }

    private static void queryServerInfoBestEffort(IBinder binder) {
        if (binder == null || !binder.pingBinder()) return;
        try {
            if (serverVersion <= 0) {
                serverVersion = transactInt(binder, TX_GET_VERSION, -1);
            }
            if (serverUid < 0) {
                serverUid = transactInt(binder, TX_GET_UID, -1);
            }
            if (!permissionGranted) {
                permissionGranted = checkSelfPermissionInternal(binder);
            }
        } catch (Throwable ignored) {
        }
    }

    public static boolean isPermissionGranted() {
        IBinder b = getBinder();
        if (b == null) return false;
        if (permissionGranted) return true;
        boolean granted = checkSelfPermissionInternal(b);
        if (granted) {
            permissionGranted = true;
            lastError = "";
        }
        return granted;
    }

    private static boolean checkSelfPermissionInternal(IBinder binder) {
        Parcel data = Parcel.obtain();
        Parcel reply = Parcel.obtain();
        try {
            data.writeInterfaceToken(SERVICE_DESCRIPTOR);
            if (!binder.transact(TX_CHECK_SELF_PERMISSION, data, reply, 0)) {
                return false;
            }
            reply.readException();
            return reply.readInt() != 0;
        } catch (Throwable t) {
            return false;
        } finally {
            reply.recycle();
            data.recycle();
        }
    }

    private static int transactInt(IBinder binder, int code, int fallback) {
        Parcel data = Parcel.obtain();
        Parcel reply = Parcel.obtain();
        try {
            data.writeInterfaceToken(SERVICE_DESCRIPTOR);
            if (!binder.transact(code, data, reply, 0)) return fallback;
            reply.readException();
            return reply.readInt();
        } catch (Throwable t) {
            return fallback;
        } finally {
            reply.recycle();
            data.recycle();
        }
    }

    /**
     * Triggers Shizuku Manager's native authorization popup if binder is alive.
     * Returns true if request was dispatched to Shizuku server.
     */
    public static boolean requestPermission(int requestCode) {
        IBinder b = getBinder();
        if (b == null) {
            lastError = "shizuku_not_connected";
            return false;
        }
        if (isPermissionGranted()) {
            return true;
        }
        Parcel data = Parcel.obtain();
        Parcel reply = Parcel.obtain();
        try {
            data.writeInterfaceToken(SERVICE_DESCRIPTOR);
            data.writeInt(requestCode);
            boolean ok = b.transact(TX_REQUEST_PERMISSION, data, reply, 0);
            reply.readException();
            return ok;
        } catch (Throwable t) {
            lastError = "request_permission_failed:" + t.getMessage();
            Log.w(TAG, "requestPermission failed", t);
            return false;
        } finally {
            reply.recycle();
            data.recycle();
        }
    }

    public static boolean openShizukuApp(Context context) {
        if (context == null) return false;
        try {
            Intent launch = context.getPackageManager().getLaunchIntentForPackage(MANAGER_PACKAGE);
            if (launch == null) return false;
            launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(launch);
            return true;
        } catch (Throwable t) {
            Log.w(TAG, "openShizukuApp failed: " + t.getMessage());
            return false;
        }
    }

    /**
     * Executes a shell command directly via Shizuku IShizukuService.newProcess (UID 2000 or 0).
     */
    public static ExecResult exec(String cmd, long timeoutMs) {
        if (cmd == null || cmd.trim().isEmpty()) {
            return new ExecResult(false, -1, "", "", "empty command");
        }
        IBinder b = getBinder();
        if (b == null) {
            return new ExecResult(false, -1, "", "", "Shizuku 未连接，请先打开 Shizuku 并确保服务正在运行");
        }
        if (!isPermissionGranted()) {
            return new ExecResult(false, -1, "", "", "Shizuku 尚未授权给本应用，请点击「请求 Shizuku 授权」");
        }
        long waitMs = Math.max(2000L, Math.min(120000L, timeoutMs <= 0 ? 25000L : timeoutMs));
        IBinder procBinder = null;
        try {
            procBinder = newRemoteProcess(b, new String[]{"/system/bin/sh", "-c", cmd}, null, null);
            if (procBinder == null) {
                return new ExecResult(false, -1, "", "", "Shizuku newProcess returned null");
            }
            // Close remote stdin immediately so commands never hang waiting for input
            ParcelFileDescriptor stdinPfd = getProcessPfd(procBinder, PROC_TX_GET_OUTPUT_STREAM);
            closeQuietly(stdinPfd);

            final ParcelFileDescriptor stdoutPfd = getProcessPfd(procBinder, PROC_TX_GET_INPUT_STREAM);
            final ParcelFileDescriptor stderrPfd = getProcessPfd(procBinder, PROC_TX_GET_ERROR_STREAM);

            final AtomicReference<String> outRef = new AtomicReference<>("");
            final AtomicReference<String> errRef = new AtomicReference<>("");
            final CountDownLatch ioLatch = new CountDownLatch(2);

            Thread tOut = new Thread(() -> {
                try {
                    outRef.set(readAllAndClose(stdoutPfd, 512 * 1024));
                } finally {
                    ioLatch.countDown();
                }
            }, "ShizukuOut");
            Thread tErr = new Thread(() -> {
                try {
                    errRef.set(readAllAndClose(stderrPfd, 256 * 1024));
                } finally {
                    ioLatch.countDown();
                }
            }, "ShizukuErr");
            tOut.setDaemon(true);
            tErr.setDaemon(true);
            tOut.start();
            tErr.start();

            final IBinder finalProc = procBinder;
            final AtomicReference<Integer> exitRef = new AtomicReference<>(null);
            final CountDownLatch waitLatch = new CountDownLatch(1);
            Thread tWait = new Thread(() -> {
                try {
                    exitRef.set(waitForProcess(finalProc));
                } finally {
                    waitLatch.countDown();
                }
            }, "ShizukuWait");
            tWait.setDaemon(true);
            tWait.start();

            boolean finished = waitLatch.await(waitMs, TimeUnit.MILLISECONDS);
            if (!finished) {
                destroyProcess(procBinder);
                ioLatch.await(1500L, TimeUnit.MILLISECONDS);
                return new ExecResult(false, 124, outRef.get(), errRef.get(), "command timed out (" + waitMs + "ms)");
            }
            ioLatch.await(2000L, TimeUnit.MILLISECONDS);
            Integer code = exitRef.get();
            int exitCode = code != null ? code : -1;
            return new ExecResult(exitCode == 0, exitCode, outRef.get(), errRef.get(), "");
        } catch (Throwable t) {
            Log.w(TAG, "Shizuku exec failed", t);
            return new ExecResult(false, -1, "", "",
                    t.getMessage() != null ? t.getMessage() : t.getClass().getSimpleName());
        } finally {
            if (procBinder != null) {
                destroyProcess(procBinder);
            }
        }
    }

    private static IBinder newRemoteProcess(IBinder service, String[] cmd, String[] env, String dir)
            throws RemoteException {
        Parcel data = Parcel.obtain();
        Parcel reply = Parcel.obtain();
        try {
            data.writeInterfaceToken(SERVICE_DESCRIPTOR);
            data.writeStringArray(cmd);
            data.writeStringArray(env);
            data.writeString(dir);
            if (!service.transact(TX_NEW_PROCESS, data, reply, 0)) {
                return null;
            }
            reply.readException();
            return reply.readStrongBinder();
        } finally {
            reply.recycle();
            data.recycle();
        }
    }

    private static ParcelFileDescriptor getProcessPfd(IBinder proc, int txCode) {
        Parcel data = Parcel.obtain();
        Parcel reply = Parcel.obtain();
        try {
            data.writeInterfaceToken(PROCESS_DESCRIPTOR);
            if (!proc.transact(txCode, data, reply, 0)) return null;
            reply.readException();
            if (reply.readInt() != 0) {
                return ParcelFileDescriptor.CREATOR.createFromParcel(reply);
            }
            return null;
        } catch (Throwable t) {
            return null;
        } finally {
            reply.recycle();
            data.recycle();
        }
    }

    private static int waitForProcess(IBinder proc) {
        Parcel data = Parcel.obtain();
        Parcel reply = Parcel.obtain();
        try {
            data.writeInterfaceToken(PROCESS_DESCRIPTOR);
            if (!proc.transact(PROC_TX_WAIT_FOR, data, reply, 0)) return -1;
            reply.readException();
            return reply.readInt();
        } catch (Throwable t) {
            return -1;
        } finally {
            reply.recycle();
            data.recycle();
        }
    }

    private static void destroyProcess(IBinder proc) {
        Parcel data = Parcel.obtain();
        Parcel reply = Parcel.obtain();
        try {
            data.writeInterfaceToken(PROCESS_DESCRIPTOR);
            proc.transact(PROC_TX_DESTROY, data, reply, IBinder.FLAG_ONEWAY);
        } catch (Throwable ignored) {
        } finally {
            reply.recycle();
            data.recycle();
        }
    }

    private static String readAllAndClose(ParcelFileDescriptor pfd, int maxBytes) {
        if (pfd == null) return "";
        try (ParcelFileDescriptor auto = pfd;
             FileInputStream fis = new FileInputStream(auto.getFileDescriptor())) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[4096];
            int total = 0;
            int n;
            while ((n = fis.read(buf)) != -1) {
                int toWrite = Math.min(n, Math.max(0, maxBytes - total));
                if (toWrite > 0) {
                    out.write(buf, 0, toWrite);
                    total += toWrite;
                }
            }
            return new String(out.toByteArray(), StandardCharsets.UTF_8);
        } catch (IOException ignored) {
            return "";
        }
    }

    private static void closeQuietly(ParcelFileDescriptor pfd) {
        if (pfd != null) {
            try {
                pfd.close();
            } catch (IOException ignored) {
            }
        }
    }

    public static JSONObject getStatusJsonObject(Context context) {
        JSONObject o = new JSONObject();
        try {
            boolean installed = isManagerInstalled(context);
            boolean alive = isBinderAlive();
            boolean granted = alive && isPermissionGranted();
            o.put("installed", installed);
            o.put("binderAlive", alive);
            o.put("permissionGranted", granted);
            o.put("serverUid", serverUid);
            o.put("serverVersion", serverVersion);
            o.put("lastError", lastError != null ? lastError : "");
        } catch (Throwable ignored) {
        }
        return o;
    }
}
