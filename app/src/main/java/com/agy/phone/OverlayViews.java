package com.agy.phone;

import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.drawable.GradientDrawable;
import android.view.View;
import android.view.animation.LinearInterpolator;

/**
 * Custom Canvas primitives for the dsh-Go dark minimal floating island:
 * - Dark gradient surface helper (#212228 -> #131418, 1dp white 9% border)
 * - Hold-to-stop circular icon button with brick-red progress ring
 * - Return-to-Antigravity U-turn icon button
 * - EdgeBeamView: subtle breathing screen-perimeter glow while running
 */
public final class OverlayViews {

    public static final int COLOR_BG_TOP = 0xFA1E2027;
    public static final int COLOR_BG_BOT = 0xFA121318;
    public static final int COLOR_BORDER = 0x22FFFFFF;
    public static final int COLOR_BTN_BG = 0x1AFFFFFF;
    public static final int COLOR_TEXT_PRIMARY = 0xFFF3F4F6;
    public static final int COLOR_TEXT_SECONDARY = 0xFF9CA3AF;
    public static final int COLOR_ACCENT = 0xFF60A5FA;
    public static final int COLOR_AMBER = 0xFFFBBF24;
    public static final int COLOR_GREEN = 0xFF34D399;
    public static final int COLOR_RED = 0xFFEF4444;

    private OverlayViews() {
    }

    public static int dp(Context ctx, float dp) {
        return Math.round(dp * ctx.getResources().getDisplayMetrics().density);
    }

    public static GradientDrawable islandBackground(Context ctx, float radiusDp) {
        GradientDrawable d = new GradientDrawable(
                GradientDrawable.Orientation.TOP_BOTTOM,
                new int[]{COLOR_BG_TOP, COLOR_BG_BOT});
        d.setCornerRadius(dp(ctx, radiusDp));
        d.setStroke(Math.max(1, dp(ctx, 1f)), COLOR_BORDER);
        return d;
    }

    public static GradientDrawable pillBackground(Context ctx, int fillColor, int strokeColor, float radiusDp) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(fillColor);
        d.setCornerRadius(dp(ctx, radiusDp));
        if (strokeColor != 0) {
            d.setStroke(Math.max(1, dp(ctx, 1f)), strokeColor);
        }
        return d;
    }

    /**
     * Circular 32dp Pause/Resume button that also renders a smooth brick-red
     * 360° hold-to-stop progress ring while pressed.
     */
    public static final class PauseHoldButton extends View {
        private final Paint bgPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint iconPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint ringPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final RectF ringRect = new RectF();
        private final Path playPath = new Path();
        private boolean paused = false;
        private float holdProgress = 0f;

        public PauseHoldButton(Context ctx) {
            super(ctx);
            bgPaint.setColor(COLOR_BTN_BG);
            iconPaint.setColor(COLOR_TEXT_PRIMARY);
            iconPaint.setStyle(Paint.Style.FILL);
            ringPaint.setColor(COLOR_RED);
            ringPaint.setStyle(Paint.Style.STROKE);
            ringPaint.setStrokeCap(Paint.Cap.ROUND);
            ringPaint.setStrokeWidth(dp(ctx, 2.4f));
        }

        public void setPaused(boolean paused) {
            if (this.paused != paused) {
                this.paused = paused;
                invalidate();
            }
        }

        public void setHoldProgress(float progress) {
            float clamped = Math.max(0f, Math.min(1f, progress));
            if (this.holdProgress != clamped) {
                this.holdProgress = clamped;
                invalidate();
            }
        }

        @Override
        protected void onDraw(Canvas canvas) {
            float w = getWidth();
            float h = getHeight();
            float r = Math.min(w, h) * 0.5f;
            canvas.drawCircle(w * 0.5f, h * 0.5f, r - 1f, bgPaint);

            float cx = w * 0.5f;
            float cy = h * 0.5f;
            if (paused) {
                // Play triangle
                float s = r * 0.42f;
                playPath.reset();
                playPath.moveTo(cx - s * 0.55f, cy - s * 0.85f);
                playPath.lineTo(cx + s * 0.95f, cy);
                playPath.lineTo(cx - s * 0.55f, cy + s * 0.85f);
                playPath.close();
                canvas.drawPath(playPath, iconPaint);
            } else {
                // Pause bars
                float bw = r * 0.22f;
                float bh = r * 0.72f;
                float gap = r * 0.16f;
                canvas.drawRoundRect(cx - gap - bw, cy - bh * 0.5f, cx - gap, cy + bh * 0.5f, 3f, 3f, iconPaint);
                canvas.drawRoundRect(cx + gap, cy - bh * 0.5f, cx + gap + bw, cy + bh * 0.5f, 3f, 3f, iconPaint);
            }

            if (holdProgress > 0.01f) {
                float pad = ringPaint.getStrokeWidth() * 0.65f;
                ringRect.set(pad, pad, w - pad, h - pad);
                canvas.drawArc(ringRect, -90f, 360f * holdProgress, false, ringPaint);
            }
        }
    }

    /**
     * Circular 32dp U-turn arrow button to jump back into Antigravity.
     */
    public static final class ReturnButton extends View {
        private final Paint bgPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint strokePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Path arrowPath = new Path();

        public ReturnButton(Context ctx) {
            super(ctx);
            bgPaint.setColor(COLOR_BTN_BG);
            strokePaint.setColor(COLOR_TEXT_PRIMARY);
            strokePaint.setStyle(Paint.Style.STROKE);
            strokePaint.setStrokeCap(Paint.Cap.ROUND);
            strokePaint.setStrokeJoin(Paint.Join.ROUND);
            strokePaint.setStrokeWidth(dp(ctx, 1.8f));
        }

        @Override
        protected void onDraw(Canvas canvas) {
            float w = getWidth();
            float h = getHeight();
            float r = Math.min(w, h) * 0.5f;
            canvas.drawCircle(w * 0.5f, h * 0.5f, r - 1f, bgPaint);

            float cx = w * 0.5f;
            float cy = h * 0.5f;
            float s = r * 0.42f;
            arrowPath.reset();
            // U-turn back arrow
            arrowPath.moveTo(cx - s * 0.85f, cy - s * 0.35f);
            arrowPath.lineTo(cx + s * 0.25f, cy - s * 0.35f);
            arrowPath.quadTo(cx + s * 0.95f, cy - s * 0.35f, cx + s * 0.95f, cy + s * 0.25f);
            arrowPath.quadTo(cx + s * 0.95f, cy + s * 0.85f, cx + s * 0.25f, cy + s * 0.85f);
            arrowPath.lineTo(cx - s * 0.55f, cy + s * 0.85f);
            canvas.drawPath(arrowPath, strokePaint);

            // Arrowhead pointing left at top-left
            arrowPath.reset();
            arrowPath.moveTo(cx - s * 0.40f, cy - s * 0.82f);
            arrowPath.lineTo(cx - s * 0.92f, cy - s * 0.35f);
            arrowPath.lineTo(cx - s * 0.40f, cy + s * 0.12f);
            canvas.drawPath(arrowPath, strokePaint);
        }
    }

    /**
     * Small dot status badge that breathes gently when running.
     */
    public static final class StatusDotView extends View {
        private final Paint dotPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint ringPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private int dotColor = COLOR_ACCENT;

        public StatusDotView(Context ctx) {
            super(ctx);
            ringPaint.setColor(0xFF15161B);
            ringPaint.setStyle(Paint.Style.FILL);
        }

        public void setDotColor(int color) {
            if (this.dotColor != color) {
                this.dotColor = color;
                invalidate();
            }
        }

        @Override
        protected void onDraw(Canvas canvas) {
            float r = Math.min(getWidth(), getHeight()) * 0.5f;
            canvas.drawCircle(getWidth() * 0.5f, getHeight() * 0.5f, r, ringPaint);
            dotPaint.setColor(dotColor);
            canvas.drawCircle(getWidth() * 0.5f, getHeight() * 0.5f, r * 0.68f, dotPaint);
        }
    }

    /**
     * Fallback monochrome smartphone glyph when controlled App icon cannot be loaded.
     */
    public static final class FallbackAppIconView extends View {
        private final Paint bgPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint strokePaint = new Paint(Paint.ANTI_ALIAS_FLAG);

        public FallbackAppIconView(Context ctx) {
            super(ctx);
            bgPaint.setColor(0xFF2B2D36);
            strokePaint.setColor(COLOR_TEXT_PRIMARY);
            strokePaint.setStyle(Paint.Style.STROKE);
            strokePaint.setStrokeWidth(dp(ctx, 1.5f));
        }

        @Override
        protected void onDraw(Canvas canvas) {
            float w = getWidth();
            float h = getHeight();
            canvas.drawRoundRect(0, 0, w, h, w * 0.28f, h * 0.28f, bgPaint);
            float pw = w * 0.44f;
            float ph = h * 0.62f;
            float l = (w - pw) * 0.5f;
            float t = (h - ph) * 0.5f;
            canvas.drawRoundRect(l, t, l + pw, t + ph, 4f, 4f, strokePaint);
        }
    }

    /**
     * Full-screen non-touchable subtle breathing edge aura while automation runs.
     */
    public static final class EdgeBeamView extends View {
        private final Paint edgePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private ValueAnimator pulseAnim;
        private float phase = 0.65f;
        private int glowColor = COLOR_ACCENT;

        public EdgeBeamView(Context ctx) {
            super(ctx);
            setWillNotDraw(false);
        }

        public void setGlowColor(int color) {
            if (this.glowColor != color) {
                this.glowColor = color;
                invalidate();
            }
        }

        public void startPulse() {
            if (pulseAnim != null) {
                return;
            }
            pulseAnim = ValueAnimator.ofFloat(0.35f, 0.92f);
            pulseAnim.setDuration(1450L);
            pulseAnim.setRepeatMode(ValueAnimator.REVERSE);
            pulseAnim.setRepeatCount(ValueAnimator.INFINITE);
            pulseAnim.setInterpolator(new LinearInterpolator());
            pulseAnim.addUpdateListener(new ValueAnimator.AnimatorUpdateListener() {
                @Override
                public void onAnimationUpdate(ValueAnimator animation) {
                    phase = (Float) animation.getAnimatedValue();
                    invalidate();
                }
            });
            pulseAnim.start();
        }

        public void stopPulse() {
            if (pulseAnim != null) {
                pulseAnim.cancel();
                pulseAnim = null;
            }
        }

        @Override
        protected void onDetachedFromWindow() {
            stopPulse();
            super.onDetachedFromWindow();
        }

        @Override
        protected void onDraw(Canvas canvas) {
            int w = getWidth();
            int h = getHeight();
            if (w <= 0 || h <= 0) return;

            float thickness = Math.max(10f, Math.min(w, h) * 0.022f);
            int alpha = Math.round(78f * phase);
            int cStart = Color.argb(alpha, Color.red(glowColor), Color.green(glowColor), Color.blue(glowColor));
            int cEnd = Color.argb(0, Color.red(glowColor), Color.green(glowColor), Color.blue(glowColor));

            // Top
            edgePaint.setShader(new LinearGradient(0, 0, 0, thickness, cStart, cEnd, Shader.TileMode.CLAMP));
            canvas.drawRect(0, 0, w, thickness, edgePaint);
            // Bottom
            edgePaint.setShader(new LinearGradient(0, h, 0, h - thickness, cStart, cEnd, Shader.TileMode.CLAMP));
            canvas.drawRect(0, h - thickness, w, h, edgePaint);
            // Left
            edgePaint.setShader(new LinearGradient(0, 0, thickness, 0, cStart, cEnd, Shader.TileMode.CLAMP));
            canvas.drawRect(0, 0, thickness, h, edgePaint);
            // Right
            edgePaint.setShader(new LinearGradient(w, 0, w - thickness, 0, cStart, cEnd, Shader.TileMode.CLAMP));
            canvas.drawRect(w - thickness, 0, w, h, edgePaint);
        }
    }
}
