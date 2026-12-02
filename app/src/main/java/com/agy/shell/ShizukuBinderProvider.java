package com.agy.shell;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.os.IBinder;
import android.util.Log;

import com.agy.phone.PhoneController;

import moe.shizuku.api.BinderContainer;

/**
 * Standard Shizuku v13 inbound ContentProvider declared at authority
 * {@code com.agy.shizuku}. Shizuku server pushes the privileged IShizukuService
 * Binder here on app startup via {@code call("sendBinder", ...)}, completely
 * eliminating broadcast-based rish timeouts on strict OEM ROMs.
 */
public final class ShizukuBinderProvider extends ContentProvider {

    private static final String TAG = "ShizukuBinderProvider";
    private static final String METHOD_SEND_BINDER = "sendBinder";
    private static final String METHOD_GET_BINDER = "getBinder";
    private static final String EXTRA_BINDER = "moe.shizuku.privileged.api.intent.extra.BINDER";

    @Override
    public boolean onCreate() {
        return true;
    }

    @Override
    public Bundle call(String method, String arg, Bundle extras) {
        if (METHOD_SEND_BINDER.equals(method)) {
            if (extras == null) {
                return new Bundle();
            }
            try {
                extras.setClassLoader(BinderContainer.class.getClassLoader());
                BinderContainer container = extras.getParcelable(EXTRA_BINDER);
                if (container != null && container.binder != null) {
                    Log.i(TAG, "Received Shizuku binder via ContentProvider");
                    Context ctx = getContext();
                    ShizukuClient.onBinderReceived(container.binder, ctx);
                    if (ctx != null) {
                        PhoneController.getInstance(ctx).ensureAccessibilityViaShizukuAsync();
                    }
                }
            } catch (Throwable t) {
                Log.w(TAG, "handleSendBinder failed", t);
            }
            return new Bundle();
        }
        if (METHOD_GET_BINDER.equals(method)) {
            IBinder b = ShizukuClient.getBinder();
            if (b == null) {
                return null;
            }
            Bundle reply = new Bundle();
            reply.putParcelable(EXTRA_BINDER, new BinderContainer(b));
            return reply;
        }
        return null;
    }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection, String[] selectionArgs, String sortOrder) {
        return null;
    }

    @Override
    public String getType(Uri uri) {
        return null;
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        return null;
    }

    @Override
    public int delete(Uri uri, String selection, String[] selectionArgs) {
        return 0;
    }

    @Override
    public int update(Uri uri, ContentValues values, String selection, String[] selectionArgs) {
        return 0;
    }
}
