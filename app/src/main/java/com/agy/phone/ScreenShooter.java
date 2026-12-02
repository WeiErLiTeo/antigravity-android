package com.agy.phone;

import android.accessibilityservice.AccessibilityService;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.RectF;
import android.hardware.HardwareBuffer;
import android.os.Build;
import android.util.Base64;
import android.view.Display;

import java.io.ByteArrayOutputStream;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Captures compressed JPEG screenshots via API 30+ AccessibilityService.takeScreenshot,
 * hiding the phone control overlay cleanly during capture and optionally drawing
 * numbered element bounding boxes onto the image.
 */
public final class ScreenShooter {

    private static final int MAX_DIM = 1280;
    private static final int JPEG_QUALITY = 75;

    public static final class ShotResult {
        public final String base64Jpeg;
        public final String error;

        private ShotResult(String base64Jpeg, String error) {
            this.base64Jpeg = base64Jpeg;
            this.error = error;
        }

        public static ShotResult ok(String b64) {
            return new ShotResult(b64, null);
        }

        public static ShotResult fail(String err) {
            return new ShotResult(null, err);
        }
    }

    private ScreenShooter() {
    }

    public static ShotResult capture(AccessibilityService service, ControlOverlay overlay,
                                     UiTree tree, boolean annotate) {
        if (service == null) {
            return ShotResult.fail("无障碍服务未连接");
        }
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
            return ShotResult.fail("当前系统版本低于 Android 11，不支持无障碍截图，请直接使用界面元素树");
        }

        if (overlay != null) {
            overlay.acquireCaptureHide();
            try {
                Thread.sleep(90L);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }
        try {
            final CountDownLatch latch = new CountDownLatch(1);
            final AtomicReference<Bitmap> bmpRef = new AtomicReference<>();
            final AtomicReference<String> errRef = new AtomicReference<>();

            Executor direct = new Executor() {
                @Override
                public void execute(Runnable command) {
                    command.run();
                }
            };

            service.takeScreenshot(Display.DEFAULT_DISPLAY, direct,
                    new AccessibilityService.TakeScreenshotCallback() {
                        @Override
                        public void onSuccess(AccessibilityService.ScreenshotResult result) {
                            HardwareBuffer buf = null;
                            Bitmap hw = null;
                            try {
                                buf = result.getHardwareBuffer();
                                hw = Bitmap.wrapHardwareBuffer(buf, result.getColorSpace());
                                if (hw != null) {
                                    bmpRef.set(hw.copy(Bitmap.Config.ARGB_8888, true));
                                } else {
                                    errRef.set("无法解码截图缓冲区");
                                }
                            } catch (Throwable t) {
                                errRef.set("截图处理失败: " + t.getMessage());
                            } finally {
                                if (hw != null) {
                                    try {
                                        hw.recycle();
                                    } catch (Throwable ignored) {
                                    }
                                }
                                if (buf != null) {
                                    try {
                                        buf.close();
                                    } catch (Throwable ignored) {
                                    }
                                }
                                latch.countDown();
                            }
                        }

                        @Override
                        public void onFailure(int errorCode) {
                            errRef.set("系统拒绝截图 (code=" + errorCode + "，可能受 FLAG_SECURE 保护)");
                            latch.countDown();
                        }
                    });

            if (!latch.await(5000L, TimeUnit.MILLISECONDS)) {
                return ShotResult.fail("截图超时");
            }
            Bitmap bmp = bmpRef.get();
            if (bmp == null) {
                return ShotResult.fail(errRef.get() != null ? errRef.get() : "截图为空");
            }
            try {
                Bitmap scaled = scaleDown(bmp);
                if (scaled != bmp) {
                    bmp.recycle();
                    bmp = scaled;
                }
                if (annotate && tree != null && tree.nodes != null && !tree.nodes.isEmpty()) {
                    drawAnnotations(bmp, tree);
                }
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                bmp.compress(Bitmap.CompressFormat.JPEG, JPEG_QUALITY, out);
                String b64 = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
                return ShotResult.ok(b64);
            } finally {
                try {
                    bmp.recycle();
                } catch (Throwable ignored) {
                }
            }
        } catch (Throwable t) {
            return ShotResult.fail("截图异常: " + t.getMessage());
        } finally {
            if (overlay != null) {
                overlay.releaseCaptureHide();
            }
        }
    }

    private static Bitmap scaleDown(Bitmap src) {
        int w = src.getWidth();
        int h = src.getHeight();
        int maxSide = Math.max(w, h);
        if (maxSide <= MAX_DIM) {
            return src;
        }
        float scale = (float) MAX_DIM / (float) maxSide;
        int nw = Math.max(1, Math.round(w * scale));
        int nh = Math.max(1, Math.round(h * scale));
        return Bitmap.createScaledBitmap(src, nw, nh, true);
    }

    private static void drawAnnotations(Bitmap bmp, UiTree tree) {
        Canvas canvas = new Canvas(bmp);
        float sx = (float) bmp.getWidth() / (float) Math.max(1, tree.screenWidth);
        float sy = (float) bmp.getHeight() / (float) Math.max(1, tree.screenHeight);

        Paint boxPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        boxPaint.setStyle(Paint.Style.STROKE);
        boxPaint.setStrokeWidth(2f);

        Paint pillPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        pillPaint.setStyle(Paint.Style.FILL);

        Paint textPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        textPaint.setColor(Color.WHITE);
        textPaint.setTextSize(18f);
        textPaint.setFakeBoldText(true);

        List<UiTree.UiNode> nodes = tree.nodes;
        for (UiTree.UiNode n : nodes) {
            Rect b = n.bounds;
            float l = b.left * sx;
            float t = b.top * sy;
            float r = b.right * sx;
            float bo = b.bottom * sy;
            int color = n.sensitiveWord != null ? Color.parseColor("#EF4444") : Color.parseColor("#60A5FA");
            boxPaint.setColor(color);
            canvas.drawRect(l, t, r, bo, boxPaint);

            String tag = String.valueOf(n.index);
            float tw = textPaint.measureText(tag);
            float pw = tw + 10f;
            float ph = 22f;
            float pl = Math.max(0f, Math.min(bmp.getWidth() - pw, l));
            float pt = Math.max(0f, Math.min(bmp.getHeight() - ph, t));
            pillPaint.setColor(color);
            canvas.drawRoundRect(new RectF(pl, pt, pl + pw, pt + ph), 5f, 5f, pillPaint);
            canvas.drawText(tag, pl + 5f, pt + 16.5f, textPaint);
        }
    }
}
