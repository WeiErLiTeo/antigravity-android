package com.agy.ui.wallpaper;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.ImageDecoder;
import android.graphics.Matrix;
import android.graphics.RenderEffect;
import android.graphics.Shader;
import android.graphics.SurfaceTexture;
import android.graphics.drawable.AnimatedImageDrawable;
import android.graphics.drawable.BitmapDrawable;
import android.graphics.drawable.Drawable;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.Surface;
import android.view.TextureView;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.ImageView;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

/**
 * Full-screen native wallpaper & OpenGL ES 3.0 QuartzCore Liquid Glass layer rendered
 * beneath WebView (including behind the transparent IME/keyboard).
 * Supports static/animated images and hardware-decoded looping video through a shared
 * multi-pass GLSL Gaussian mip-pyramid & optical refraction pipeline.
 */
public final class NativeWallpaperView extends FrameLayout
        implements TextureView.SurfaceTextureListener, LiquidGlassGlRenderer.Listener {

    private static final String TAG = "NativeWallpaper";

    public interface GlassSupportListener {
        void onGlassSupportChanged(boolean supported);
    }

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final ImageView imageView;
    private final TextureView textureView;
    private final LiquidGlassGlRenderer glRenderer;
    private GlassSupportListener glassSupportListener;

    private MediaPlayer mediaPlayer;
    private Surface videoSurface;
    private int videoWidth = 0;
    private int videoHeight = 0;

    // Animated image (GIF/WebP) double-buffered rasterizer for GL upload
    private AnimatedImageDrawable activeAnimDrawable;
    private Bitmap[] animBuffers;
    private Canvas[] animCanvases;
    private int animBufIdx = 0;
    private int animGeneration = 0;

    private volatile boolean active = false;
    private volatile boolean isVideo = false;
    private volatile String activeFilePath = "";
    private volatile float opacity = 0.35f;
    private volatile float blurDp = 0f;
    private volatile boolean muted = true;
    private volatile String glassPreset = "clear";
    private volatile float glassRefractDp = 38f;
    private volatile float glassBlurDp = 2.8f;
    private volatile int baseBgColor = 0xFF101010;
    private volatile boolean hostResumed = true;
    private volatile int loadGeneration = 0;
    private volatile boolean glUnavailable = false;

    private final Runnable animTick = new Runnable() {
        @Override
        public void run() {
            if (!active || isVideo || !hostResumed || glUnavailable || activeAnimDrawable == null || animBuffers == null) {
                return;
            }
            try {
                int idx = animBufIdx ^ 1;
                animBufIdx = idx;
                Bitmap bmp = animBuffers[idx];
                Canvas cvs = animCanvases[idx];
                if (bmp != null && !bmp.isRecycled() && cvs != null) {
                    bmp.eraseColor(android.graphics.Color.TRANSPARENT);
                    activeAnimDrawable.draw(cvs);
                    glRenderer.setImageBitmap(bmp);
                }
                mainHandler.postDelayed(this, 42L);
            } catch (Throwable ignored) {
            }
        }
    };

    public NativeWallpaperView(Context context) {
        super(context);
        setBackgroundColor(baseBgColor);

        imageView = new ImageView(context);
        imageView.setScaleType(ImageView.ScaleType.CENTER_CROP);
        imageView.setVisibility(View.GONE);
        addView(imageView, new LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));

        textureView = new TextureView(context);
        textureView.setSurfaceTextureListener(this);
        textureView.setOpaque(true);
        textureView.setVisibility(View.GONE);
        addView(textureView, new LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));

        float density = context.getResources().getDisplayMetrics().density;
        glRenderer = new LiquidGlassGlRenderer(this, density);

        loadSavedStyle();
        glRenderer.setBaseBackgroundColor(baseBgColor);
        glRenderer.setWallpaperStyle(opacity, blurDp);
        glRenderer.setLiquidGlassStyle(glassPreset, glassRefractDp, glassBlurDp);
    }

    public void setGlassSupportListener(GlassSupportListener listener) {
        this.glassSupportListener = listener;
    }

    public boolean hasActiveWallpaper() {
        return active;
    }

    public boolean isLiquidGlassActive() {
        return active && !glUnavailable;
    }

    public boolean isLiquidGlassSupported() {
        return !glUnavailable;
    }

    public void setBaseBackgroundColor(int color) {
        this.baseBgColor = color;
        setBackgroundColor(color);
        glRenderer.setBaseBackgroundColor(color);
    }

    public void setStyle(float newOpacity, float newBlurDp, boolean persist) {
        float clampedOpacity = Math.max(0.08f, Math.min(1f, Float.isNaN(newOpacity) ? 0.35f : newOpacity));
        float clampedBlur = Math.max(0f, Math.min(24f, Float.isNaN(newBlurDp) ? 0f : newBlurDp));
        this.opacity = clampedOpacity;
        this.blurDp = clampedBlur;
        glRenderer.setWallpaperStyle(clampedOpacity, clampedBlur);
        applyFallbackVisualStyle();
        if (persist) {
            saveStyleAsync();
        }
    }

    public void setLiquidGlassStyle(String preset, float refractDp, float blurDp, boolean persist) {
        String p = (preset == null || preset.isEmpty()) ? "clear" : preset;
        float r = Math.max(0f, Math.min(80f, Float.isNaN(refractDp) ? 38f : refractDp));
        float b = Math.max(0f, Math.min(20f, Float.isNaN(blurDp) ? 2.8f : blurDp));
        this.glassPreset = p;
        this.glassRefractDp = r;
        this.glassBlurDp = b;
        glRenderer.setLiquidGlassStyle(p, r, b);
        if (persist) {
            saveStyleAsync();
        }
    }

    public void setGlassRects(float[] packed, int count, float cssVw, float clipTop, float clipBottom) {
        if (!active || glUnavailable) return;
        glRenderer.setGlassRects(packed, count, cssVw, clipTop, clipBottom);
    }

    public void setMuted(boolean newMuted, boolean persist) {
        this.muted = newMuted;
        applyAudioVolume();
        if (persist) {
            saveStyleAsync();
        }
    }

    public boolean isMuted() {
        return muted;
    }

    private void applyAudioVolume() {
        MediaPlayer mp = this.mediaPlayer;
        if (mp != null) {
            try {
                float vol = muted ? 0f : 1f;
                mp.setVolume(vol, vol);
            } catch (Throwable ignored) {
            }
        }
    }

    private void loadSavedStyle() {
        try {
            File dir = new File(getContext().getFilesDir(), "wallpaper");
            File sf = new File(dir, "style.json");
            if (!sf.isFile()) return;
            String txt = new String(Files.readAllBytes(sf.toPath()), StandardCharsets.UTF_8).trim();
            JSONObject obj = new JSONObject(txt);
            double op = obj.optDouble("opacity", 0.35);
            double bl = obj.optDouble("blur", 0.0);
            if (!Double.isNaN(op)) this.opacity = (float) Math.max(0.08, Math.min(1.0, op));
            if (!Double.isNaN(bl)) this.blurDp = (float) Math.max(0.0, Math.min(24.0, bl));
            this.muted = obj.optBoolean("muted", true);
            String gp = obj.optString("glassPreset", "clear");
            if (gp != null && !gp.isEmpty()) this.glassPreset = gp;
            double gr = obj.optDouble("glassRefract", 38.0);
            double gb = obj.optDouble("glassBlur", 2.8);
            if (!Double.isNaN(gr)) this.glassRefractDp = (float) Math.max(0.0, Math.min(80.0, gr));
            if (!Double.isNaN(gb)) this.glassBlurDp = (float) Math.max(0.0, Math.min(20.0, gb));
        } catch (Throwable ignored) {
        }
    }

    private void saveStyleAsync() {
        final Context appCtx = getContext().getApplicationContext();
        final float op = this.opacity;
        final float bl = this.blurDp;
        final boolean isMuted = this.muted;
        final String gp = this.glassPreset;
        final float gr = this.glassRefractDp;
        final float gb = this.glassBlurDp;
        Thread t = new Thread(() -> {
            try {
                File dir = new File(appCtx.getFilesDir(), "wallpaper");
                if (!dir.exists()) dir.mkdirs();
                JSONObject obj = new JSONObject();
                obj.put("opacity", op);
                obj.put("blur", bl);
                obj.put("muted", isMuted);
                obj.put("glassPreset", gp);
                obj.put("glassRefract", gr);
                obj.put("glassBlur", gb);
                File sf = new File(dir, "style.json");
                try (FileOutputStream fos = new FileOutputStream(sf)) {
                    fos.write(obj.toString().getBytes(StandardCharsets.UTF_8));
                }
            } catch (Throwable ignored) {
            }
        }, "WallpaperStyleSave");
        t.setDaemon(true);
        t.start();
    }

    /** Reloads active wallpaper metadata from filesDir/wallpaper/meta.json. Returns true if active. */
    public boolean reloadFromDisk() {
        try {
            File dir = new File(getContext().getFilesDir(), "wallpaper");
            File metaFile = new File(dir, "meta.json");
            if (!metaFile.isFile()) {
                clear();
                return false;
            }
            String txt = new String(Files.readAllBytes(metaFile.toPath()), StandardCharsets.UTF_8).trim();
            JSONObject obj = new JSONObject(txt);
            String fileName = obj.optString("file", "");
            if (fileName.isEmpty() || fileName.contains("/") || fileName.contains("..")) {
                clear();
                return false;
            }
            File mediaFile = new File(dir, fileName);
            if (!mediaFile.isFile() || mediaFile.length() <= 0L) {
                clear();
                return false;
            }
            String type = obj.optString("type", "");
            String mime = obj.optString("mime", "");
            boolean video = "video".equalsIgnoreCase(type)
                    || mime.toLowerCase(java.util.Locale.US).startsWith("video/")
                    || fileName.toLowerCase(java.util.Locale.US).endsWith(".mp4")
                    || fileName.toLowerCase(java.util.Locale.US).endsWith(".webm")
                    || fileName.toLowerCase(java.util.Locale.US).endsWith(".mov")
                    || fileName.toLowerCase(java.util.Locale.US).endsWith(".m4v");
            String fullPath = mediaFile.getAbsolutePath();
            if (active && video == isVideo && fullPath.equals(activeFilePath)) {
                glRenderer.setWallpaperStyle(opacity, blurDp);
                glRenderer.setLiquidGlassStyle(glassPreset, glassRefractDp, glassBlurDp);
                applyFallbackVisualStyle();
                if (video && hostResumed) {
                    resumeVideoPlayer();
                }
                return true;
            }
            active = true;
            isVideo = video;
            activeFilePath = fullPath;
            if (video) {
                showVideoFile(mediaFile);
            } else {
                showImageFile(mediaFile);
            }
            return true;
        } catch (Throwable t) {
            Log.w(TAG, "reloadFromDisk failed: " + t.getMessage());
            clear();
            return false;
        }
    }

    public void clear() {
        loadGeneration++;
        stopAnimDrawable();
        active = false;
        isVideo = false;
        activeFilePath = "";
        releasePlayer();
        glRenderer.clearMedia();
        glRenderer.detachOutputSurface();
        imageView.setImageDrawable(null);
        imageView.setVisibility(View.GONE);
        textureView.setVisibility(View.GONE);
    }

    private void stopAnimDrawable() {
        animGeneration++;
        mainHandler.removeCallbacks(animTick);
        if (activeAnimDrawable != null && Build.VERSION.SDK_INT >= 28) {
            try {
                activeAnimDrawable.stop();
            } catch (Throwable ignored) {
            }
        }
        activeAnimDrawable = null;
        animCanvases = null;
        if (animBuffers != null) {
            for (Bitmap b : animBuffers) {
                if (b != null && !b.isRecycled()) {
                    try {
                        b.recycle();
                    } catch (Throwable ignored) {
                    }
                }
            }
            animBuffers = null;
        }
    }

    private void ensureGlSurfaceAttached() {
        if (glUnavailable) return;
        textureView.setOpaque(true);
        textureView.setVisibility(View.VISIBLE);
        if (textureView.isAvailable() && textureView.getSurfaceTexture() != null) {
            int w = textureView.getWidth();
            int h = textureView.getHeight();
            if (w > 0 && h > 0) {
                glRenderer.attachOutputSurface(textureView.getSurfaceTexture(), w, h);
            }
        }
    }

    private void showImageFile(final File file) {
        final int gen = ++loadGeneration;
        stopAnimDrawable();
        releasePlayer();

        if (glUnavailable) {
            textureView.setVisibility(View.GONE);
            imageView.setVisibility(View.VISIBLE);
            applyFallbackVisualStyle();
        } else {
            imageView.setImageDrawable(null);
            imageView.setVisibility(View.GONE);
            ensureGlSurfaceAttached();
        }

        Thread t = new Thread(() -> {
            Drawable decodedDrawable = null;
            Bitmap decodedBitmap = null;
            try {
                if (Build.VERSION.SDK_INT >= 28) {
                    ImageDecoder.Source src = ImageDecoder.createSource(file);
                    Drawable d = ImageDecoder.decodeDrawable(src, (decoder, info, source) -> {
                        decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                        int w = info.getSize().getWidth();
                        int h = info.getSize().getHeight();
                        int maxDim = Math.max(w, h);
                        if (maxDim > 2048) {
                            float ratio = 2048f / maxDim;
                            decoder.setTargetSize(
                                    Math.max(1, Math.round(w * ratio)),
                                    Math.max(1, Math.round(h * ratio)));
                        }
                    });
                    if (d instanceof AnimatedImageDrawable) {
                        decodedDrawable = d;
                    } else if (d instanceof BitmapDrawable) {
                        decodedBitmap = ((BitmapDrawable) d).getBitmap();
                    } else {
                        decodedDrawable = d;
                    }
                } else {
                    BitmapFactory.Options bounds = new BitmapFactory.Options();
                    bounds.inJustDecodeBounds = true;
                    BitmapFactory.decodeFile(file.getAbsolutePath(), bounds);
                    int sample = 1;
                    int maxDim = Math.max(bounds.outWidth, bounds.outHeight);
                    while (maxDim / sample > 2048) {
                        sample *= 2;
                    }
                    BitmapFactory.Options opts = new BitmapFactory.Options();
                    opts.inSampleSize = sample;
                    opts.inPreferredConfig = Bitmap.Config.ARGB_8888;
                    decodedBitmap = BitmapFactory.decodeFile(file.getAbsolutePath(), opts);
                }
            } catch (Throwable e) {
                Log.w(TAG, "image decode failed: " + e.getMessage());
            }
            final Drawable finalDrawable = decodedDrawable;
            final Bitmap finalBitmap = decodedBitmap;
            mainHandler.post(() -> {
                if (gen != loadGeneration || !active || isVideo) return;
                if (glUnavailable) {
                    if (finalDrawable != null) {
                        imageView.setImageDrawable(finalDrawable);
                        if (Build.VERSION.SDK_INT >= 28 && finalDrawable instanceof AnimatedImageDrawable) {
                            ((AnimatedImageDrawable) finalDrawable).start();
                        }
                    } else if (finalBitmap != null) {
                        imageView.setImageBitmap(finalBitmap);
                    }
                    applyFallbackVisualStyle();
                    return;
                }

                if (finalBitmap != null) {
                    glRenderer.setImageBitmap(finalBitmap);
                } else if (finalDrawable != null) {
                    if (Build.VERSION.SDK_INT >= 28 && finalDrawable instanceof AnimatedImageDrawable) {
                        startAnimatedGlDrawable((AnimatedImageDrawable) finalDrawable);
                    } else {
                        int iw = Math.max(1, finalDrawable.getIntrinsicWidth());
                        int ih = Math.max(1, finalDrawable.getIntrinsicHeight());
                        Bitmap bmp = Bitmap.createBitmap(iw, ih, Bitmap.Config.ARGB_8888);
                        Canvas c = new Canvas(bmp);
                        finalDrawable.setBounds(0, 0, iw, ih);
                        finalDrawable.draw(c);
                        glRenderer.setImageBitmap(bmp);
                    }
                }
            });
        }, "WallpaperImgDecode");
        t.setDaemon(true);
        t.start();
    }

    private void startAnimatedGlDrawable(AnimatedImageDrawable anim) {
        if (Build.VERSION.SDK_INT < 28) return;
        stopAnimDrawable();
        int iw = Math.max(1, anim.getIntrinsicWidth());
        int ih = Math.max(1, anim.getIntrinsicHeight());
        int maxDim = Math.max(iw, ih);
        if (maxDim > 1080) {
            float ratio = 1080f / maxDim;
            iw = Math.max(1, Math.round(iw * ratio));
            ih = Math.max(1, Math.round(ih * ratio));
        }
        anim.setBounds(0, 0, iw, ih);
        anim.start();
        activeAnimDrawable = anim;
        animBuffers = new Bitmap[]{
                Bitmap.createBitmap(iw, ih, Bitmap.Config.ARGB_8888),
                Bitmap.createBitmap(iw, ih, Bitmap.Config.ARGB_8888)
        };
        animCanvases = new Canvas[]{
                new Canvas(animBuffers[0]),
                new Canvas(animBuffers[1])
        };
        animBuffers[0].eraseColor(android.graphics.Color.TRANSPARENT);
        anim.draw(animCanvases[0]);
        glRenderer.setImageBitmap(animBuffers[0]);
        if (hostResumed) {
            mainHandler.postDelayed(animTick, 42L);
        }
    }

    private void showVideoFile(final File file) {
        loadGeneration++;
        stopAnimDrawable();
        imageView.setImageDrawable(null);
        imageView.setVisibility(View.GONE);

        if (glUnavailable) {
            textureView.setOpaque(false);
            textureView.setVisibility(View.VISIBLE);
            applyFallbackVisualStyle();
            if (textureView.isAvailable() && textureView.getSurfaceTexture() != null) {
                startMediaPlayer(textureView.getSurfaceTexture(), file.getAbsolutePath());
            }
            return;
        }

        ensureGlSurfaceAttached();
        glRenderer.setVideoMode(true, videoWidth, videoHeight);
        SurfaceTexture vidTex = glRenderer.getVideoSurfaceTexture();
        if (vidTex != null) {
            startMediaPlayer(vidTex, file.getAbsolutePath());
        }
    }

    private void startMediaPlayer(SurfaceTexture surfaceTexture, String path) {
        releasePlayer();
        if (surfaceTexture == null || path == null || path.isEmpty()) return;
        try {
            videoSurface = new Surface(surfaceTexture);
            MediaPlayer mp = new MediaPlayer();
            mediaPlayer = mp;
            mp.setDataSource(path);
            mp.setSurface(videoSurface);
            mp.setLooping(true);
            float initVol = muted ? 0f : 1f;
            mp.setVolume(initVol, initVol);
            mp.setOnVideoSizeChangedListener((player, width, height) -> {
                videoWidth = width;
                videoHeight = height;
                if (glUnavailable) {
                    updateFallbackVideoTransform();
                } else {
                    glRenderer.setVideoSize(width, height);
                }
            });
            mp.setOnPreparedListener(player -> {
                try {
                    videoWidth = player.getVideoWidth();
                    videoHeight = player.getVideoHeight();
                    if (glUnavailable) {
                        updateFallbackVideoTransform();
                    } else {
                        glRenderer.setVideoSize(videoWidth, videoHeight);
                    }
                    float vol = muted ? 0f : 1f;
                    player.setVolume(vol, vol);
                    player.setLooping(true);
                    if (hostResumed) {
                        player.start();
                    }
                } catch (Throwable ignored) {
                }
            });
            mp.setOnCompletionListener(player -> {
                try {
                    player.seekTo(0);
                    if (hostResumed) {
                        player.start();
                    }
                } catch (Throwable ignored) {
                }
            });
            mp.setOnErrorListener((player, what, extra) -> {
                Log.w(TAG, "MediaPlayer error what=" + what + " extra=" + extra);
                return true;
            });
            mp.prepareAsync();
        } catch (Throwable t) {
            Log.w(TAG, "startMediaPlayer failed: " + t.getMessage());
            releasePlayer();
        }
    }

    private void releasePlayer() {
        if (mediaPlayer != null) {
            try {
                mediaPlayer.stop();
            } catch (Throwable ignored) {
            }
            try {
                mediaPlayer.reset();
            } catch (Throwable ignored) {
            }
            try {
                mediaPlayer.release();
            } catch (Throwable ignored) {
            }
            mediaPlayer = null;
        }
        if (videoSurface != null) {
            try {
                videoSurface.release();
            } catch (Throwable ignored) {
            }
            videoSurface = null;
        }
        videoWidth = 0;
        videoHeight = 0;
    }

    private void resumeVideoPlayer() {
        if (mediaPlayer != null) {
            try {
                applyAudioVolume();
                if (!mediaPlayer.isPlaying()) {
                    mediaPlayer.start();
                }
            } catch (Throwable ignored) {
            }
        } else if (active && isVideo && !activeFilePath.isEmpty()) {
            SurfaceTexture targetTex = glUnavailable
                    ? (textureView.isAvailable() ? textureView.getSurfaceTexture() : null)
                    : glRenderer.getVideoSurfaceTexture();
            if (targetTex != null) {
                startMediaPlayer(targetTex, activeFilePath);
            }
        }
    }

    private void updateFallbackVideoTransform() {
        if (!glUnavailable) return;
        int vw = textureView.getWidth();
        int vh = textureView.getHeight();
        if (vw <= 0 || vh <= 0 || videoWidth <= 0 || videoHeight <= 0) {
            return;
        }
        float viewRatio = (float) vw / (float) vh;
        float videoRatio = (float) videoWidth / (float) videoHeight;
        float scaleX = 1f;
        float scaleY = 1f;
        if (videoRatio > viewRatio) {
            scaleX = videoRatio / viewRatio;
        } else {
            scaleY = viewRatio / videoRatio;
        }
        float extraScale = blurDp > 0.1f ? (1f + blurDp * 0.008f) : 1f;
        scaleX *= extraScale;
        scaleY *= extraScale;

        Matrix matrix = new Matrix();
        matrix.setScale(scaleX, scaleY, vw * 0.5f, vh * 0.5f);
        textureView.setTransform(matrix);
    }

    private void applyFallbackVisualStyle() {
        if (!glUnavailable) {
            textureView.setAlpha(1f);
            textureView.setTransform(null);
            if (Build.VERSION.SDK_INT >= 31) {
                try {
                    textureView.setRenderEffect(null);
                } catch (Throwable ignored) {
                }
            }
            return;
        }
        float scale = blurDp > 0.1f ? (1f + blurDp * 0.008f) : 1f;
        imageView.setAlpha(opacity);
        imageView.setScaleX(scale);
        imageView.setScaleY(scale);

        textureView.setAlpha(opacity);
        if (isVideo) {
            updateFallbackVideoTransform();
        }
        if (Build.VERSION.SDK_INT >= 31) {
            try {
                float d = getResources().getDisplayMetrics().density;
                float radiusPx = blurDp * Math.max(1f, d);
                if (radiusPx > 0.5f) {
                    RenderEffect effect = RenderEffect.createBlurEffect(
                            radiusPx, radiusPx, Shader.TileMode.CLAMP);
                    imageView.setRenderEffect(effect);
                    textureView.setRenderEffect(effect);
                } else {
                    imageView.setRenderEffect(null);
                    textureView.setRenderEffect(null);
                }
            } catch (Throwable ignored) {
            }
        }
    }

    public void onHostPause() {
        hostResumed = false;
        mainHandler.removeCallbacks(animTick);
        glRenderer.setHostResumed(false);
        if (mediaPlayer != null) {
            try {
                if (mediaPlayer.isPlaying()) {
                    mediaPlayer.pause();
                }
            } catch (Throwable ignored) {
            }
        }
    }

    public void onHostResume() {
        hostResumed = true;
        glRenderer.setHostResumed(true);
        if (active && isVideo) {
            resumeVideoPlayer();
        } else if (active && !isVideo && activeAnimDrawable != null && !glUnavailable) {
            mainHandler.removeCallbacks(animTick);
            mainHandler.postDelayed(animTick, 42L);
        }
    }

    public void onHostDestroy() {
        hostResumed = false;
        stopAnimDrawable();
        releasePlayer();
        glRenderer.detachOutputSurface();
    }

    @Override
    protected void onSizeChanged(int w, int h, int oldw, int oldh) {
        super.onSizeChanged(w, h, oldw, oldh);
        if (glUnavailable) {
            if (isVideo) updateFallbackVideoTransform();
        } else if (w > 0 && h > 0) {
            glRenderer.setSurfaceSize(w, h);
        }
    }

    @Override
    public void onSurfaceTextureAvailable(SurfaceTexture surface, int width, int height) {
        if (glUnavailable) {
            if (active && isVideo && !activeFilePath.isEmpty()) {
                startMediaPlayer(surface, activeFilePath);
            }
            return;
        }
        if (active) {
            glRenderer.attachOutputSurface(surface, width, height);
        }
    }

    @Override
    public void onSurfaceTextureSizeChanged(SurfaceTexture surface, int width, int height) {
        if (glUnavailable) {
            if (isVideo) updateFallbackVideoTransform();
        } else {
            glRenderer.setSurfaceSize(width, height);
        }
    }

    @Override
    public boolean onSurfaceTextureDestroyed(SurfaceTexture surface) {
        releasePlayer();
        glRenderer.detachOutputSurface();
        return true;
    }

    @Override
    public void onSurfaceTextureUpdated(SurfaceTexture surface) {
    }

    @Override
    public void onVideoSurfaceTextureReady(final SurfaceTexture surfaceTexture) {
        mainHandler.post(() -> {
            if (glUnavailable || !active || !isVideo || activeFilePath.isEmpty()) return;
            startMediaPlayer(surfaceTexture, activeFilePath);
        });
    }

    @Override
    public void onGlUnavailable() {
        glUnavailable = true;
        mainHandler.post(() -> {
            Log.w(TAG, "GLES 3.0 unavailable; falling back to View-level wallpaper");
            if (glassSupportListener != null) {
                glassSupportListener.onGlassSupportChanged(false);
            }
            if (active && !activeFilePath.isEmpty()) {
                if (isVideo) {
                    showVideoFile(new File(activeFilePath));
                } else {
                    showImageFile(new File(activeFilePath));
                }
            }
        });
    }
}
