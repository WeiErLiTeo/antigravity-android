package com.agy.ui.webview;

import android.content.Context;
import android.os.Build;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.webkit.WebView;

import com.agy.bridge.AndroidBridge;
import com.agy.theme.ThemeManager;

/** Creates and hardware-configures the host WebView. */
public final class WebViewFactory {

    private WebViewFactory() {
    }

    public static WebView create(Context context, AndroidBridge bridge, ThemeManager theme) {
        WebView view = new WebView(context) {
            @Override
            public boolean dispatchKeyEventPreIme(KeyEvent event) {
                if (event != null
                        && event.getKeyCode() == KeyEvent.KEYCODE_BACK
                        && bridge != null
                        && bridge.isModelSelectorOpen()) {
                    if (event.getAction() == KeyEvent.ACTION_UP && !event.isCanceled()) {
                        try {
                            evaluateJavascript(
                                    "(function(){try{window.__agyCloseModelSelectorKeepIme&&window.__agyCloseModelSelectorKeepIme();}catch(e){}})();",
                                    null);
                        } catch (Throwable ignored) {
                        }
                    }
                    return true;
                }
                return super.dispatchKeyEventPreIme(event);
            }
        };
        view.setBackgroundColor(theme.getBackgroundColor());
        view.setFocusable(true);
        view.setFocusableInTouchMode(true);
        view.requestFocus(View.FOCUS_DOWN);
        // Rely on manifest hardwareAccelerated="true" (LAYER_TYPE_NONE) so Chromium VizWebView
        // renders directly without allocating an extra full-screen offscreen FBO texture per frame.
        view.addJavascriptInterface(bridge, bridge.getNativeBindingName());
        view.addJavascriptInterface(new com.agy.ru.AgyProviders(context), "AgyProviders");
        view.addJavascriptInterface(new com.agy.ru.AgyLang(context), "AgyLang");
        view.addJavascriptInterface(new com.agy.ru.AgyShade(context, view), "AgyShade");
        view.addJavascriptInterface(new com.agy.ru.AgyMic(context), "AgyMic");
        view.addJavascriptInterface(new com.agy.ru.AgySTT(context), "AgySTT");
        view.addJavascriptInterface(new com.agy.ru.AgyExtensions(context), "AgyExtensionsNative");
        // Android WebView needs an explicit focus grant for the soft keyboard to show.
        view.setOnTouchListener(new View.OnTouchListener() {
            @Override
            public boolean onTouch(View v, MotionEvent event) {
                if (event.getAction() == MotionEvent.ACTION_DOWN) {
                    ((WebView) v).requestFocus(View.FOCUS_DOWN);
                }
                return false;
            }
        });

        WebSettingsFactory.configure(view);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT) {
            boolean isDevBuild = context != null && "com.agy.dev".equals(context.getPackageName());
            WebView.setWebContentsDebuggingEnabled(isDevBuild);
        }
        return view;
    }
}
