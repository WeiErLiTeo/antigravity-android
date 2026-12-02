package com.agy.phone;

import android.accessibilityservice.AccessibilityService;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.util.Log;
import android.view.accessibility.AccessibilityEvent;

/**
 * Android AccessibilityService backing Antigravity phone control.
 * Tracks active foreground package, stops active tasks immediately on screen-off,
 * and cleans up overlays cleanly when disconnected.
 */
public final class PhoneA11yService extends AccessibilityService {

    private static final String TAG = "PhoneA11yService";

    private BroadcastReceiver screenOffReceiver;

    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        Log.i(TAG, "PhoneA11yService connected");
        PhoneController.getInstance(this).attachService(this);
        registerScreenOffReceiver();
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        if (event == null) return;
        if (event.getEventType() == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
            CharSequence pkg = event.getPackageName();
            if (pkg != null && pkg.length() > 0) {
                PhoneController.getInstance(this).onForegroundPackageChanged(pkg.toString());
            }
        }
    }

    @Override
    public void onInterrupt() {
        PhoneController.getInstance(this).stopTask("无障碍服务被系统中断");
    }

    @Override
    public boolean onUnbind(Intent intent) {
        unregisterScreenOffReceiver();
        PhoneController.getInstance(this).detachService(this);
        return super.onUnbind(intent);
    }

    @Override
    public void onDestroy() {
        unregisterScreenOffReceiver();
        PhoneController.getInstance(this).detachService(this);
        super.onDestroy();
    }

    private void registerScreenOffReceiver() {
        if (screenOffReceiver != null) return;
        screenOffReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (Intent.ACTION_SCREEN_OFF.equals(intent.getAction())) {
                    PhoneController.getInstance(context).onScreenOff();
                }
            }
        };
        try {
            registerReceiver(screenOffReceiver, new IntentFilter(Intent.ACTION_SCREEN_OFF));
        } catch (Throwable ignored) {
        }
    }

    private void unregisterScreenOffReceiver() {
        if (screenOffReceiver != null) {
            try {
                unregisterReceiver(screenOffReceiver);
            } catch (Throwable ignored) {
            }
            screenOffReceiver = null;
        }
    }
}
