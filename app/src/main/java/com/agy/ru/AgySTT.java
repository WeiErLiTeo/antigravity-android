package com.agy.ru;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.webkit.JavascriptInterface;
import com.agy.ui.MainActivity;
import java.util.ArrayList;
import java.util.concurrent.ConcurrentLinkedQueue;

public final class AgySTT {
    private static volatile AgySTT active;
    private final Context ctx;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final ConcurrentLinkedQueue<String> events = new ConcurrentLinkedQueue<String>();
    private SpeechRecognizer sr;

    public AgySTT(Context context) {
        this.ctx = context.getApplicationContext();
        active = this;
    }

    public static void stopActive() {
        AgySTT inst = active;
        if (inst != null) {
            inst.cancel();
        }
    }

    @JavascriptInterface
    public boolean available() {
        try {
            return SpeechRecognizer.isRecognitionAvailable(ctx);
        } catch (Throwable t) {
            return false;
        }
    }

    @JavascriptInterface
    public boolean ensurePermission() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return true;
        if (ctx.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            return true;
        }
        Activity act = MainActivity.activeActivity;
        if (act != null) {
            mainHandler.post(new Runnable() {
                @Override
                public void run() {
                    try {
                        act.requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, 1003);
                    } catch (Throwable ignored) {
                    }
                }
            });
        }
        return false;
    }

    @JavascriptInterface
    public String start(final String lang) {
        if (!ensurePermission()) return "ERR:permission";
        events.clear();
        mainHandler.post(new Runnable() {
            @Override
            public void run() {
                try {
                    destroyRecognizer();
                    if (!SpeechRecognizer.isRecognitionAvailable(ctx)) {
                        events.offer("E:unavailable");
                        return;
                    }
                    sr = SpeechRecognizer.createSpeechRecognizer(ctx);
                    sr.setRecognitionListener(new RecognitionListener() {
                        @Override public void onReadyForSpeech(Bundle params) { events.offer("R:"); }
                        @Override public void onBeginningOfSpeech() { events.offer("B:"); }
                        @Override public void onRmsChanged(float rmsdB) {}
                        @Override public void onBufferReceived(byte[] buffer) {}
                        @Override public void onEndOfSpeech() {}
                        @Override public void onError(int error) {
                            events.offer("E:" + error);
                            destroyRecognizer();
                        }
                        @Override public void onResults(Bundle results) {
                            ArrayList<String> list = results != null ? results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION) : null;
                            if (list != null && !list.isEmpty()) {
                                events.offer("F:" + list.get(0));
                            }
                            events.offer("X:");
                            destroyRecognizer();
                        }
                        @Override public void onPartialResults(Bundle partialResults) {
                            ArrayList<String> list = partialResults != null ? partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION) : null;
                            if (list != null && !list.isEmpty()) {
                                events.offer("P:" + list.get(0));
                            }
                        }
                        @Override public void onEvent(int eventType, Bundle params) {}
                    });
                    Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                    intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                    intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                    if (lang != null && !lang.trim().isEmpty()) {
                        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang.trim());
                    }
                    sr.startListening(intent);
                } catch (Throwable t) {
                    events.offer("E:" + t.getMessage());
                }
            }
        });
        return "OK";
    }

    @JavascriptInterface
    public void stop() {
        mainHandler.post(new Runnable() {
            @Override
            public void run() {
                try {
                    if (sr != null) sr.stopListening();
                } catch (Throwable ignored) {
                }
            }
        });
    }

    @JavascriptInterface
    public void cancel() {
        mainHandler.post(new Runnable() {
            @Override
            public void run() {
                destroyRecognizer();
                events.offer("X:");
            }
        });
    }

    @JavascriptInterface
    public String pollStt() {
        String ev = events.poll();
        return ev != null ? ev : "";
    }

    private void destroyRecognizer() {
        if (sr != null) {
            try { sr.cancel(); } catch (Throwable ignored) {}
            try { sr.destroy(); } catch (Throwable ignored) {}
            sr = null;
        }
    }
}
