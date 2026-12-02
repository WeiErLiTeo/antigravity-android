# Archived Features (Not Compiled into APK)

This directory stores optional features that were removed from active builds during the **v2.37.0** upstream sync so the APK stays lightweight, fast, and aligned with upstream `Yhoanes/antigravity-android`.

Nothing inside `yhoanes/archived_features/` is compiled by `javac` or packaged into `assets/web/` by `yhoanes/tools/build_release_apk.sh`.

---

## 1. `legacy_i18n/` — Legacy Custom Chinese Translation Pack
- **Files**:
  - `agy_zh.js` — Legacy runtime DOM Chinese translation dictionary + regex translator + non-dictionary helpers.
  - `agy_i18n.js` — Legacy language switching wrapper (`window.__agyI18n`).
- **Why archived**: Replaced in v2.37.0 by upstream's official `web/src/patches/ui_i18n/` (compiled into `web/generated/patches/ui_i18n.js`) + `com.agy.i18n.AppLanguageManager` (trimmed to Simplified Chinese & English only, plus typing/scroll guards and compatibility shim for custom plugins).
- **What was KEPT in active builds**:
  1. Inline `<code>` double-tap quick copy + toast (`yhoanes/web/agy_enhancements.js`).
  2. Automatic `~/.gemini/config/rules/agy_zh_thinking_dispatch.md` & `AGENTS.md` Chinese thinking/dispatch rule sync (`com.agy.ru.AgyLang` + `AppLanguageManager.setMode()`).
  3. Swarm sidecar independent panel shell Chinese localization (`yhoanes/web/agy_swarm_zh.js` + `SidecarLoopbackProxy.java`).
  4. Main UI expanded thinking block online auto-translation via `/__agy_translate` + "查看原文 / 恢复中文" toggle (`yhoanes/web/agy_enhancements.js` + `TranslateProxy.java`).

---

## 2. `gemini_pet/` — Gemini Girl Composer Pet Widget
- **Files**:
  - `agy_gemini_pet.js` — Composer-docked interactive sprite widget (`agy-gemini-pet` extension).
  - `pet/*.webp` — 10 animation sprite sheets (`gemini_sit`, `gemini_idle_blink`, `gemini_peek`, `gemini_sleep`, `gemini_think`, `gemini_work_loop`, `gemini_celebrate`, `gemini_tap_react`, `gemini_drag`, `gemini_error`).
- **Why archived**: Removed from active UI, Settings › Appearance, Settings › Extensions, `index.html`, `agy_plugin_bridge.js`, and `CoreInstaller.java` extraction checks to save APK size and idle rendering overhead.
- **How to restore**:
  1. Copy `agy_gemini_pet.js` and `pet/` back into `yhoanes/web/`.
  2. Re-add `<script defer id="agy-gemini-pet-script" src="./agy_gemini_pet.js"></script>` in `yhoanes/web/index.html` and the `ensureScript` entry in `yhoanes/web/agy_plugin_bridge.js`.
  3. Optionally restore the Settings › Appearance toggle card from `wallpaper_liquid_glass/web/agy_brand_v23421_full_backup.js`.

---

## 3. `wallpaper_liquid_glass/` — Custom Image/Video Wallpaper & GLES 3.0 Liquid Glass
- **Files**:
  - `java/NativeWallpaperView.java` — Native Android image/looping-video background host view behind the transparent WebView.
  - `java/LiquidGlassGlRenderer.java` — OpenGL ES 3.0 QuartzCore-style optical edge refraction + dual-pass Gaussian frosted blur shader renderer.
  - `java/SidecarLoopbackProxy_wallpaper_snippet.java` — Transparent background injector for Swarm sidecar iframes.
  - `web/wallpaper_liquid_glass.css` — Full-interface transparency & liquid glass/fallback CSS rules (`html[data-agy-has-wallpaper="1"]`, extracted from `yhoanes/web/agy_ru.css`).
  - `web/agy_brand_v23421_full_backup.js` — Pre-cleanup snapshot of `yhoanes/web/agy_brand.js` containing the wallpaper picker, opacity/blur/mute sliders, Liquid Glass shader controls, and native glass rect tracker.
  - `web/patch_main_terminal_wallpaper_snippet.py` — Xterm transparent canvas patch for `patch_main.py`.
- **Why archived**: Removed from `MainActivity.java`, `AndroidBridge.java`, `AppHtmlInjector.java`, `LocalAssetServer.java`, `SidecarLoopbackProxy.java`, `agy_brand.js`, `agy_ru.js`, `agy_ru.css`, `agy_dashboard_ui.js`, and `patch_main.py` to simplify rendering and reduce GPU/memory usage.
- **How to restore**:
  1. Restore `NativeWallpaperView.java` and `LiquidGlassGlRenderer.java` into `yhoanes/app/src/main/java/com/agy/ui/wallpaper/`.
  2. Re-wire `MainActivity` root `FrameLayout` layering, `AndroidBridge` wallpaper/glass methods, `AppHtmlInjector` bridge stubs, and `LocalAssetServer` `/__agy_wallpaper/` route.
  3. Restore the CSS/JS blocks from `web/wallpaper_liquid_glass.css` and `web/agy_brand_v23421_full_backup.js`.
