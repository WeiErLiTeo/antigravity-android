package com.agy.ui.wallpaper;

import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.SurfaceTexture;
import android.opengl.EGL14;
import android.opengl.EGLConfig;
import android.opengl.EGLContext;
import android.opengl.EGLDisplay;
import android.opengl.EGLSurface;
import android.opengl.GLES11Ext;
import android.opengl.GLES20;
import android.opengl.GLES30;
import android.opengl.GLUtils;
import android.opengl.Matrix;
import android.os.SystemClock;
import android.util.Log;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;

/**
 * OpenGL ES 3.0 QuartzCore-style Liquid Glass renderer for TextureView.
 * Renders the wallpaper (image Bitmap or hardware-decoded OES video SurfaceTexture),
 * builds a multi-level separable Gaussian mip pyramid, and draws real-time optical
 * bevel refraction, 7-tap RGB chromatic dispersion, Gaussian backdrop blur,
 * Gaussian drop shadow, and dual-side rim specular highlights behind DOM cards.
 */
public final class LiquidGlassGlRenderer implements SurfaceTexture.OnFrameAvailableListener {

    private static final String TAG = "LiquidGlassGL";
    private static final int STRIDE = 6; // cx, cy_top, hw, hh, radius, kind
    private static final int MAX_CARDS = 32;

    public interface Listener {
        void onVideoSurfaceTextureReady(SurfaceTexture surfaceTexture);
        void onGlUnavailable();
    }

    private final Listener listener;
    private final Object lock = new Object();

    private SurfaceTexture outputSurface;
    private int viewW = 0;
    private int viewH = 0;
    private float density = 3.0f;

    private Thread thread;
    private boolean running = false;
    private boolean surfaceDirty = false;
    private boolean sizeDirty = false;
    private boolean backdropDirty = true;
    private boolean drawDirty = true;
    private boolean videoFrameAvailable = false;
    private boolean hostResumed = true;
    private volatile boolean glReady = false;

    // Media state
    private boolean isVideo = false;
    private Bitmap pendingBitmap = null;
    private boolean bitmapDirty = false;
    private int mediaW = 0;
    private int mediaH = 0;
    private float wallpaperOpacity = 0.35f;
    private float wallpaperBlurDp = 0f;
    private int baseBgColor = 0xFF101010;
    private boolean darkTheme = true;

    // Liquid glass parameters
    private String preset = "clear"; // clear | regular | dark | prism
    private float glassRefractDp = 38f;
    private float glassBlurDp = 2.8f;

    // Synchronized glass rects (in CSS pixels relative to top-left of WebView)
    private float[] glassRects = new float[0];
    private int glassRectCount = 0;
    private float cssViewportW = 0f;
    private float clipTopCss = -1f;
    private float clipBottomCss = -1f;

    // GL objects (only touched on GL thread)
    private EGLDisplay eglDisplay = EGL14.EGL_NO_DISPLAY;
    private EGLContext eglContext = EGL14.EGL_NO_CONTEXT;
    private EGLSurface eglSurface = EGL14.EGL_NO_SURFACE;
    private EGLConfig eglConfig;

    private int vao = 0;
    private int oesTex = 0;
    private int imgTex = 0;
    private int backdropTex = 0;
    private int tempBlurTex = 0;
    private int blurFbo = 0;
    private int backdropFbo = 0;
    private int backdropW = 0;
    private int backdropH = 0;
    private int mipLevels = 1;
    private boolean hasUploadedImage = false;
    private SurfaceTexture videoSurfaceTex;
    private final float[] stMatrix = new float[16];

    private int progBackdrop = 0;
    private int progBlur = 0;
    private int progBg = 0;
    private int progGlass = 0;

    // Uniform locations
    private int uBdUseOes, uBdOesTex, uBdImgTex, uBdTexMat, uBdCoverScale, uBdBaseCol, uBdOpacity;
    private int uBlSrc, uBlDir, uBlSrcLod;
    private int uBgTex, uBgBlurLod;
    private int uGlBackdrop, uGlBackdropTexel, uGlRes, uGlDpr, uGlRect, uGlRadius, uGlPad, uGlKind, uGlClipY;
    private int uGlInnerRefAmt, uGlInnerRefH, uGlOuterRefAmt, uGlOuterRefH;
    private int uGlRefThresh0, uGlRefThresh1, uGlRefOp;
    private int uGlBlurRad, uGlBleedAmt, uGlBleedH, uGlBleedBlur, uGlBleedOp, uGlBleedDark;
    private int uGlAberrAmt, uGlAberrH, uGlAberrOff, uGlAberrDir;
    private int uGlFaceOp, uGlFaceLuma, uGlFaceCm0, uGlFaceCm1, uGlFaceCm2;
    private int uGlBleedCm0, uGlBleedCm1, uGlBleedCm2;
    private int uGlBlurFillEn, uGlBlurFillRad, uGlBlurFillLight, uGlBlurFillDark, uGlBlurFillNorm;
    private int uGlKeyDir, uGlKeyH, uGlKeySpread, uGlKeyAmt, uGlKeyOff, uGlKeyBias, uGlKeyCorr;
    private int uGlShOff, uGlShRad, uGlShOp, uGlRingW, uGlRingRad, uGlRingOp, uGlRingOff;

    public LiquidGlassGlRenderer(Listener listener, float density) {
        this.listener = listener;
        this.density = Math.max(1f, density);
        Matrix.setIdentityM(stMatrix, 0);
    }

    public boolean isGlReady() {
        return glReady;
    }

    public SurfaceTexture getVideoSurfaceTexture() {
        synchronized (lock) {
            return videoSurfaceTex;
        }
    }

    public void attachOutputSurface(SurfaceTexture surface, int width, int height) {
        synchronized (lock) {
            this.outputSurface = surface;
            this.viewW = Math.max(1, width);
            this.viewH = Math.max(1, height);
            this.surfaceDirty = true;
            this.sizeDirty = true;
            this.backdropDirty = true;
            this.drawDirty = true;
            if (!running) {
                running = true;
                thread = new Thread(this::glLoop, "LiquidGlassGL");
                thread.setPriority(Thread.MAX_PRIORITY - 1);
                thread.start();
            }
            lock.notifyAll();
        }
    }

    public void setSurfaceSize(int width, int height) {
        synchronized (lock) {
            if (width <= 0 || height <= 0) return;
            if (this.viewW != width || this.viewH != height) {
                this.viewW = width;
                this.viewH = height;
                this.sizeDirty = true;
                this.backdropDirty = true;
                this.drawDirty = true;
                lock.notifyAll();
            }
        }
    }

    public void detachOutputSurface() {
        Thread joinTarget = null;
        synchronized (lock) {
            running = false;
            outputSurface = null;
            glReady = false;
            joinTarget = thread;
            thread = null;
            lock.notifyAll();
        }
        if (joinTarget != null && joinTarget != Thread.currentThread()) {
            try {
                joinTarget.join(400);
            } catch (InterruptedException ignored) {
            }
        }
    }

    public void setHostResumed(boolean resumed) {
        synchronized (lock) {
            this.hostResumed = resumed;
            if (resumed) {
                this.drawDirty = true;
                lock.notifyAll();
            }
        }
    }

    public void setBaseBackgroundColor(int color) {
        synchronized (lock) {
            if (this.baseBgColor != color) {
                this.baseBgColor = color;
                double luma = (0.2126 * Color.red(color) + 0.7152 * Color.green(color) + 0.0722 * Color.blue(color)) / 255.0;
                this.darkTheme = luma < 0.52;
                this.backdropDirty = true;
                this.drawDirty = true;
                lock.notifyAll();
            }
        }
    }

    public void setWallpaperStyle(float opacity, float blurDp) {
        synchronized (lock) {
            boolean opChanged = Math.abs(this.wallpaperOpacity - opacity) > 0.002f;
            boolean blChanged = Math.abs(this.wallpaperBlurDp - blurDp) > 0.02f;
            if (opChanged || blChanged) {
                this.wallpaperOpacity = opacity;
                this.wallpaperBlurDp = blurDp;
                if (opChanged) this.backdropDirty = true;
                this.drawDirty = true;
                lock.notifyAll();
            }
        }
    }

    public void setLiquidGlassStyle(String presetName, float refractDp, float blurDp) {
        synchronized (lock) {
            String p = (presetName == null || presetName.isEmpty()) ? "clear" : presetName;
            this.preset = p;
            this.glassRefractDp = Math.max(0f, Math.min(80f, refractDp));
            this.glassBlurDp = Math.max(0f, Math.min(20f, blurDp));
            this.drawDirty = true;
            lock.notifyAll();
        }
    }

    public void setVideoMode(boolean video, int vw, int vh) {
        synchronized (lock) {
            boolean modeChanged = (this.isVideo != video);
            this.isVideo = video;
            if (vw > 0 && vh > 0) {
                this.mediaW = vw;
                this.mediaH = vh;
            }
            if (modeChanged) {
                this.sizeDirty = true;
            }
            this.backdropDirty = true;
            this.drawDirty = true;
            lock.notifyAll();
        }
    }

    public void setVideoSize(int vw, int vh) {
        synchronized (lock) {
            if (vw > 0 && vh > 0 && (this.mediaW != vw || this.mediaH != vh)) {
                this.mediaW = vw;
                this.mediaH = vh;
                this.backdropDirty = true;
                this.drawDirty = true;
                lock.notifyAll();
            }
        }
    }

    public void setImageBitmap(Bitmap bmp) {
        synchronized (lock) {
            this.isVideo = false;
            this.pendingBitmap = bmp;
            this.bitmapDirty = true;
            if (bmp != null) {
                this.mediaW = bmp.getWidth();
                this.mediaH = bmp.getHeight();
            }
            this.sizeDirty = true;
            this.backdropDirty = true;
            this.drawDirty = true;
            lock.notifyAll();
        }
    }

    public void clearMedia() {
        synchronized (lock) {
            this.isVideo = false;
            this.pendingBitmap = null;
            this.bitmapDirty = false;
            this.hasUploadedImage = false;
            this.glassRectCount = 0;
            this.backdropDirty = true;
            this.drawDirty = true;
            lock.notifyAll();
        }
    }

    public void setGlassRects(float[] packed, int count, float cssVw, float clipTop, float clipBottom) {
        synchronized (lock) {
            int clamped = Math.max(0, Math.min(MAX_CARDS, count));
            int needed = clamped * STRIDE;
            if (packed == null || packed.length < needed) {
                clamped = 0;
            }
            if (clamped == 0 && this.glassRectCount == 0) {
                return;
            }
            if (clamped > 0) {
                if (this.glassRects.length < needed) {
                    this.glassRects = new float[needed];
                }
                System.arraycopy(packed, 0, this.glassRects, 0, needed);
            }
            this.glassRectCount = clamped;
            if (cssVw > 10f) {
                this.cssViewportW = cssVw;
            }
            this.clipTopCss = clipTop;
            this.clipBottomCss = clipBottom;
            this.drawDirty = true;
            lock.notifyAll();
        }
    }

    @Override
    public void onFrameAvailable(SurfaceTexture surfaceTexture) {
        synchronized (lock) {
            this.videoFrameAvailable = true;
            this.backdropDirty = true;
            this.drawDirty = true;
            lock.notifyAll();
        }
    }

    private void glLoop() {
        if (!initEgl()) {
            glReady = false;
            if (listener != null) listener.onGlUnavailable();
            releaseGl();
            return;
        }
        try {
            initShadersAndResources();
            glReady = true;
        } catch (Throwable t) {
            Log.e(TAG, "initShaders failed: " + t.getMessage());
            glReady = false;
            if (listener != null) listener.onGlUnavailable();
            releaseGl();
            return;
        }

        final SurfaceTexture readyVidTex = this.videoSurfaceTex;
        if (readyVidTex != null && listener != null) {
            listener.onVideoSurfaceTextureReady(readyVidTex);
        }

        float[] localRects = new float[MAX_CARDS * STRIDE];
        while (true) {
            SurfaceTexture pendingOut = null;
            boolean doSurfaceRecreate = false;
            boolean doSizeRebuild = false;
            boolean doBitmapUpload = false;
            Bitmap bmpToUpload = null;
            boolean doVideoUpdate = false;
            boolean doBackdrop = false;
            boolean doDraw = false;
            int w, h;
            boolean vidMode;
            int mw, mh;
            float wpOp, wpBl;
            int bgCol;
            boolean isDark;
            String curPreset;
            float refDp, glBlDp;
            int count;
            float cssVw;
            float cTopCss, cBotCss;

            synchronized (lock) {
                while (running && (!hostResumed || (!surfaceDirty && !sizeDirty && !bitmapDirty && !videoFrameAvailable && !backdropDirty && !drawDirty))) {
                    try {
                        lock.wait();
                    } catch (InterruptedException ignored) {
                    }
                }
                if (!running) break;

                doSurfaceRecreate = surfaceDirty;
                pendingOut = outputSurface;
                surfaceDirty = false;

                doSizeRebuild = sizeDirty;
                sizeDirty = false;

                doBitmapUpload = bitmapDirty;
                bmpToUpload = pendingBitmap;
                bitmapDirty = false;
                pendingBitmap = null;

                doVideoUpdate = videoFrameAvailable;
                videoFrameAvailable = false;

                doBackdrop = backdropDirty || doBitmapUpload || doVideoUpdate || doSizeRebuild;
                backdropDirty = false;

                doDraw = drawDirty || doBackdrop;
                drawDirty = false;

                w = viewW;
                h = viewH;
                vidMode = isVideo;
                mw = mediaW;
                mh = mediaH;
                wpOp = wallpaperOpacity;
                wpBl = wallpaperBlurDp;
                bgCol = baseBgColor;
                isDark = darkTheme;
                curPreset = preset;
                refDp = glassRefractDp;
                glBlDp = glassBlurDp;
                count = glassRectCount;
                cssVw = cssViewportW;
                cTopCss = clipTopCss;
                cBotCss = clipBottomCss;
                if (count > 0) {
                    System.arraycopy(glassRects, 0, localRects, 0, count * STRIDE);
                }
            }

            if (doSurfaceRecreate && pendingOut != null) {
                if (!recreateWindowSurface(pendingOut)) {
                    break;
                }
            }
            if (eglSurface == EGL14.EGL_NO_SURFACE || w <= 0 || h <= 0) {
                if (doBitmapUpload && bmpToUpload != null) {
                    synchronized (lock) {
                        if (pendingBitmap == null) {
                            pendingBitmap = bmpToUpload;
                            bitmapDirty = true;
                        }
                    }
                }
                continue;
            }

            if (doBitmapUpload && bmpToUpload != null && !bmpToUpload.isRecycled()) {
                uploadBitmapTexture(bmpToUpload);
            }
            if (doVideoUpdate && videoSurfaceTex != null) {
                try {
                    videoSurfaceTex.updateTexImage();
                    videoSurfaceTex.getTransformMatrix(stMatrix);
                } catch (Throwable ignored) {
                }
            }
            if (doSizeRebuild || backdropTex == 0) {
                ensureBackdropFbos(w, h, vidMode);
                doBackdrop = true;
                doDraw = true;
            }
            if (doBackdrop) {
                renderBackdropAndPyramid(w, h, vidMode, mw, mh, wpOp, bgCol);
            }
            if (doDraw) {
                renderScene(w, h, wpBl, isDark, curPreset, refDp, glBlDp, localRects, count, cssVw, cTopCss, cBotCss);
                EGL14.eglSwapBuffers(eglDisplay, eglSurface);
            }
        }
        releaseGl();
    }

    private boolean initEgl() {
        eglDisplay = EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY);
        if (eglDisplay == EGL14.EGL_NO_DISPLAY) return false;
        int[] vers = new int[2];
        if (!EGL14.eglInitialize(eglDisplay, vers, 0, vers, 1)) return false;

        int[] cfgAttribs = {
                EGL14.EGL_RENDERABLE_TYPE, EGL14.EGL_OPENGL_ES2_BIT,
                EGL14.EGL_SURFACE_TYPE, EGL14.EGL_WINDOW_BIT,
                EGL14.EGL_RED_SIZE, 8,
                EGL14.EGL_GREEN_SIZE, 8,
                EGL14.EGL_BLUE_SIZE, 8,
                EGL14.EGL_ALPHA_SIZE, 8,
                EGL14.EGL_DEPTH_SIZE, 0,
                EGL14.EGL_STENCIL_SIZE, 0,
                EGL14.EGL_NONE
        };
        EGLConfig[] configs = new EGLConfig[1];
        int[] numCfg = new int[1];
        if (!EGL14.eglChooseConfig(eglDisplay, cfgAttribs, 0, configs, 0, 1, numCfg, 0) || numCfg[0] <= 0) {
            return false;
        }
        eglConfig = configs[0];
        int[] ctxAttribs = {EGL14.EGL_CONTEXT_CLIENT_VERSION, 3, EGL14.EGL_NONE};
        eglContext = EGL14.eglCreateContext(eglDisplay, eglConfig, EGL14.EGL_NO_CONTEXT, ctxAttribs, 0);
        if (eglContext == null || eglContext == EGL14.EGL_NO_CONTEXT) {
            return false;
        }
        SurfaceTexture out;
        synchronized (lock) {
            out = outputSurface;
            surfaceDirty = false;
        }
        if (out != null && !recreateWindowSurface(out)) {
            return false;
        }
        return true;
    }

    private boolean recreateWindowSurface(SurfaceTexture out) {
        if (eglDisplay == EGL14.EGL_NO_DISPLAY || eglConfig == null) return false;
        if (eglSurface != EGL14.EGL_NO_SURFACE) {
            EGL14.eglMakeCurrent(eglDisplay, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_CONTEXT);
            EGL14.eglDestroySurface(eglDisplay, eglSurface);
            eglSurface = EGL14.EGL_NO_SURFACE;
        }
        int[] surfAttribs = {EGL14.EGL_NONE};
        eglSurface = EGL14.eglCreateWindowSurface(eglDisplay, eglConfig, out, surfAttribs, 0);
        if (eglSurface == null || eglSurface == EGL14.EGL_NO_SURFACE) return false;
        return EGL14.eglMakeCurrent(eglDisplay, eglSurface, eglSurface, eglContext);
    }

    private void initShadersAndResources() {
        int[] vaos = new int[1];
        GLES30.glGenVertexArrays(1, vaos, 0);
        vao = vaos[0];
        GLES30.glBindVertexArray(vao);

        int[] texs = new int[2];
        GLES30.glGenTextures(2, texs, 0);
        oesTex = texs[0];
        imgTex = texs[1];

        GLES30.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, oesTex);
        GLES30.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES30.GL_TEXTURE_MIN_FILTER, GLES30.GL_LINEAR);
        GLES30.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES30.GL_TEXTURE_MAG_FILTER, GLES30.GL_LINEAR);
        GLES30.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES30.GL_TEXTURE_WRAP_S, GLES30.GL_CLAMP_TO_EDGE);
        GLES30.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES30.GL_TEXTURE_WRAP_T, GLES30.GL_CLAMP_TO_EDGE);

        videoSurfaceTex = new SurfaceTexture(oesTex);
        videoSurfaceTex.setOnFrameAvailableListener(this);

        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, imgTex);
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_MIN_FILTER, GLES30.GL_LINEAR);
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_MAG_FILTER, GLES30.GL_LINEAR);
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_WRAP_S, GLES30.GL_CLAMP_TO_EDGE);
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_WRAP_T, GLES30.GL_CLAMP_TO_EDGE);
        // 1x1 dummy pixel
        ByteBuffer px = ByteBuffer.allocateDirect(4).order(ByteOrder.nativeOrder());
        px.put(new byte[]{16, 16, 20, (byte) 255}).position(0);
        GLES30.glTexImage2D(GLES30.GL_TEXTURE_2D, 0, GLES30.GL_RGBA8, 1, 1, 0, GLES30.GL_RGBA, GLES30.GL_UNSIGNED_BYTE, px);

        int[] fbos = new int[2];
        GLES30.glGenFramebuffers(2, fbos, 0);
        backdropFbo = fbos[0];
        blurFbo = fbos[1];

        progBackdrop = linkProgram(VS_FULL, FS_BACKDROP);
        uBdUseOes = GLES30.glGetUniformLocation(progBackdrop, "uUseOes");
        uBdOesTex = GLES30.glGetUniformLocation(progBackdrop, "uOesTex");
        uBdImgTex = GLES30.glGetUniformLocation(progBackdrop, "uImgTex");
        uBdTexMat = GLES30.glGetUniformLocation(progBackdrop, "uTexMat");
        uBdCoverScale = GLES30.glGetUniformLocation(progBackdrop, "uCoverScale");
        uBdBaseCol = GLES30.glGetUniformLocation(progBackdrop, "uBaseCol");
        uBdOpacity = GLES30.glGetUniformLocation(progBackdrop, "uOpacity");

        progBlur = linkProgram(VS_FULL, FS_BLUR);
        uBlSrc = GLES30.glGetUniformLocation(progBlur, "uSrc");
        uBlDir = GLES30.glGetUniformLocation(progBlur, "uDir");
        uBlSrcLod = GLES30.glGetUniformLocation(progBlur, "uSrcLod");

        progBg = linkProgram(VS_FULL, FS_BG);
        uBgTex = GLES30.glGetUniformLocation(progBg, "uTex");
        uBgBlurLod = GLES30.glGetUniformLocation(progBg, "uBlurLod");

        progGlass = linkProgram(VS_QUAD, FS_GLASS);
        uGlBackdrop = GLES30.glGetUniformLocation(progGlass, "uBackdrop");
        uGlBackdropTexel = GLES30.glGetUniformLocation(progGlass, "uBackdropTexel");
        uGlRes = GLES30.glGetUniformLocation(progGlass, "uResolution");
        uGlDpr = GLES30.glGetUniformLocation(progGlass, "uDpr");
        uGlRect = GLES30.glGetUniformLocation(progGlass, "uRect");
        uGlRadius = GLES30.glGetUniformLocation(progGlass, "uCornerRadius");
        uGlPad = GLES30.glGetUniformLocation(progGlass, "uPad");
        uGlKind = GLES30.glGetUniformLocation(progGlass, "uKind");
        uGlClipY = GLES30.glGetUniformLocation(progGlass, "uClipY");

        uGlInnerRefAmt = GLES30.glGetUniformLocation(progGlass, "uInnerRefractionAmount");
        uGlInnerRefH = GLES30.glGetUniformLocation(progGlass, "uInnerRefractionHeight");
        uGlOuterRefAmt = GLES30.glGetUniformLocation(progGlass, "uOuterRefractionAmount");
        uGlOuterRefH = GLES30.glGetUniformLocation(progGlass, "uOuterRefractionHeight");
        uGlRefThresh0 = GLES30.glGetUniformLocation(progGlass, "uRefractionThreshold0");
        uGlRefThresh1 = GLES30.glGetUniformLocation(progGlass, "uRefractionThreshold1");
        uGlRefOp = GLES30.glGetUniformLocation(progGlass, "uRefractionOpacity");

        uGlBlurRad = GLES30.glGetUniformLocation(progGlass, "uBlurRadius");
        uGlBleedAmt = GLES30.glGetUniformLocation(progGlass, "uEdgeBleedAmount");
        uGlBleedH = GLES30.glGetUniformLocation(progGlass, "uEdgeBleedHeight");
        uGlBleedBlur = GLES30.glGetUniformLocation(progGlass, "uEdgeBleedBlur");
        uGlBleedOp = GLES30.glGetUniformLocation(progGlass, "uEdgeBleedOpacity");
        uGlBleedDark = GLES30.glGetUniformLocation(progGlass, "uBleedDarken");

        uGlAberrAmt = GLES30.glGetUniformLocation(progGlass, "uAberrationAmount");
        uGlAberrH = GLES30.glGetUniformLocation(progGlass, "uAberrationHeight");
        uGlAberrOff = GLES30.glGetUniformLocation(progGlass, "uAberrationOffset");
        uGlAberrDir = GLES30.glGetUniformLocation(progGlass, "uAberrationDir");

        uGlFaceOp = GLES30.glGetUniformLocation(progGlass, "uFaceOpacity");
        uGlFaceLuma = GLES30.glGetUniformLocation(progGlass, "uFaceMaxLumaComp");
        uGlFaceCm0 = GLES30.glGetUniformLocation(progGlass, "uFaceCm0");
        uGlFaceCm1 = GLES30.glGetUniformLocation(progGlass, "uFaceCm1");
        uGlFaceCm2 = GLES30.glGetUniformLocation(progGlass, "uFaceCm2");
        uGlBleedCm0 = GLES30.glGetUniformLocation(progGlass, "uBleedCm0");
        uGlBleedCm1 = GLES30.glGetUniformLocation(progGlass, "uBleedCm1");
        uGlBleedCm2 = GLES30.glGetUniformLocation(progGlass, "uBleedCm2");

        uGlBlurFillEn = GLES30.glGetUniformLocation(progGlass, "uBlurFillEnabled");
        uGlBlurFillRad = GLES30.glGetUniformLocation(progGlass, "uBlurFillRadius");
        uGlBlurFillLight = GLES30.glGetUniformLocation(progGlass, "uBlurFillLighten");
        uGlBlurFillDark = GLES30.glGetUniformLocation(progGlass, "uBlurFillDarken");
        uGlBlurFillNorm = GLES30.glGetUniformLocation(progGlass, "uBlurFillNormal");

        uGlKeyDir = GLES30.glGetUniformLocation(progGlass, "uKeyFillDir");
        uGlKeyH = GLES30.glGetUniformLocation(progGlass, "uKeyFillHeight");
        uGlKeySpread = GLES30.glGetUniformLocation(progGlass, "uKeyFillSpread");
        uGlKeyAmt = GLES30.glGetUniformLocation(progGlass, "uKeyFillAmount");
        uGlKeyOff = GLES30.glGetUniformLocation(progGlass, "uKeyFillEffectOffset");
        uGlKeyBias = GLES30.glGetUniformLocation(progGlass, "uKeyFillColorBias");
        uGlKeyCorr = GLES30.glGetUniformLocation(progGlass, "uWantsHighlightBiasCorrection");

        uGlShOff = GLES30.glGetUniformLocation(progGlass, "uShadowOffset");
        uGlShRad = GLES30.glGetUniformLocation(progGlass, "uShadowRadius");
        uGlShOp = GLES30.glGetUniformLocation(progGlass, "uShadowOpacity");
        uGlRingW = GLES30.glGetUniformLocation(progGlass, "uRingShadowStrokeWidth");
        uGlRingRad = GLES30.glGetUniformLocation(progGlass, "uRingShadowRadius");
        uGlRingOp = GLES30.glGetUniformLocation(progGlass, "uRingShadowOpacity");
        uGlRingOff = GLES30.glGetUniformLocation(progGlass, "uRingShadowOffset");
    }

    private void uploadBitmapTexture(Bitmap bmp) {
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, imgTex);
        GLUtils.texImage2D(GLES30.GL_TEXTURE_2D, 0, bmp, 0);
        hasUploadedImage = true;
    }

    private void ensureBackdropFbos(int vw, int vh, boolean vidMode) {
        int maxW = vidMode ? 800 : 1080;
        int targetW = Math.max(64, Math.min(vw, maxW));
        int targetH = Math.max(64, Math.round(targetW * ((float) vh / Math.max(1f, vw))));
        if (targetW == backdropW && targetH == backdropH && backdropTex != 0) {
            return;
        }
        backdropW = targetW;
        backdropH = targetH;
        mipLevels = Math.min(7, Math.max(1, (int) Math.floor(Math.log(Math.max(backdropW, backdropH)) / Math.log(2.0)) + 1));

        if (backdropTex != 0) {
            GLES30.glDeleteTextures(2, new int[]{backdropTex, tempBlurTex}, 0);
        }
        int[] texs = new int[2];
        GLES30.glGenTextures(2, texs, 0);
        backdropTex = texs[0];
        tempBlurTex = texs[1];

        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, backdropTex);
        GLES30.glTexStorage2D(GLES30.GL_TEXTURE_2D, mipLevels, GLES30.GL_RGBA8, backdropW, backdropH);
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_BASE_LEVEL, 0);
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_MAX_LEVEL, mipLevels - 1);
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_MIN_FILTER, GLES30.GL_LINEAR_MIPMAP_LINEAR);
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_MAG_FILTER, GLES30.GL_LINEAR);
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_WRAP_S, GLES30.GL_CLAMP_TO_EDGE);
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_WRAP_T, GLES30.GL_CLAMP_TO_EDGE);

        int tw = Math.max(1, backdropW >> 1);
        int th = Math.max(1, backdropH >> 1);
        int tempLevels = Math.max(1, mipLevels - 1);
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, tempBlurTex);
        GLES30.glTexStorage2D(GLES30.GL_TEXTURE_2D, tempLevels, GLES30.GL_RGBA8, tw, th);
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_BASE_LEVEL, 0);
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_MAX_LEVEL, tempLevels - 1);
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_MIN_FILTER, GLES30.GL_LINEAR_MIPMAP_NEAREST);
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_MAG_FILTER, GLES30.GL_LINEAR);
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_WRAP_S, GLES30.GL_CLAMP_TO_EDGE);
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_WRAP_T, GLES30.GL_CLAMP_TO_EDGE);
    }

    private void renderBackdropAndPyramid(int vw, int vh, boolean vidMode, int mw, int mh, float wpOp, int bgCol) {
        GLES30.glDisable(GLES30.GL_BLEND);
        GLES30.glBindFramebuffer(GLES30.GL_FRAMEBUFFER, backdropFbo);
        GLES30.glFramebufferTexture2D(GLES30.GL_FRAMEBUFFER, GLES30.GL_COLOR_ATTACHMENT0, GLES30.GL_TEXTURE_2D, backdropTex, 0);
        GLES30.glViewport(0, 0, backdropW, backdropH);

        float r = Color.red(bgCol) / 255f;
        float g = Color.green(bgCol) / 255f;
        float b = Color.blue(bgCol) / 255f;

        float sx = 1f;
        float sy = 1f;
        if (mw > 0 && mh > 0 && vw > 0 && vh > 0) {
            float viewRatio = (float) vw / (float) vh;
            float mediaRatio = (float) mw / (float) mh;
            if (mediaRatio > viewRatio) {
                sx = viewRatio / mediaRatio;
            } else {
                sy = mediaRatio / viewRatio;
            }
        }
        boolean drawMedia = vidMode || hasUploadedImage;

        GLES30.glUseProgram(progBackdrop);
        GLES30.glActiveTexture(GLES30.GL_TEXTURE0);
        GLES30.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, oesTex);
        GLES30.glUniform1i(uBdOesTex, 0);

        GLES30.glActiveTexture(GLES30.GL_TEXTURE1);
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, imgTex);
        GLES30.glUniform1i(uBdImgTex, 1);

        GLES30.glUniform1i(uBdUseOes, vidMode ? 1 : 0);
        GLES30.glUniformMatrix4fv(uBdTexMat, 1, false, stMatrix, 0);
        GLES30.glUniform2f(uBdCoverScale, sx, sy);
        GLES30.glUniform3f(uBdBaseCol, r, g, b);
        GLES30.glUniform1f(uBdOpacity, drawMedia ? wpOp : 0f);
        GLES30.glDrawArrays(GLES30.GL_TRIANGLES, 0, 3);

        // Separable 5-tap Gaussian mip pyramid (exact match to reference WebGL2 shader)
        GLES30.glUseProgram(progBlur);
        GLES30.glBindFramebuffer(GLES30.GL_FRAMEBUFFER, blurFbo);
        GLES30.glActiveTexture(GLES30.GL_TEXTURE0);
        GLES30.glUniform1i(uBlSrc, 0);

        int pw = backdropW;
        int ph = backdropH;
        for (int level = 1; level < mipLevels; level++) {
            int mwLvl = Math.max(1, pw >> 1);
            int mhLvl = Math.max(1, ph >> 1);

            // Horizontal pass: backdropTex[level - 1] -> tempBlurTex[level - 1]
            GLES30.glFramebufferTexture2D(GLES30.GL_FRAMEBUFFER, GLES30.GL_COLOR_ATTACHMENT0, GLES30.GL_TEXTURE_2D, tempBlurTex, level - 1);
            GLES30.glViewport(0, 0, mwLvl, mhLvl);
            GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, backdropTex);
            GLES30.glUniform1f(uBlSrcLod, (float) (level - 1));
            GLES30.glUniform2f(uBlDir, 1.0f / pw, 0.0f);
            GLES30.glDrawArrays(GLES30.GL_TRIANGLES, 0, 3);

            // Vertical pass: tempBlurTex[level - 1] -> backdropTex[level]
            GLES30.glFramebufferTexture2D(GLES30.GL_FRAMEBUFFER, GLES30.GL_COLOR_ATTACHMENT0, GLES30.GL_TEXTURE_2D, backdropTex, level);
            GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, tempBlurTex);
            GLES30.glUniform1f(uBlSrcLod, (float) (level - 1));
            GLES30.glUniform2f(uBlDir, 0.0f, 1.0f / mhLvl);
            GLES30.glDrawArrays(GLES30.GL_TRIANGLES, 0, 3);

            pw = mwLvl;
            ph = mhLvl;
        }
    }

    private void renderScene(int vw, int vh, float wpBlurDp, boolean isDark, String presetName,
                             float refractDp, float glBlurDp, float[] rects, int count, float cssVw,
                             float cTopCss, float cBotCss) {
        GLES30.glBindFramebuffer(GLES30.GL_FRAMEBUFFER, 0);
        GLES30.glViewport(0, 0, vw, vh);

        // 1. Full-screen backdrop (optionally smoothed with user's wallpaper blur slider)
        GLES30.glDisable(GLES30.GL_BLEND);
        GLES30.glUseProgram(progBg);
        GLES30.glActiveTexture(GLES30.GL_TEXTURE0);
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, backdropTex);
        GLES30.glUniform1i(uBgTex, 0);
        float wpBlurPx = wpBlurDp * density * ((float) backdropW / Math.max(1f, vw));
        float bgLod = wpBlurPx <= 0.05f ? 0f : (float) Math.max(0.0, Math.log(Math.max(wpBlurPx < 2f ? wpBlurPx * 0.5f + 1f : wpBlurPx, 1f)) / Math.log(2.0));
        GLES30.glUniform1f(uBgBlurLod, Math.min(bgLod, (float) (mipLevels - 1)));
        GLES30.glDrawArrays(GLES30.GL_TRIANGLES, 0, 3);

        if (count <= 0) return;

        // 2. Render each visible DOM card with real QuartzCore Liquid Glass shader
        GLES30.glEnable(GLES30.GL_BLEND);
        GLES30.glBlendFunc(GLES30.GL_ONE, GLES30.GL_ONE_MINUS_SRC_ALPHA);
        GLES30.glUseProgram(progGlass);
        GLES30.glActiveTexture(GLES30.GL_TEXTURE0);
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, backdropTex);
        GLES30.glUniform1i(uGlBackdrop, 0);

        float scale = cssVw > 10f ? ((float) vw / cssVw) : density;
        GLES30.glUniform2f(uGlBackdropTexel, 1.0f / Math.max(1, backdropW), 1.0f / Math.max(1, backdropH));
        GLES30.glUniform2f(uGlRes, (float) vw, (float) vh);
        GLES30.glUniform1f(uGlDpr, scale);

        // Preset parameters (inspired directly by Apple Liquid Glass WebGL2 presets)
        float faceOp, faceLuma, blurFillEn, blurFillLight, blurFillDark, blurFillNorm, edgeBleedOp, shadowOp, ringShadowOp, rim;
        float[] fCm0, fCm1, fCm2, bCm0, bCm1, bCm2;
        float aberrDp = refractDp * 0.34f;
        float heightDp = Math.max(14f, refractDp * 0.78f);

        if ("prism".equals(presetName)) {
            rim = 1.15f;
            aberrDp = Math.max(18f, refractDp * 0.62f);
            faceOp = isDark ? 0.14f : 0.10f;
            faceLuma = 0.12f;
            fCm0 = new float[]{1.10f, 0f, 0f, isDark ? 0.04f : 0.06f};
            fCm1 = new float[]{0f, 1.08f, 0f, isDark ? 0.04f : 0.06f};
            fCm2 = new float[]{0f, 0f, 1.14f, isDark ? 0.06f : 0.08f};
            bCm0 = new float[]{1.20f, 0f, 0f, 0.06f};
            bCm1 = new float[]{0f, 1.16f, 0f, 0.06f};
            bCm2 = new float[]{0f, 0f, 1.24f, 0.08f};
            blurFillEn = glBlurDp > 0.25f ? 1f : 0f;
            blurFillLight = 0.08f; blurFillDark = 0.0f; blurFillNorm = 0.05f;
            edgeBleedOp = 0.36f; shadowOp = 0.28f; ringShadowOp = 0.20f;
        } else if ("dark".equals(presetName)) {
            rim = 0.78f;
            faceOp = 0.42f;
            faceLuma = 0.26f;
            fCm0 = new float[]{0.76f, 0f, 0f, 0.03f};
            fCm1 = new float[]{0f, 0.76f, 0f, 0.035f};
            fCm2 = new float[]{0f, 0f, 0.82f, 0.05f};
            bCm0 = new float[]{0.90f, 0f, 0f, 0.04f};
            bCm1 = new float[]{0f, 0.90f, 0f, 0.05f};
            bCm2 = new float[]{0f, 0f, 0.96f, 0.07f};
            blurFillEn = glBlurDp > 0.25f ? 1f : 0f;
            blurFillLight = 0.06f; blurFillDark = 0.22f; blurFillNorm = 0.14f;
            edgeBleedOp = 0.26f; shadowOp = 0.36f; ringShadowOp = 0.26f;
        } else if ("regular".equals(presetName)) {
            rim = 0.82f;
            faceOp = isDark ? 0.24f : 0.26f;
            faceLuma = 0.18f;
            fCm0 = isDark ? new float[]{0.88f, 0f, 0f, 0.04f} : new float[]{1.05f, 0f, 0f, 0.12f};
            fCm1 = isDark ? new float[]{0f, 0.88f, 0f, 0.045f} : new float[]{0f, 1.05f, 0f, 0.12f};
            fCm2 = isDark ? new float[]{0f, 0f, 0.94f, 0.06f} : new float[]{0f, 0f, 1.07f, 0.14f};
            bCm0 = new float[]{1.10f, 0f, 0f, 0.08f};
            bCm1 = new float[]{0f, 1.10f, 0f, 0.08f};
            bCm2 = new float[]{0f, 0f, 1.14f, 0.10f};
            blurFillEn = glBlurDp > 0.25f ? 1f : 0f;
            blurFillLight = isDark ? 0.10f : 0.18f;
            blurFillDark = isDark ? 0.10f : 0.04f;
            blurFillNorm = 0.12f;
            edgeBleedOp = 0.28f; shadowOp = 0.26f; ringShadowOp = 0.18f;
        } else {
            // clear (default)
            rim = 0.90f;
            faceOp = isDark ? 0.14f : 0.10f;
            faceLuma = isDark ? 0.14f : 0.08f;
            fCm0 = isDark ? new float[]{0.86f, 0f, 0f, 0.03f} : new float[]{1.03f, 0f, 0f, 0.04f};
            fCm1 = isDark ? new float[]{0f, 0.86f, 0f, 0.035f} : new float[]{0f, 1.03f, 0f, 0.04f};
            fCm2 = isDark ? new float[]{0f, 0f, 0.92f, 0.05f} : new float[]{0f, 0f, 1.04f, 0.05f};
            bCm0 = new float[]{1.14f, 0f, 0f, 0.05f};
            bCm1 = new float[]{0f, 1.14f, 0f, 0.05f};
            bCm2 = new float[]{0f, 0f, 1.18f, 0.07f};
            blurFillEn = glBlurDp > 0.25f ? 1f : 0f;
            blurFillLight = isDark ? 0.05f : 0.12f;
            blurFillDark = isDark ? 0.08f : 0.0f;
            blurFillNorm = 0.08f;
            edgeBleedOp = 0.30f; shadowOp = 0.24f; ringShadowOp = 0.16f;
        }

        float angle = -0.68f + (float) Math.sin(SystemClock.uptimeMillis() * 0.00035) * 0.12f;
        GLES30.glUniform2f(uGlKeyDir, (float) Math.cos(angle), (float) Math.sin(angle));
        GLES30.glUniform1f(uGlKeyH, Math.max(2.0f, 2.4f * scale));
        GLES30.glUniform1f(uGlKeySpread, 0.18f);
        GLES30.glUniform1f(uGlKeyAmt, 1.4f);
        GLES30.glUniform1f(uGlKeyOff, 0.45f * scale);
        GLES30.glUniform1f(uGlKeyCorr, 1.0f);

        GLES30.glUniform2f(uGlAberrDir, 0.9659f, 0.2588f);
        GLES30.glUniform1f(uGlAberrOff, 0f);
        GLES30.glUniform2f(uGlBleedDark, 0.45f, 0.55f);
        GLES30.glUniform1f(uGlRefOp, 0.22f);

        GLES30.glUniform2f(uGlShOff, 0f, 8.0f * scale);
        GLES30.glUniform1f(uGlShRad, 22.0f * scale);
        GLES30.glUniform1f(uGlRingW, 3.0f * scale);
        GLES30.glUniform1f(uGlRingRad, 10.0f * scale);
        GLES30.glUniform2f(uGlRingOff, 0f, 2.5f * scale);

        float pad = 28.0f * scale;
        GLES30.glUniform1f(uGlPad, pad);

        for (int i = 0; i < count; i++) {
            int off = i * STRIDE;
            float cx = rects[off] * scale;
            float cy = vh - (rects[off + 1] * scale);
            float hw = Math.max(4f, rects[off + 2] * scale);
            float hh = Math.max(4f, rects[off + 3] * scale);
            float rad = Math.max(2f, rects[off + 4] * scale);
            int kind = Math.round(rects[off + 5]);

            float minHalf = Math.min(hw, hh);
            float cardRefScale = Math.max(0.45f, Math.min(1.0f, minHalf / (24.0f * scale)));
            float innerRefAmt = refractDp * scale * cardRefScale;
            float innerRefH = Math.min(heightDp * scale, Math.max(6.0f * scale, minHalf * 0.92f));
            float outerRefAmt = innerRefAmt * 0.35f;
            float outerRefH = Math.max(5.0f * scale, innerRefH * 0.28f);
            float aberrAmt = aberrDp * scale * cardRefScale;
            float aberrH = Math.min(heightDp * 0.85f * scale, Math.max(5.0f * scale, minHalf * 0.85f));
            float bleedAmt = innerRefAmt * 1.1f;
            float bleedH = Math.min(20.0f * scale, Math.max(4.0f * scale, minHalf * 0.65f));

            // Tune readability, refraction smoothness, and character per card type
            float kFaceOp = faceOp;
            float kRim = rim;
            float kShadow = shadowOp;
            float kBlur = glBlurDp * scale;
            float kBleedOp = edgeBleedOp;
            float kRingOp = ringShadowOp;
            float kKeyH = Math.max(1.8f, 2.2f * scale);
            float[] kCm0 = fCm0, kCm1 = fCm1, kCm2 = fCm2;
            if (kind == 0 || kind == 1 || kind == 2) {
                // Composer (0), User bubble (1), and AI response cards (2): crystal liquid glass
                kFaceOp = Math.max(faceOp, isDark ? 0.20f : 0.14f);
                kCm0 = isDark ? new float[]{0.80f, 0f, 0f, 0.03f} : new float[]{0.98f, 0f, 0f, 0.08f};
                kCm1 = isDark ? new float[]{0f, 0.92f, 0f, 0.05f} : new float[]{0f, 1.02f, 0f, 0.10f};
                kCm2 = isDark ? new float[]{0f, 0f, 1.04f, 0.08f} : new float[]{0f, 0f, 1.08f, 0.14f};
                kBleedOp = edgeBleedOp * 0.85f;
                kRingOp = ringShadowOp * 0.72f;
            } else if (kind == 3) {
                // Floating circle / pill button / compact menu: jewel-like refraction
                kRim = rim * 1.12f;
            } else if (kind == 4) {
                // Full/half sheets, drawers, dialogs, settings & context panel: deep creamy frosted glass
                innerRefAmt = Math.min(refractDp * 0.10f, 5.0f) * scale * cardRefScale;
                innerRefH = Math.min(8.0f * scale, Math.max(4.0f * scale, minHalf * 0.40f));
                outerRefAmt = innerRefAmt * 0.20f;
                outerRefH = Math.max(4.0f * scale, innerRefH * 0.30f);
                aberrAmt *= 0.14f;
                aberrH = Math.min(7.0f * scale, innerRefH);
                bleedAmt = innerRefAmt * 0.50f;
                bleedH = Math.min(7.0f * scale, innerRefH);
                kBleedOp = edgeBleedOp * 0.12f;
                kRingOp = ringShadowOp * 0.14f;
                kKeyH = Math.max(1.3f, 1.45f * scale);
                kFaceOp = Math.max(faceOp, isDark ? 0.35f : 0.28f);
                kRim = rim * 0.50f;
                kShadow = shadowOp * 0.80f;
                kBlur = Math.max(glBlurDp * 1.75f, 6.2f) * scale;
            }

            float clipBotGl = -10000f;
            float clipTopGl = vh + 10000f;
            if (kind == 1 || kind == 2) {
                if (cTopCss > 0f) clipTopGl = vh - cTopCss * scale;
                if (cBotCss > 0f) clipBotGl = vh - cBotCss * scale;
            }
            GLES30.glUniform4f(uGlRect, cx, cy, hw, hh);
            GLES30.glUniform1f(uGlRadius, Math.min(rad, minHalf));
            GLES30.glUniform1i(uGlKind, kind);
            GLES30.glUniform2f(uGlClipY, clipBotGl, clipTopGl);

            GLES30.glUniform1f(uGlInnerRefAmt, innerRefAmt);
            GLES30.glUniform1f(uGlInnerRefH, innerRefH);
            GLES30.glUniform1f(uGlOuterRefAmt, outerRefAmt);
            GLES30.glUniform1f(uGlOuterRefH, outerRefH);
            GLES30.glUniform1f(uGlRefThresh0, -Math.min(10.0f * scale, innerRefH * 0.25f));
            GLES30.glUniform1f(uGlRefThresh1, 0f);

            GLES30.glUniform1f(uGlBlurRad, kBlur);
            GLES30.glUniform1f(uGlBleedAmt, bleedAmt);
            GLES30.glUniform1f(uGlBleedH, bleedH);
            GLES30.glUniform1f(uGlBleedBlur, kBlur + 4.5f * scale);
            GLES30.glUniform1f(uGlBleedOp, kBleedOp);

            GLES30.glUniform1f(uGlAberrAmt, aberrAmt);
            GLES30.glUniform1f(uGlAberrH, aberrH);

            GLES30.glUniform1f(uGlFaceOp, kFaceOp);
            GLES30.glUniform1f(uGlFaceLuma, faceLuma);
            GLES30.glUniform4fv(uGlFaceCm0, 1, kCm0, 0);
            GLES30.glUniform4fv(uGlFaceCm1, 1, kCm1, 0);
            GLES30.glUniform4fv(uGlFaceCm2, 1, kCm2, 0);
            GLES30.glUniform4fv(uGlBleedCm0, 1, bCm0, 0);
            GLES30.glUniform4fv(uGlBleedCm1, 1, bCm1, 0);
            GLES30.glUniform4fv(uGlBleedCm2, 1, bCm2, 0);

            GLES30.glUniform1f(uGlBlurFillEn, blurFillEn);
            GLES30.glUniform1f(uGlBlurFillRad, kBlur * 2.1f);
            GLES30.glUniform1f(uGlBlurFillLight, blurFillLight);
            GLES30.glUniform1f(uGlBlurFillDark, blurFillDark);
            GLES30.glUniform1f(uGlBlurFillNorm, blurFillNorm);

            GLES30.glUniform1f(uGlKeyH, kKeyH);
            GLES30.glUniform1f(uGlKeyBias, kRim);
            GLES30.glUniform1f(uGlShOp, kShadow);
            GLES30.glUniform1f(uGlRingOp, kRingOp);

            GLES30.glDrawArrays(GLES30.GL_TRIANGLE_STRIP, 0, 4);
        }
    }

    private void releaseGl() {
        glReady = false;
        if (videoSurfaceTex != null) {
            try {
                videoSurfaceTex.setOnFrameAvailableListener(null);
                videoSurfaceTex.release();
            } catch (Throwable ignored) {
            }
            videoSurfaceTex = null;
        }
        if (eglDisplay != EGL14.EGL_NO_DISPLAY) {
            EGL14.eglMakeCurrent(eglDisplay, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_CONTEXT);
            if (eglSurface != EGL14.EGL_NO_SURFACE) {
                EGL14.eglDestroySurface(eglDisplay, eglSurface);
                eglSurface = EGL14.EGL_NO_SURFACE;
            }
            if (eglContext != EGL14.EGL_NO_CONTEXT) {
                EGL14.eglDestroyContext(eglDisplay, eglContext);
                eglContext = EGL14.EGL_NO_CONTEXT;
            }
            EGL14.eglTerminate(eglDisplay);
            eglDisplay = EGL14.EGL_NO_DISPLAY;
        }
    }

    private static int compileShader(int type, String src) {
        int s = GLES30.glCreateShader(type);
        GLES30.glShaderSource(s, src);
        GLES30.glCompileShader(s);
        int[] ok = new int[1];
        GLES30.glGetShaderiv(s, GLES30.GL_COMPILE_STATUS, ok, 0);
        if (ok[0] == 0) {
            String log = GLES30.glGetShaderInfoLog(s);
            GLES30.glDeleteShader(s);
            throw new RuntimeException("Shader compile error: " + log);
        }
        return s;
    }

    private static int linkProgram(String vsSrc, String fsSrc) {
        int vs = compileShader(GLES30.GL_VERTEX_SHADER, vsSrc);
        int fs = compileShader(GLES30.GL_FRAGMENT_SHADER, fsSrc);
        int p = GLES30.glCreateProgram();
        GLES30.glAttachShader(p, vs);
        GLES30.glAttachShader(p, fs);
        GLES30.glLinkProgram(p);
        GLES30.glDeleteShader(vs);
        GLES30.glDeleteShader(fs);
        int[] ok = new int[1];
        GLES30.glGetProgramiv(p, GLES30.GL_LINK_STATUS, ok, 0);
        if (ok[0] == 0) {
            String log = GLES30.glGetProgramInfoLog(p);
            GLES30.glDeleteProgram(p);
            throw new RuntimeException("Program link error: " + log);
        }
        return p;
    }

    private static final String VS_FULL = "#version 300 es\n"
            + "precision highp float;\n"
            + "const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));\n"
            + "out vec2 vUv;\n"
            + "void main() {\n"
            + "  vec2 p = POS[gl_VertexID];\n"
            + "  vUv = p * 0.5 + 0.5;\n"
            + "  gl_Position = vec4(p, 0.0, 1.0);\n"
            + "}\n";

    private static final String VS_QUAD = "#version 300 es\n"
            + "precision highp float;\n"
            + "uniform vec2 uResolution;\n"
            + "uniform vec4 uRect;\n"
            + "uniform float uPad;\n"
            + "out vec2 vUv;\n"
            + "void main() {\n"
            + "  vec2 corner = vec2((gl_VertexID & 1) == 0 ? -1.0 : 1.0, (gl_VertexID & 2) == 0 ? -1.0 : 1.0);\n"
            + "  vec2 px = uRect.xy + corner * (uRect.zw + vec2(uPad));\n"
            + "  vec2 uv = clamp(px / uResolution, 0.0, 1.0);\n"
            + "  vUv = uv;\n"
            + "  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);\n"
            + "}\n";

    private static final String FS_BACKDROP = "#version 300 es\n"
            + "#extension GL_OES_EGL_image_external_essl3 : require\n"
            + "precision highp float;\n"
            + "in vec2 vUv;\n"
            + "out vec4 fragColor;\n"
            + "uniform int uUseOes;\n"
            + "uniform samplerExternalOES uOesTex;\n"
            + "uniform sampler2D uImgTex;\n"
            + "uniform mat4 uTexMat;\n"
            + "uniform vec2 uCoverScale;\n"
            + "uniform vec3 uBaseCol;\n"
            + "uniform float uOpacity;\n"
            + "void main() {\n"
            + "  vec2 coverUv = (vUv - 0.5) * uCoverScale + 0.5;\n"
            + "  vec3 mediaCol = uBaseCol;\n"
            + "  if (uOpacity > 0.001) {\n"
            + "    if (uUseOes == 1) {\n"
            + "      vec2 tuv = (uTexMat * vec4(coverUv.x, coverUv.y, 0.0, 1.0)).xy;\n"
            + "      mediaCol = texture(uOesTex, clamp(tuv, 0.0005, 0.9995)).rgb;\n"
            + "    } else {\n"
            + "      mediaCol = texture(uImgTex, clamp(vec2(coverUv.x, 1.0 - coverUv.y), 0.0005, 0.9995)).rgb;\n"
            + "    }\n"
            + "  }\n"
            + "  fragColor = vec4(mix(uBaseCol, mediaCol, uOpacity), 1.0);\n"
            + "}\n";

    private static final String FS_BLUR = "#version 300 es\n"
            + "precision highp float;\n"
            + "in vec2 vUv;\n"
            + "out vec4 fragColor;\n"
            + "uniform sampler2D uSrc;\n"
            + "uniform vec2 uDir;\n"
            + "uniform float uSrcLod;\n"
            + "void main() {\n"
            + "  vec4 acc = textureLod(uSrc, vUv, uSrcLod) * 0.2270270270;\n"
            + "  acc += textureLod(uSrc, clamp(vUv + uDir * 1.3846153846, vec2(0.0005), vec2(0.9995)), uSrcLod) * 0.3162162162;\n"
            + "  acc += textureLod(uSrc, clamp(vUv - uDir * 1.3846153846, vec2(0.0005), vec2(0.9995)), uSrcLod) * 0.3162162162;\n"
            + "  acc += textureLod(uSrc, clamp(vUv + uDir * 3.2307692308, vec2(0.0005), vec2(0.9995)), uSrcLod) * 0.0702702703;\n"
            + "  acc += textureLod(uSrc, clamp(vUv - uDir * 3.2307692308, vec2(0.0005), vec2(0.9995)), uSrcLod) * 0.0702702703;\n"
            + "  fragColor = acc;\n"
            + "}\n";

    private static final String FS_BG = "#version 300 es\n"
            + "precision highp float;\n"
            + "in vec2 vUv;\n"
            + "out vec4 fragColor;\n"
            + "uniform sampler2D uTex;\n"
            + "uniform float uBlurLod;\n"
            + "void main() {\n"
            + "  fragColor = vec4(textureLod(uTex, vUv, uBlurLod).rgb, 1.0);\n"
            + "}\n";

    private static final String FS_GLASS = "#version 300 es\n"
            + "precision highp float;\n"
            + "in vec2 vUv;\n"
            + "out vec4 fragColor;\n"
            + "uniform sampler2D uBackdrop;\n"
            + "uniform vec2 uBackdropTexel;\n"
            + "uniform vec2 uResolution;\n"
            + "uniform float uDpr;\n"
            + "uniform vec4 uRect;\n"
            + "uniform float uCornerRadius;\n"
            + "uniform int uKind;\n"
            + "uniform vec2 uClipY;\n"
            + "uniform float uInnerRefractionAmount;\n"
            + "uniform float uInnerRefractionHeight;\n"
            + "uniform float uOuterRefractionAmount;\n"
            + "uniform float uOuterRefractionHeight;\n"
            + "uniform float uRefractionThreshold0;\n"
            + "uniform float uRefractionThreshold1;\n"
            + "uniform float uRefractionOpacity;\n"
            + "uniform float uBlurRadius;\n"
            + "uniform float uEdgeBleedAmount;\n"
            + "uniform float uEdgeBleedHeight;\n"
            + "uniform float uEdgeBleedBlur;\n"
            + "uniform float uEdgeBleedOpacity;\n"
            + "uniform vec2 uBleedDarken;\n"
            + "uniform float uAberrationAmount;\n"
            + "uniform float uAberrationHeight;\n"
            + "uniform float uAberrationOffset;\n"
            + "uniform vec2 uAberrationDir;\n"
            + "uniform float uFaceOpacity;\n"
            + "uniform float uFaceMaxLumaComp;\n"
            + "uniform vec4 uFaceCm0;\n"
            + "uniform vec4 uFaceCm1;\n"
            + "uniform vec4 uFaceCm2;\n"
            + "uniform vec4 uBleedCm0;\n"
            + "uniform vec4 uBleedCm1;\n"
            + "uniform vec4 uBleedCm2;\n"
            + "uniform float uBlurFillEnabled;\n"
            + "uniform float uBlurFillRadius;\n"
            + "uniform float uBlurFillLighten;\n"
            + "uniform float uBlurFillDarken;\n"
            + "uniform float uBlurFillNormal;\n"
            + "uniform vec2 uKeyFillDir;\n"
            + "uniform float uKeyFillHeight;\n"
            + "uniform float uKeyFillSpread;\n"
            + "uniform float uKeyFillAmount;\n"
            + "uniform float uKeyFillEffectOffset;\n"
            + "uniform float uKeyFillColorBias;\n"
            + "uniform float uWantsHighlightBiasCorrection;\n"
            + "uniform vec2 uShadowOffset;\n"
            + "uniform float uShadowRadius;\n"
            + "uniform float uShadowOpacity;\n"
            + "uniform float uRingShadowStrokeWidth;\n"
            + "uniform float uRingShadowRadius;\n"
            + "uniform float uRingShadowOpacity;\n"
            + "uniform vec2 uRingShadowOffset;\n"
            + "\n"
            + "float sat(float x) { return clamp(x, 0.0, 1.0); }\n"
            + "vec2 sat(vec2 x) { return clamp(x, 0.0, 1.0); }\n"
            + "vec3 sat(vec3 x) { return clamp(x, 0.0, 1.0); }\n"
            + "float glassProfile(float negD, float invH, float amount) {\n"
            + "  float t = sat(negD * invH);\n"
            + "  float s = sat(sqrt(max(0.0, t * (2.0 - t))));\n"
            + "  return amount * (1.0 - s);\n"
            + "}\n"
            + "float appleGaussCdf(float z) {\n"
            + "  float x = sat(z * 0.25 + 0.5) * 4.0 - 2.0;\n"
            + "  float x2 = x * x;\n"
            + "  float p = 0.002954483;\n"
            + "  p = p * x2 - 0.034454346;\n"
            + "  p = p * x2 + 0.168212891;\n"
            + "  p = p * x2 - 0.560546875;\n"
            + "  return sat(p * x + 0.5);\n"
            + "}\n"
            + "float appleSupercircleCorner(vec2 q, vec2 halfSize, float radius) {\n"
            + "  float r = min(radius, min(halfSize.x, halfSize.y));\n"
            + "  float eff = r * 1.528665;\n"
            + "  vec2 delta = q - halfSize + vec2(eff);\n"
            + "  vec2 p = max(vec2(0.0), delta / max(eff, 1e-4));\n"
            + "  float lenP = length(p);\n"
            + "  float mx = max(p.x, p.y);\n"
            + "  float mn = min(p.x, p.y);\n"
            + "  float ratio = mx > 0.0 ? sat(mn / mx) : 0.0;\n"
            + "  float poly = 3.156009912 - ratio * 0.926054001;\n"
            + "  poly = poly * ratio - 3.641220093;\n"
            + "  poly = poly * ratio + 1.268030047;\n"
            + "  poly = poly * ratio + 0.268530995;\n"
            + "  float denom = 1.0 - ratio * ratio * sat(lenP) * poly;\n"
            + "  float dSuper = lenP + 1.0 - 1.0 / max(denom, 1e-4);\n"
            + "  vec2 circ = max(vec2(0.0), p * 1.528665 - vec2(0.528665));\n"
            + "  float dCirc = length(circ) * 0.654165566 + 0.345834434;\n"
            + "  float k = sat((1.528665 - min(halfSize.x, halfSize.y) / max(r, 1e-4)) * 1.891557217);\n"
            + "  float blend = mix(dSuper, dCirc, k);\n"
            + "  float inside = min(max(q.x - halfSize.x + mix(eff, r, k), q.y - halfSize.y + mix(eff, r, k)), 0.0);\n"
            + "  return inside + eff * (blend - 1.0);\n"
            + "}\n"
            + "float evalSdf(vec2 p) {\n"
            + "  return appleSupercircleCorner(abs(p - uRect.xy), uRect.zw, uCornerRadius);\n"
            + "}\n"
            + "vec2 evalGrad(vec2 p) {\n"
            + "  float eps = 0.75;\n"
            + "  vec2 g = vec2(evalSdf(p + vec2(eps, 0.0)) - evalSdf(p - vec2(eps, 0.0)), evalSdf(p + vec2(0.0, eps)) - evalSdf(p - vec2(0.0, eps)));\n"
            + "  float l = length(g);\n"
            + "  return l > 1e-5 ? g / l : vec2(0.0, 1.0);\n"
            + "}\n"
            + "float radiusToLod(float r) {\n"
            + "  if (r <= 0.05) return 0.0;\n"
            + "  float adj = r < 2.0 ? r * 0.5 + 1.0 : r;\n"
            + "  return max(0.0, log2(max(adj, 1.0)));\n"
            + "}\n"
            + "vec4 sampleSmoothMip(vec2 uv, float blurRadius, vec2 bdTexel) {\n"
            + "  float lod = radiusToLod(blurRadius);\n"
            + "  if (lod < 0.05) return textureLod(uBackdrop, uv, 0.0);\n"
            + "  vec2 o = 0.35 * exp2(lod) * bdTexel;\n"
            + "  vec4 s = textureLod(uBackdrop, clamp(uv + o, vec2(0.0005), vec2(0.9995)), lod);\n"
            + "  s += textureLod(uBackdrop, clamp(uv + vec2(o.x, -o.y), vec2(0.0005), vec2(0.9995)), lod);\n"
            + "  s += textureLod(uBackdrop, clamp(uv + vec2(-o.x, o.y), vec2(0.0005), vec2(0.9995)), lod);\n"
            + "  s += textureLod(uBackdrop, clamp(uv - o, vec2(0.0005), vec2(0.9995)), lod);\n"
            + "  return s * 0.25;\n"
            + "}\n"
            + "vec3 applyColorMatrix(vec3 c, vec4 m0, vec4 m1, vec4 m2) {\n"
            + "  return vec3(dot(c, m0.rgb) + m0.a, dot(c, m1.rgb) + m1.a, dot(c, m2.rgb) + m2.a);\n"
            + "}\n"
            + "vec3 applyFaceLumaComp(vec3 c, float comp) {\n"
            + "  if (comp <= 0.0) return c;\n"
            + "  float luma = dot(vec3(0.2126, 0.7152, 0.0722), c);\n"
            + "  float scale = sat(1.0 - luma * comp);\n"
            + "  vec3 scaled = c * scale;\n"
            + "  float satBoost = 1.0 + (1.0 - scale) * 0.3;\n"
            + "  return mix(vec3(scale * luma), scaled, satBoost);\n"
            + "}\n"
            + "vec4 aberrateBackdrop(vec2 uv, vec2 offsetUv, float blurRadius, vec2 bdTexel) {\n"
            + "  vec4 acc = vec4(0.0);\n"
            + "  for (int i = 0; i < 3; i++) {\n"
            + "    float w = 1.0 - float(i) / 3.0;\n"
            + "    vec4 s = sampleSmoothMip(clamp(uv + offsetUv * w, vec2(0.0005), vec2(0.9995)), blurRadius, bdTexel);\n"
            + "    acc.r += s.r * w; acc.g += s.g * (1.0 - w); acc.a += s.a;\n"
            + "  }\n"
            + "  for (int i = 0; i < 4; i++) {\n"
            + "    float w = float(i) / 3.0;\n"
            + "    vec4 s = sampleSmoothMip(clamp(uv - offsetUv * w, vec2(0.0005), vec2(0.9995)), blurRadius, bdTexel);\n"
            + "    acc.g += s.g * (1.0 - w); acc.b += s.b * w; acc.a += s.a;\n"
            + "  }\n"
            + "  return vec4(acc.r * 0.5, acc.g * (1.0 / 3.0), acc.b * 0.5, acc.a * (1.0 / 7.0));\n"
            + "}\n"
            + "float computeKeyFillHighlight(float d, float fw, vec2 grad, float height, float spread, float amount, float effectOffset) {\n"
            + "  if (height <= 0.0) return 0.0;\n"
            + "  float dEff = d + effectOffset;\n"
            + "  float negD = -dEff;\n"
            + "  if (dEff >= 0.5 * fw || negD >= height + 0.5 * fw) return 0.0;\n"
            + "  float t = sat(negD / height);\n"
            + "  float falloff = mix(t < 1.0 ? 1.0 : 0.0, 1.0 - t, 0.75);\n"
            + "  float innerEdge = sat((dEff + height) / fw + 0.5);\n"
            + "  float outerEdge = sat(negD / fw + 0.5);\n"
            + "  float mask = falloff * innerEdge * outerEdge;\n"
            + "  float dirDot = dot(uKeyFillDir, grad);\n"
            + "  float invSpread = 1.0 / max(1.0 - spread, 1e-6);\n"
            + "  vec2 twoSide = sat((vec2(dirDot, -dirDot) - vec2(spread)) * invSpread) * mask;\n"
            + "  vec2 compressed = twoSide / max(vec2(1.0) + amount * (vec2(1.0) - twoSide), vec2(1e-6));\n"
            + "  return compressed.x + compressed.y;\n"
            + "}\n"
            + "void main() {\n"
            + "  vec2 px = vUv * uResolution;\n"
            + "  vec2 pxToUv = 1.0 / uResolution;\n"
            + "  float d = evalSdf(px);\n"
            + "  vec2 grad = evalGrad(px);\n"
            + "  float fw = max(fwidth(d), 1e-4);\n"
            + "  float coverage = sat(0.5 - d / fw);\n"
            + "  vec2 dispVec = grad * pxToUv;\n"
            + "  float highlight = computeKeyFillHighlight(d, fw, grad, uKeyFillHeight, uKeyFillSpread, uKeyFillAmount, uKeyFillEffectOffset);\n"
            + "  float ringShadow = 0.0;\n"
            + "  if (uRingShadowOpacity > 0.0 && coverage > 0.0) {\n"
            + "    float dRing = evalSdf(px + uRingShadowOffset);\n"
            + "    float invR = 1.0 / max(uRingShadowRadius, 1e-6);\n"
            + "    float z0 = dRing * invR * 0.7071;\n"
            + "    float z1 = (dRing + uRingShadowStrokeWidth) * invR * 0.7071;\n"
            + "    ringShadow = uRingShadowOpacity * sat(appleGaussCdf(z0) - appleGaussCdf(z1)) * coverage;\n"
            + "  }\n"
            + "  float shadowAlpha = 0.0;\n"
            + "  if (coverage < 1.0 && uShadowOpacity > 0.0) {\n"
            + "    float dSh = evalSdf(px + uShadowOffset);\n"
            + "    shadowAlpha = uShadowOpacity * appleGaussCdf(dSh / max(uShadowRadius, 1e-4)) * (1.0 - coverage);\n"
            + "  }\n"
            + "  vec3 glassColor = vec3(0.0);\n"
            + "  if (coverage > 0.001) {\n"
            + "    float negD = -d;\n"
            + "    float invInnerH = 1.0 / max(uInnerRefractionHeight, 1e-4);\n"
            + "    float innerDisp = glassProfile(negD, invInnerH, uInnerRefractionAmount);\n"
            + "    float dRefract = d + innerDisp;\n"
            + "    float blurScale = (uKind <= 3) ? mix(1.0, 0.72, sat((dRefract + uInnerRefractionHeight) / max(uInnerRefractionHeight, 1.0))) : 1.0;\n"
            + "    float localBlur = uBlurRadius * blurScale;\n"
            + "    vec2 refrUv = clamp(vUv + innerDisp * dispVec, vec2(0.0005), vec2(0.9995));\n"
            + "    vec3 refracted;\n"
            + "    if (uAberrationAmount > 0.001) {\n"
            + "      vec2 rotGrad = vec2(uAberrationDir.x * grad.x - uAberrationDir.y * grad.y, uAberrationDir.y * grad.x + uAberrationDir.x * grad.y);\n"
            + "      float invAberrH = 1.0 / max(uAberrationHeight, 1e-4);\n"
            + "      float aberrMag = glassProfile(negD - uAberrationOffset, invAberrH, uAberrationAmount);\n"
            + "      if (aberrMag > 0.05) {\n"
            + "        refracted = aberrateBackdrop(refrUv, aberrMag * rotGrad * pxToUv, localBlur, uBackdropTexel).rgb;\n"
            + "      } else {\n"
            + "        refracted = sampleSmoothMip(refrUv, localBlur, uBackdropTexel).rgb;\n"
            + "      }\n"
            + "    } else {\n"
            + "      refracted = sampleSmoothMip(refrUv, localBlur, uBackdropTexel).rgb;\n"
            + "    }\n"
            + "    if (uBlurFillEnabled > 0.5 && uBlurFillRadius > 0.2) {\n"
            + "      float fillLod = radiusToLod(uBlurFillRadius);\n"
            + "      vec3 blurred = textureLod(uBackdrop, refrUv, fillLod).rgb;\n"
            + "      vec3 darkened = min(refracted, blurred);\n"
            + "      vec3 lightened = max(refracted, blurred);\n"
            + "      vec3 blended = darkened * uBlurFillDarken + lightened * uBlurFillLighten + refracted * (1.0 - uBlurFillDarken - uBlurFillLighten);\n"
            + "      refracted = mix(blended, blurred, uBlurFillNormal);\n"
            + "    }\n"
            + "    if (uRefractionOpacity > 0.0) {\n"
            + "      float rimBand = sat((d - uRefractionThreshold0) / max(uRefractionThreshold1 - uRefractionThreshold0, 1e-4));\n"
            + "      if (rimBand > 0.001) {\n"
            + "        float invOuterH = 1.0 / max(uOuterRefractionHeight, 1e-4);\n"
            + "        float outerDisp = glassProfile(negD, invOuterH, uOuterRefractionAmount);\n"
            + "        vec2 outerUv = clamp(vUv - outerDisp * dispVec, vec2(0.0005), vec2(0.9995));\n"
            + "        float outerLod = radiusToLod(max(localBlur * 1.4, 3.5 * uDpr));\n"
            + "        vec3 outerCol = textureLod(uBackdrop, outerUv, outerLod).rgb;\n"
            + "        refracted = mix(refracted, outerCol, rimBand * rimBand * uRefractionOpacity);\n"
            + "      }\n"
            + "    }\n"
            + "    if (uFaceOpacity > 0.0) {\n"
            + "      vec3 cAdj = applyFaceLumaComp(refracted, uFaceMaxLumaComp);\n"
            + "      vec3 cMat = applyColorMatrix(cAdj, uFaceCm0, uFaceCm1, uFaceCm2);\n"
            + "      refracted = mix(refracted, cMat, uFaceOpacity);\n"
            + "    }\n"
            + "    if (uEdgeBleedOpacity > 0.0) {\n"
            + "      float edgeBand = sat((d + uEdgeBleedHeight) / max(uEdgeBleedHeight, 1e-4));\n"
            + "      if (edgeBand > 0.001) {\n"
            + "        float invBleedH = 1.0 / max(uEdgeBleedHeight, 1e-4);\n"
            + "        float bleedDisp = glassProfile(negD, invBleedH, uEdgeBleedAmount);\n"
            + "        vec2 bleedUv = clamp(vUv + bleedDisp * dispVec, vec2(0.0005), vec2(0.9995));\n"
            + "        vec3 bleedSample = textureLod(uBackdrop, bleedUv, radiusToLod(uEdgeBleedBlur)).rgb;\n"
            + "        vec3 bleedColor = applyColorMatrix(bleedSample, uBleedCm0, uBleedCm1, uBleedCm2);\n"
            + "        float luma = sat(dot(refracted, vec3(0.2125, 0.7154, 0.0721)));\n"
            + "        float dTerm = luma * uBleedDarken.x + uBleedDarken.y;\n"
            + "        float w = dTerm * dTerm * edgeBand;\n"
            + "        w = w * w * uEdgeBleedOpacity;\n"
            + "        refracted = mix(refracted, bleedColor, w);\n"
            + "      }\n"
            + "    }\n"
            + "    glassColor = refracted * (1.0 - ringShadow);\n"
            + "    if (highlight > 1e-6) {\n"
            + "      if (uFaceOpacity > 0.0) {\n"
            + "        vec3 rimSrc = applyFaceLumaComp(glassColor, uFaceMaxLumaComp);\n"
            + "        vec3 rimMat = applyColorMatrix(rimSrc, uFaceCm0, uFaceCm1, uFaceCm2);\n"
            + "        if (uWantsHighlightBiasCorrection > 0.5) {\n"
            + "          rimMat = uKeyFillColorBias < 0.0 ? min(rimMat, glassColor) : max(rimMat, glassColor);\n"
            + "        }\n"
            + "        glassColor = mix(glassColor, rimMat, sat(uFaceOpacity * highlight));\n"
            + "      }\n"
            + "      vec3 sCurve = vec3(3.0) - 2.0 * sat(glassColor);\n"
            + "      glassColor = glassColor * (vec3(1.0) + uKeyFillColorBias * highlight * sCurve);\n"
            + "      glassColor += vec3(0.18 * max(uKeyFillColorBias, 0.0) * highlight);\n"
            + "    }\n"
            + "  }\n"
            + "  float outerHi = highlight * (1.0 - coverage);\n"
            + "  vec3 outRgb = sat(glassColor) * coverage + vec3(0.22 * max(uKeyFillColorBias, 0.0) * outerHi);\n"
            + "  float outAlpha = sat(coverage + shadowAlpha * 0.85);\n"
            + "  float clipAlpha = 1.0;\n"
            + "  if (uClipY.x > -5000.0) {\n"
            + "    clipAlpha *= smoothstep(uClipY.x - 2.0 * uDpr, uClipY.x + 16.0 * uDpr, px.y);\n"
            + "  }\n"
            + "  if (uClipY.y < uResolution.y + 5000.0) {\n"
            + "    clipAlpha *= (1.0 - smoothstep(uClipY.y - 20.0 * uDpr, uClipY.y + 2.0 * uDpr, px.y));\n"
            + "  }\n"
            + "  fragColor = vec4(outRgb * clipAlpha, outAlpha * clipAlpha);\n"
            + "}\n";
}
