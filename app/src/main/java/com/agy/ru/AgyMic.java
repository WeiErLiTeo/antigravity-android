package com.agy.ru;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.pm.PackageManager;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.os.Build;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import com.agy.ui.MainActivity;
import java.io.ByteArrayOutputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;

public final class AgyMic {
    private static volatile AgyMic active;
    private final Context ctx;
    private volatile boolean recording = false;
    private Thread thread;
    private final ByteArrayOutputStream pcm = new ByteArrayOutputStream();

    public AgyMic(Context context) {
        this.ctx = context.getApplicationContext();
        active = this;
    }

    public static void stopActive() {
        AgyMic inst = active;
        if (inst != null) {
            inst.stop();
        }
    }

    @JavascriptInterface
    public boolean hasPermission() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return true;
        return ctx.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
    }

    @JavascriptInterface
    public boolean ensurePermission() {
        if (hasPermission()) return true;
        Activity act = MainActivity.activeActivity;
        if (act != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            act.runOnUiThread(new Runnable() {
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
    public synchronized String start() {
        if (!ensurePermission()) return "ERR:permission";
        if (recording) return "OK";
        pcm.reset();
        recording = true;
        thread = new Thread(new Runnable() {
            @Override
            public void run() {
                int sr = 16000;
                int minBuf = AudioRecord.getMinBufferSize(sr, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
                if (minBuf <= 0) minBuf = 4096;
                AudioRecord rec = null;
                try {
                    rec = new AudioRecord(MediaRecorder.AudioSource.MIC, sr, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, minBuf * 2);
                    if (rec.getState() != AudioRecord.STATE_INITIALIZED) return;
                    rec.startRecording();
                    byte[] buf = new byte[minBuf];
                    while (recording) {
                        int n = rec.read(buf, 0, buf.length);
                        if (n > 0) {
                            synchronized (pcm) {
                                if (pcm.size() < 4 * 1024 * 1024) {
                                    pcm.write(buf, 0, n);
                                }
                            }
                        }
                    }
                } catch (Throwable ignored) {
                } finally {
                    recording = false;
                    if (rec != null) {
                        try { rec.stop(); } catch (Throwable ignored) {}
                        try { rec.release(); } catch (Throwable ignored) {}
                    }
                }
            }
        }, "AgyMicRec");
        thread.setDaemon(true);
        thread.start();
        return "OK";
    }

    @JavascriptInterface
    public synchronized String stop() {
        recording = false;
        if (thread != null) {
            try { thread.join(600L); } catch (Throwable ignored) {}
            thread = null;
        }
        byte[] raw;
        synchronized (pcm) {
            raw = pcm.toByteArray();
            pcm.reset();
        }
        if (raw.length == 0) return "";
        byte[] wav = wrapWav(raw, 16000, 1, 16);
        return Base64.encodeToString(wav, Base64.NO_WRAP);
    }

    private static byte[] wrapWav(byte[] pcmData, int sampleRate, int channels, int bitsPerSample) {
        int totalLen = pcmData.length + 36;
        int byteRate = sampleRate * channels * bitsPerSample / 8;
        ByteBuffer hdr = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN);
        hdr.put(new byte[] { 'R', 'I', 'F', 'F' });
        hdr.putInt(totalLen);
        hdr.put(new byte[] { 'W', 'A', 'V', 'E', 'f', 'm', 't', ' ' });
        hdr.putInt(16);
        hdr.putShort((short) 1);
        hdr.putShort((short) channels);
        hdr.putInt(sampleRate);
        hdr.putInt(byteRate);
        hdr.putShort((short) (channels * bitsPerSample / 8));
        hdr.putShort((short) bitsPerSample);
        hdr.put(new byte[] { 'd', 'a', 't', 'a' });
        hdr.putInt(pcmData.length);
        byte[] out = new byte[44 + pcmData.length];
        System.arraycopy(hdr.array(), 0, out, 0, 44);
        System.arraycopy(pcmData, 0, out, 44, pcmData.length);
        return out;
    }
}
