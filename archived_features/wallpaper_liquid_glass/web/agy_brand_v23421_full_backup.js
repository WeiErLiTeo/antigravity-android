/* Full pre-cleanup snapshot of yhoanes/web/agy_brand.js (contains Wallpaper, Liquid Glass & Gemini Pet cards) */
/* Antigravity — Settings › Appearance › Customization (Antigravity branding).
 * Renders into the Appearance screen (main.js `wNb` calls
 * window.__agyBrandMount(el)). Controls:
 *   1. Logo pack picker (shown when AgyTools native bridge is available).
 *   2. Accent colour table — sets --primary / --primary-foreground live with
 *      priority over theme presets, and re-tints all in-app logos & buttons.
 *   3. Interface font selector with live preview. */
(function () {
  "use strict";
  if (window.__agyBrandReady) return;
  window.__agyBrandReady = true;

  var STORE_KEY = "agyBrandConfig";

  function lang() {
    try { return window.__agyI18n ? window.__agyI18n.getLanguage() : "en"; }
    catch (e) { return "en"; }
  }
  function T(_r, e) {
    var l = lang();
    if (l === "zh" && window.__agyZhTranslate) return window.__agyZhTranslate(e) || e;
    return e;
  }
  function T3(zh, _ru, en) {
    return lang() === "zh" ? zh : en;
  }

  function store(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } catch (e) {}
    return null;
  }

  /* ------------------------------------------------------------- catalog */
  var PACKS = [
    { id: "00_original",  ru: "Оригинал Antigravity", en: "Original Antigravity" },
    { id: "01_owl",       ru: "Сова",                 en: "Owl" },
    { id: "02_lynx",      ru: "Рысь",                 en: "Lynx" },
    { id: "03_lsx",       ru: "Монограмма LSX",       en: "LSX monogram" },
    { id: "04_angular_x", ru: "Угловой X",            en: "Angular X" }
  ];
  var DEFAULT_PACK = "00_original";

  var COLORS = [
    { hex: "#0b84ff", ru: "Синий",      en: "Blue" },
    { hex: "#3b82f6", ru: "Индиго",     en: "Indigo" },
    { hex: "#8b5cf6", ru: "Фиолетовый", en: "Violet" },
    { hex: "#ec4899", ru: "Розовый",    en: "Pink" },
    { hex: "#ef4444", ru: "Красный",    en: "Red" },
    { hex: "#f97316", ru: "Оранжевый",  en: "Orange" },
    { hex: "#f59e0b", ru: "Янтарный",   en: "Amber" },
    { hex: "#10b981", ru: "Изумрудный", en: "Emerald" },
    { hex: "#14b8a6", ru: "Бирюзовый",  en: "Teal" },
    { hex: "#64748b", ru: "Серый",      en: "Slate" },
    { hex: "#0ea5e9", ru: "Небесный",   en: "Sky" },
    { hex: "#a3e635", ru: "Лаймовый",   en: "Lime" }
  ];
  var DEFAULT_COLOR = "#0b84ff";

  var FONTS = [
    {
      id: "system",
      zh: "系统默认字体",
      ru: "Системный (По умолчанию)",
      en: "System (Default)",
      zhDesc: "跟随系统默认界面字体",
      enDesc: "Roboto / MiSans / UI",
      desc: "Roboto / MiSans / UI",
      family: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'MiSans', sans-serif",
      license: "System",
      isMono: false
    },
    {
      id: "inter",
      zh: "Inter",
      ru: "Inter",
      en: "Inter",
      zhDesc: "现代无衬线界面字体",
      enDesc: "Modern UI sans-serif",
      desc: "Современный UI-гротеск",
      family: "'Inter', system-ui, -apple-system, sans-serif",
      license: "SIL OFL 1.1",
      isMono: false
    },
    {
      id: "jetbrains_mono",
      zh: "JetBrains Mono",
      ru: "JetBrains Mono",
      en: "JetBrains Mono",
      zhDesc: "开发者等宽字体",
      enDesc: "Developer monospace font",
      desc: "Шрифт разработчиков",
      family: "'JetBrains Mono', ui-monospace, monospace",
      license: "SIL OFL 1.1",
      isMono: true
    },
    {
      id: "fira_code",
      zh: "Fira Code",
      ru: "Fira Code",
      en: "Fira Code",
      zhDesc: "带编程连字的等宽字体",
      enDesc: "Monospace with ligatures",
      desc: "Моноширинный с лигатурами",
      family: "'Fira Code', ui-monospace, monospace",
      license: "SIL OFL 1.1",
      isMono: true
    },
    {
      id: "roboto",
      zh: "Roboto",
      ru: "Roboto",
      en: "Roboto",
      zhDesc: "经典 Android 无衬线字体",
      enDesc: "Classic Android sans-serif",
      desc: "Классический Android",
      family: "'Roboto', 'RobotoFlex', sans-serif",
      license: "Apache 2.0",
      isMono: false
    },
    {
      id: "geist",
      zh: "Geist",
      ru: "Geist",
      en: "Geist",
      zhDesc: "简洁清晰的科技感字体",
      enDesc: "Clean technical sans-serif",
      desc: "Чистый технический",
      family: "'Geist', sans-serif",
      license: "SIL OFL 1.1",
      isMono: false
    },
    {
      id: "montserrat",
      zh: "Montserrat",
      ru: "Montserrat",
      en: "Montserrat",
      zhDesc: "几何风格无衬线字体",
      enDesc: "Geometric sans-serif",
      desc: "Геометрический гротеск",
      family: "'Montserrat', sans-serif",
      license: "SIL OFL 1.1",
      isMono: false
    },
    {
      id: "ubuntu",
      zh: "Ubuntu",
      ru: "Ubuntu",
      en: "Ubuntu",
      zhDesc: "人文风格无衬线字体",
      enDesc: "Humanist sans-serif",
      desc: "Гуманистический гротеск",
      family: "'Ubuntu', sans-serif",
      license: "Ubuntu Font Licence",
      isMono: false
    },
    {
      id: "pt_root_ui",
      zh: "PT Root UI",
      ru: "PT Root UI",
      en: "PT Root UI",
      zhDesc: "高清晰度界面无衬线字体",
      enDesc: "Crisp multi-script UI font",
      desc: "Создан для кириллицы",
      family: "'PT Root UI', 'PT Sans', sans-serif",
      license: "SIL OFL 1.1",
      isMono: false
    }
  ];
  var DEFAULT_FONT = "system";

  var DENSITIES = [
    {
      id: "compact",
      zh: "紧凑 (默认)",
      ru: "Компактный (По умолчанию)",
      en: "Compact (Default)",
      zhDesc: "还原紧凑比例，单屏显示更多对话内容",
      ruDesc: "Компактный масштаб, больше текста на экране",
      enDesc: "Compact scale, fits more content on screen"
    },
    {
      id: "standard",
      zh: "标准",
      ru: "Стандартный",
      en: "Standard",
      zhDesc: "适中的字号与控件间距",
      ruDesc: "Сбалансированный размер шрифта и отступов",
      enDesc: "Balanced text size and spacing"
    },
    {
      id: "large",
      zh: "宽松",
      ru: "Крупный",
      en: "Comfortable",
      zhDesc: "大号字号与更宽松的触控间距",
      ruDesc: "Крупный шрифт и увеличенные отступы",
      enDesc: "Larger text and touch spacing"
    }
  ];
  var DEFAULT_DENSITY = "compact";

  var POPUP_STYLES = [
    {
      id: "solid",
      ruTitle: "Сплошной",
      enTitle: "Solid",
      ruDesc: "Без размытия и прозрачности",
      enDesc: "No blur or transparency"
    }
  ];

  function normPopupStyle() {
    return "solid";
  }
  function getPopupStyle() {
    try {
      if (typeof window.__agyGetPopupStyle === "function") return normPopupStyle(window.__agyGetPopupStyle());
      store("agyPopupStyle", "solid");
    } catch (e) {}
    return "solid";
  }
  function setPopupStyle() {
    var next = "solid";
    try {
      if (typeof window.__agySetPopupStyle === "function") {
        next = window.__agySetPopupStyle("solid");
      } else {
        store("agyPopupStyle", next);
        if (document.documentElement) document.documentElement.setAttribute("data-agy-popup-style", next);
        if (typeof window.__agyUpdateGlassTheme === "function") window.__agyUpdateGlassTheme(true);
      }
    } catch (e) {}
    return next;
  }

  /* -------------------------------------------------------------- state */
  function loadCfg() {
    var raw = store(STORE_KEY);
    var savedFont = store("agyFontFamily");
    var savedDensity = store("agyUiDensity");
    var cfg = { pack: DEFAULT_PACK, color: DEFAULT_COLOR, recolorLogo: false, font: savedFont || DEFAULT_FONT, density: savedDensity || DEFAULT_DENSITY };
    if (raw) {
      try {
        var p = JSON.parse(raw);
        if (p && typeof p === "object") {
          if (p.pack) cfg.pack = p.pack;
          if (p.color) cfg.color = p.color;
          if (p.recolorLogo !== undefined) cfg.recolorLogo = !!p.recolorLogo;
          if (p.font) cfg.font = p.font;
          if (p.density) cfg.density = p.density;
        }
      } catch (e) {}
    }
    if (savedFont && FONTS.some(function (f) { return f.id === savedFont; })) cfg.font = savedFont;
    if (savedDensity && DENSITIES.some(function (d) { return d.id === savedDensity; })) cfg.density = savedDensity;
    if (!PACKS.some(function (p) { return p.id === cfg.pack; })) cfg.pack = DEFAULT_PACK;
    if (!COLORS.some(function (c) { return c.hex.toLowerCase() === String(cfg.color).toLowerCase(); })) cfg.color = DEFAULT_COLOR;
    if (!FONTS.some(function (f) { return f.id === cfg.font; })) cfg.font = DEFAULT_FONT;
    if (!DENSITIES.some(function (d) { return d.id === cfg.density; })) cfg.density = DEFAULT_DENSITY;
    return cfg;
  }
  var cfg = loadCfg();

  function saveCfg() {
    store(STORE_KEY, JSON.stringify(cfg));
    store("agyFontFamily", cfg.font);
    store("agyUiDensity", cfg.density);
  }

  function applyDensity(densityId) {
    var d = DENSITIES.filter(function (x) { return x.id === densityId; })[0] || DENSITIES[0];
    var root = document.documentElement;
    if (!root) return;
    root.setAttribute("data-agy-density", d.id);
  }
  window.__agyApplyDensity = applyDensity;

  window.__agyGetBrandAccent = function () {
    return cfg && cfg.color ? cfg.color : DEFAULT_COLOR;
  };

  /* --------------------------------------------------- wallpaper runtime */
  var WP_KEY = "agyWallpaperCfgV1";
  var GLASS_PRESETS = [
    { id: "clear", zh: "清透", ru: "Прозр.", en: "Clear" },
    { id: "regular", zh: "常规", ru: "Обычный", en: "Regular" },
    { id: "dark", zh: "深邃", ru: "Тёмный", en: "Dark" },
    { id: "prism", zh: "炫彩", ru: "Призма", en: "Prism" }
  ];
  var wpState = {
    meta: null,
    opacity: 0.35,
    blur: 0,
    muted: true,
    glassPreset: "clear",
    glassRefract: 38,
    glassBlur: 2.8
  };
  var lastBrandHostEl = null;

  function loadWpCfg() {
    var raw = store(WP_KEY);
    if (raw) {
      try {
        var p = JSON.parse(raw);
        if (p && typeof p === "object") {
          if (typeof p.opacity === "number" && isFinite(p.opacity)) {
            wpState.opacity = Math.max(0.08, Math.min(1, p.opacity));
          }
          if (typeof p.blur === "number" && isFinite(p.blur)) {
            wpState.blur = Math.max(0, Math.min(24, p.blur));
          }
          if (typeof p.muted === "boolean") {
            wpState.muted = p.muted;
          }
          if (typeof p.glassPreset === "string" && GLASS_PRESETS.some(function (g) { return g.id === p.glassPreset; })) {
            wpState.glassPreset = p.glassPreset;
          }
          if (typeof p.glassRefract === "number" && isFinite(p.glassRefract)) {
            wpState.glassRefract = Math.max(0, Math.min(60, p.glassRefract));
          }
          if (typeof p.glassBlur === "number" && isFinite(p.glassBlur)) {
            wpState.glassBlur = Math.max(0, Math.min(16, p.glassBlur));
          }
        }
      } catch (e) {}
    }
    try {
      if (window.Android && typeof window.Android.getWallpaperMeta === "function") {
        var mRaw = window.Android.getWallpaperMeta();
        if (mRaw) {
          var m = JSON.parse(mRaw);
          if (m && m.url) wpState.meta = m;
        }
      }
    } catch (e) {}
  }

  function saveWpCfg() {
    store(WP_KEY, JSON.stringify({
      opacity: wpState.opacity,
      blur: wpState.blur,
      muted: !!wpState.muted,
      glassPreset: wpState.glassPreset,
      glassRefract: wpState.glassRefract,
      glassBlur: wpState.glassBlur
    }));
  }

  function hasNativeWallpaper() {
    return !!(window.Android && typeof window.Android.setWallpaperStyle === "function");
  }

  function hasNativeGlass() {
    try {
      return !!(window.Android
        && typeof window.Android.isLiquidGlassActive === "function"
        && typeof window.Android.setGlassRects === "function"
        && window.Android.isLiquidGlassActive());
    } catch (e) {
      return false;
    }
  }

  function syncWallpaperVars() {
    var root = document.documentElement;
    if (root) {
      root.style.setProperty("--agy-wp-opacity", String(wpState.opacity));
      root.style.setProperty("--agy-wp-blur", wpState.blur + "px");
      var scale = wpState.blur > 0 ? (1 + wpState.blur * 0.008) : 1;
      root.style.setProperty("--agy-wp-scale", scale.toFixed(3));
    }
    try {
      var v = document.getElementById("agy-wallpaper-video");
      if (v) v.muted = !!wpState.muted;
    } catch (e) {}
    try {
      if (hasNativeWallpaper()) {
        window.Android.setWallpaperStyle(wpState.opacity, wpState.blur);
        if (typeof window.Android.setWallpaperMuted === "function") {
          window.Android.setWallpaperMuted(!!wpState.muted);
        }
        if (typeof window.Android.setLiquidGlassStyle === "function") {
          window.Android.setLiquidGlassStyle(wpState.glassPreset, wpState.glassRefract, wpState.glassBlur);
        }
      }
    } catch (e) {}
  }

  function setWallpaperPlayback(playing) {
    try {
      var v = document.getElementById("agy-wallpaper-video");
      if (!v) return;
      if (playing) {
        var pr = v.play();
        if (pr && typeof pr.catch === "function") pr.catch(function () {});
      } else {
        v.pause();
      }
    } catch (e) {}
  }

  /* ── Real-time QuartzCore Liquid Glass DOM-to-GLES Rect Syncer ── */
  var glassTrackingOn = false;
  var glassRafId = 0;
  var glassUntilMs = 0;
  var glassObserver = null;
  var lastPackedGlass = "";

  function isElementDisplayed(el) {
    return !!(el && el.isConnected && (el.offsetWidth > 0 || el.offsetHeight > 0));
  }

  function isOverlayVisible(el, vw, vh) {
    if (!el || !el.isConnected || !isElementDisplayed(el)) return false;
    if (el.getAttribute("aria-hidden") === "true") return false;
    try {
      if (el.closest('.settings-modal-backdrop[aria-hidden="true"]')) return false;
      var cs = getComputedStyle(el);
      if (!cs || cs.display === "none" || cs.visibility === "hidden") return false;
      var op = parseFloat(cs.opacity);
      if (isFinite(op) && op < 0.05) return false;
    } catch (e) {}
    var r = el.getBoundingClientRect();
    if (r.width < 28 || r.height < 20) return false;
    if (r.right <= 8 || r.left >= vw - 8 || r.bottom <= 8 || r.top >= vh - 8) return false;
    return true;
  }

  function pushGlassRect(parts, el, kind, defaultRad, vh, clipTop, clipBottom, sheetTop) {
    if (!el || !el.isConnected) return;
    if ((parts.length / 6) >= 32) return;
    var r = el.getBoundingClientRect();
    var minW = kind === 3 ? 20 : 36;
    var minH = kind === 3 ? 16 : (kind === 2 ? 26 : 18);
    if (r.width < minW || r.height < minH) return;
    if (r.bottom <= 0 || r.top >= vh) return;
    if (kind === 1 || kind === 2) {
      if (clipTop > 0 && r.bottom <= clipTop + 2) return;
      if (clipBottom > 0 && r.top >= clipBottom - 2) return;
    } else if (sheetTop > 0 && (r.top + r.height * 0.5) >= sheetTop - 4) {
      return;
    }
    var rad = defaultRad;
    try {
      var br = parseFloat(getComputedStyle(el).borderRadius);
      if (isFinite(br) && br > 1) rad = br;
    } catch (e) {}
    var cx = r.left + r.width * 0.5;
    var cy = r.top + r.height * 0.5;
    var hw = r.width * 0.5;
    var hh = r.height * 0.5;
    parts.push(cx.toFixed(1), cy.toFixed(1), hw.toFixed(1), hh.toFixed(1), rad.toFixed(1), String(kind));
  }

  function syncGlassRectsNow() {
    if (!glassTrackingOn || !hasNativeGlass()) return;
    var vw = window.innerWidth || 0;
    var vh = window.innerHeight || 0;
    if (vw < 10 || vh < 10) return;

    var coverPanels = [];
    var halfSheets = [];
    var popups = [];
    var sheetTop = -1;
    var coverMode = "";

    // 1. Context Dashboard sheet
    var pulseBackdrop = document.getElementById("agy-pulse-backdrop");
    if (pulseBackdrop && pulseBackdrop.classList.contains("open")) {
      var pulseSheet = document.getElementById("agy-pulse-sheet");
      if (isOverlayVisible(pulseSheet, vw, vh)) {
        coverPanels.push({ el: pulseSheet, kind: 4, rad: 18 });
        coverMode = "root";
      }
    }

    // 2. MCP / Customizations / Providers / Extensions modals
    var customModals = document.querySelectorAll(".agy-mcp-modal, .agy-cust-modal");
    for (var cm = 0; cm < customModals.length; cm++) {
      if (isOverlayVisible(customModals[cm], vw, vh)) {
        coverPanels.push({ el: customModals[cm], kind: 4, rad: 16 });
        coverMode = "root";
      }
    }

    // 3. Left conversation sidebar & Right aux/side-panel drawers
    var leftDrawer = document.querySelector('[data-testid="sidebar-popover-backdrop"] + [role="dialog"]');
    if (isOverlayVisible(leftDrawer, vw, vh)) {
      coverPanels.push({ el: leftDrawer, kind: 4, rad: 18 });
      coverMode = "root";
    }
    var rightDrawers = document.querySelectorAll('[data-testid="side-panel-popover"] > .z-\\[6000\\], [data-testid="aux-popover"] > .z-\\[6000\\]');
    for (var rd = 0; rd < rightDrawers.length; rd++) {
      if (isOverlayVisible(rightDrawers[rd], vw, vh)) {
        coverPanels.push({ el: rightDrawers[rd], kind: 4, rad: 18 });
        if (!coverMode) coverMode = "drawer";
      }
    }

    // 4. Bottom sheets (Model Selector, Settings, Action Sheets)
    var bottomSheets = document.querySelectorAll('[data-testid="bottom-sheet"]');
    for (var bs = 0; bs < bottomSheets.length; bs++) {
      var sh = bottomSheets[bs];
      if (!isOverlayVisible(sh, vw, vh)) continue;
      if (sh.classList.contains("agy-compact-sheet")) {
        popups.push({ el: sh, kind: 3, rad: 14 });
        continue;
      }
      var shr = sh.getBoundingClientRect();
      var isModelSel = !!sh.querySelector('[data-testid*="model-selector"]');
      if (isModelSel && shr.top > 48) {
        if (sheetTop < 0 || shr.top < sheetTop) sheetTop = shr.top;
        halfSheets.push({ el: sh, kind: 4, rad: 18 });
      } else {
        coverPanels.push({ el: sh, kind: 4, rad: 18 });
        coverMode = "root";
      }
    }

    // 5. Generic dialogs & Settings container
    var dialogs = document.querySelectorAll('[role="dialog"], [data-radix-dialog-content], .agy-dialog.settings-modal-container');
    for (var j = 0; j < dialogs.length; j++) {
      var d = dialogs[j];
      if (d === leftDrawer || d.matches('[data-testid="bottom-sheet"]')) continue;
      if (!isOverlayVisible(d, vw, vh)) continue;
      if (d.getAttribute("data-testid") === "overview-panel-host-overlay") {
        if (d.hasAttribute("data-ending-style")) continue;
        coverPanels.push({ el: d, kind: 4, rad: 12 });
        if (!coverMode) coverMode = "overview";
        continue;
      }
      var dr = d.getBoundingClientRect();
      if (dr.height >= vh * 0.48 || dr.width >= vw * 0.70 || d.classList.contains("settings-modal-container")) {
        coverPanels.push({ el: d, kind: 4, rad: 16 });
        coverMode = "root";
      } else {
        popups.push({ el: d, kind: 4, rad: 16 });
      }
    }

    // 6. Floating menus, selects, Shield/Subagent popovers
    var floaters = document.querySelectorAll(
      '[role="menu"], [data-select-popup], [data-mention-menu], [data-testid="context-menu-popup"], [data-radix-menu-content], [data-radix-select-content], .agy-pv-ddlist, #agy-shield, #agy-subagents-popover, #agy-font-dropdown'
    );
    for (var f = 0; f < floaters.length; f++) {
      var fl = floaters[f];
      if (!isOverlayVisible(fl, vw, vh)) continue;
      var fr = fl.getBoundingClientRect();
      popups.push({ el: fl, kind: fr.height > 260 ? 4 : 3, rad: 12 });
    }

    var composerCard = !coverMode
      ? document.querySelector('[data-testid="agent-input-box"] .surface-composer > .surface-composer-card')
      : null;
    var compRect = isElementDisplayed(composerCard) ? composerCard.getBoundingClientRect() : null;

    var vp = !coverMode ? document.querySelector('[data-testid="autoscroll-viewport"]') : null;
    var vpRect = vp ? vp.getBoundingClientRect() : null;
    var clipTop = -1;
    var clipBottom = -1;
    if (vpRect) {
      clipTop = Math.max(0, vpRect.top);
      clipBottom = compRect ? Math.min(vpRect.bottom, compRect.top + 8) : vpRect.bottom;
      if (sheetTop > 0) clipBottom = Math.min(clipBottom, sheetTop);
    }

    var root = document.documentElement;
    if (root) {
      if (coverMode) {
        if (root.getAttribute("data-agy-modal-cover") !== coverMode) {
          root.setAttribute("data-agy-modal-cover", coverMode);
        }
      } else if (root.hasAttribute("data-agy-modal-cover")) {
        root.removeAttribute("data-agy-modal-cover");
      }
      if (sheetTop > 0 && !coverMode) {
        var msLocalTop = vpRect ? Math.max(0, Math.round(sheetTop - vpRect.top)) : Math.round(sheetTop);
        var msTopStr = msLocalTop + "px";
        if (root.getAttribute("data-agy-ms-open") !== "1") {
          root.setAttribute("data-agy-ms-open", "1");
        }
        if (root.style.getPropertyValue("--agy-ms-top") !== msTopStr) {
          root.style.setProperty("--agy-ms-top", msTopStr);
        }
      } else {
        if (root.hasAttribute("data-agy-ms-open")) {
          root.removeAttribute("data-agy-ms-open");
        }
        if (root.style.getPropertyValue("--agy-ms-top")) {
          root.style.removeProperty("--agy-ms-top");
        }
      }
    }

    var parts = [];
    if (!coverMode) {
      // 1. AI response cards
      var aiCards = document.querySelectorAll('[data-testid="agent-response"]');
      for (var a = 0; a < aiCards.length && (parts.length / 6) < 24; a++) {
        var ac = aiCards[a];
        if (!ac.querySelector('[data-step-list]:not(:empty), [data-step-rows]:not(:empty)') && ac.offsetHeight < 28) continue;
        pushGlassRect(parts, ac, 2, 16, vh, clipTop, clipBottom, sheetTop);
      }
      // 1b. Home screen announcement/tip cards
      var tipCards = document.querySelectorAll('.agy-home .agy-tip-card');
      for (var tc = 0; tc < tipCards.length && (parts.length / 6) < 25; tc++) {
        pushGlassRect(parts, tipCards[tc], 2, 14, vh, -1, -1, sheetTop);
      }
      // 2. User bubbles
      var uBubbles = document.querySelectorAll('.agy-user-bubble');
      for (var u = 0; u < uBubbles.length && (parts.length / 6) < 27; u++) {
        pushGlassRect(parts, uBubbles[u], 1, 18, vh, clipTop, clipBottom, sheetTop);
      }
      // 3. Scroll-to-bottom floating circle button
      var scrollBtns = document.querySelectorAll('.agy-scroll-bottom');
      for (var sb = 0; sb < scrollBtns.length && (parts.length / 6) < 28; sb++) {
        try {
          var cs = getComputedStyle(scrollBtns[sb]);
          if (parseFloat(cs.opacity) < 0.18 || cs.pointerEvents === "none") continue;
          pushGlassRect(parts, scrollBtns[sb], 3, 16, vh, -1, -1, sheetTop);
        } catch (e) {}
      }
      // 4. Pulse dock pill
      var pulsePill = document.getElementById("agy-pulse-pill");
      if (isElementDisplayed(pulsePill) && (parts.length / 6) < 29) {
        pushGlassRect(parts, pulsePill, 3, 13, vh, -1, -1, sheetTop);
      }
      // 5. Composer card
      if (compRect && (parts.length / 6) < 30) {
        pushGlassRect(parts, composerCard, 0, 20, vh, -1, -1, sheetTop);
      }
    }

    for (var hs = 0; hs < halfSheets.length; hs++) {
      pushGlassRect(parts, halfSheets[hs].el, halfSheets[hs].kind, halfSheets[hs].rad, vh, -1, -1, -1);
    }
    for (var cp = 0; cp < coverPanels.length; cp++) {
      pushGlassRect(parts, coverPanels[cp].el, coverPanels[cp].kind, coverPanels[cp].rad, vh, -1, -1, -1);
    }
    for (var pp = 0; pp < popups.length; pp++) {
      pushGlassRect(parts, popups[pp].el, popups[pp].kind, popups[pp].rad, vh, -1, -1, -1);
    }

    var count = (parts.length / 6) | 0;
    var packed = parts.join(",");
    sendGlassPayload(packed, count, vw, clipTop, clipBottom);
  }

  function sendGlassPayload(packed, count, vw, clipTop, clipBottom) {
    var key = vw + "|" + clipTop.toFixed(1) + "|" + clipBottom.toFixed(1) + "|" + count + "|" + packed;
    if (key === lastPackedGlass) return;
    lastPackedGlass = key;
    try {
      window.Android.setGlassRects(packed, count, vw, clipTop, clipBottom);
    } catch (e) {}
  }

  function glassRafLoop() {
    glassRafId = 0;
    if (!glassTrackingOn) return;
    syncGlassRectsNow();
    if (performance.now() < glassUntilMs) {
      glassRafId = requestAnimationFrame(glassRafLoop);
    }
  }

  function scheduleGlassSync(durationMs) {
    if (!glassTrackingOn) return;
    var target = performance.now() + (durationMs || 380);
    if (target > glassUntilMs) glassUntilMs = target;
    if (!glassRafId) {
      glassRafId = requestAnimationFrame(glassRafLoop);
    }
  }

  function onGlassDomEvent() {
    scheduleGlassSync(480);
  }

  function startGlassTracking() {
    if (glassTrackingOn) {
      scheduleGlassSync(320);
      return;
    }
    glassTrackingOn = true;
    lastPackedGlass = "";
    document.addEventListener("scroll", onGlassDomEvent, { capture: true, passive: true });
    window.addEventListener("resize", onGlassDomEvent, { passive: true });
    window.addEventListener("transitionend", onGlassDomEvent, { capture: true, passive: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", onGlassDomEvent, { passive: true });
      window.visualViewport.addEventListener("scroll", onGlassDomEvent, { passive: true });
    }
    try {
      var targetNode = document.body || document.documentElement || document.getElementById("root");
      if (targetNode && typeof MutationObserver === "function") {
        glassObserver = new MutationObserver(function () {
          scheduleGlassSync(320);
        });
        glassObserver.observe(targetNode, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ["class", "style", "data-state", "aria-hidden", "open", "data-starting-style", "data-ending-style"]
        });
      }
    } catch (e) {}
    scheduleGlassSync(600);
  }

  function stopGlassTracking() {
    if (!glassTrackingOn) return;
    glassTrackingOn = false;
    if (glassRafId) {
      cancelAnimationFrame(glassRafId);
      glassRafId = 0;
    }
    document.removeEventListener("scroll", onGlassDomEvent, { capture: true });
    window.removeEventListener("resize", onGlassDomEvent);
    window.removeEventListener("transitionend", onGlassDomEvent, { capture: true });
    if (window.visualViewport) {
      window.visualViewport.removeEventListener("resize", onGlassDomEvent);
      window.visualViewport.removeEventListener("scroll", onGlassDomEvent);
    }
    if (glassObserver) {
      try { glassObserver.disconnect(); } catch (e) {}
      glassObserver = null;
    }
    lastPackedGlass = "";
    try {
      if (document.documentElement) {
        document.documentElement.removeAttribute("data-agy-modal-cover");
        document.documentElement.removeAttribute("data-agy-ms-open");
        document.documentElement.style.removeProperty("--agy-ms-top");
      }
    } catch (e) {}
    try {
      if (window.Android && typeof window.Android.setGlassRects === "function") {
        window.Android.setGlassRects("", 0, window.innerWidth || 0, -1, -1);
      }
    } catch (e) {}
  }

  function syncIframeWallpaperState() {
    var active = !!(wpState.meta && wpState.meta.url);
    try {
      var frames = document.querySelectorAll("iframe");
      for (var i = 0; i < frames.length; i++) {
        try {
          if (frames[i].contentWindow) {
            frames[i].contentWindow.postMessage({ type: "agy-wallpaper-state", active: active }, "*");
          }
        } catch (e) {}
      }
    } catch (e) {}
  }
  document.addEventListener("load", function (e) {
    if (e && e.target && e.target.tagName === "IFRAME") {
      syncIframeWallpaperState();
    }
  }, true);

  window.__agyOnGlassSupportChanged = function (supported) {
    var root = document.documentElement;
    if (!root) return;
    if (supported && wpState.meta && wpState.meta.url) {
      root.setAttribute("data-agy-native-glass", "1");
      startGlassTracking();
    } else {
      root.removeAttribute("data-agy-native-glass");
      stopGlassTracking();
    }
    try { if (typeof window.__agyUpdateGlassTheme === "function") window.__agyUpdateGlassTheme(true); } catch (e) {}
  };

  function applyWallpaper() {
    var root = document.documentElement;
    var body = document.body;
    if (!root) return;
    syncWallpaperVars();

    var existing = document.getElementById("agy-wallpaper-layer");
    if (!wpState.meta || !wpState.meta.url) {
      root.removeAttribute("data-agy-has-wallpaper");
      root.removeAttribute("data-agy-native-glass");
      root.removeAttribute("data-agy-modal-cover");
      root.removeAttribute("data-agy-ms-open");
      root.style.removeProperty("--agy-ms-top");
      stopGlassTracking();
      syncIframeWallpaperState();
      try { if (typeof window.__agyUpdateGlassTheme === "function") window.__agyUpdateGlassTheme(true); } catch (e) {}
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }

    root.setAttribute("data-agy-has-wallpaper", "1");
    if (hasNativeGlass()) {
      root.setAttribute("data-agy-native-glass", "1");
      startGlassTracking();
    } else {
      root.removeAttribute("data-agy-native-glass");
      stopGlassTracking();
    }
    syncIframeWallpaperState();
    try { if (typeof window.__agyUpdateGlassTheme === "function") window.__agyUpdateGlassTheme(true); } catch (e) {}

    // On Android, NativeWallpaperView renders both images and hardware-decoded videos
    // beneath the transparent WebView (and behind the IME keyboard), eliminating WebView
    // video poster icons and codec failures. Never mount a duplicate DOM <video>.
    if (hasNativeWallpaper()) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }

    if (!body) return;
    var layer = existing;
    if (!layer) {
      layer = document.createElement("div");
      layer.id = "agy-wallpaper-layer";
      layer.setAttribute("aria-hidden", "true");
      body.insertBefore(layer, body.firstChild);
    }

    var targetUrl = String(wpState.meta.url);
    var isVideo = wpState.meta.type === "video" || /^video\//i.test(String(wpState.meta.mime || ""));
    if (layer.getAttribute("data-wp-url") === targetUrl && layer.getAttribute("data-wp-type") === (isVideo ? "video" : "image")) {
      setWallpaperPlayback(!document.hidden);
      return;
    }

    layer.innerHTML = "";
    layer.setAttribute("data-wp-url", targetUrl);
    layer.setAttribute("data-wp-type", isVideo ? "video" : "image");

    if (isVideo) {
      var video = document.createElement("video");
      video.id = "agy-wallpaper-video";
      video.src = targetUrl;
      video.poster = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
      video.style.opacity = "0";
      video.autoplay = true;
      video.loop = true;
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.setAttribute("playsinline", "");
      video.setAttribute("webkit-playsinline", "");
      video.setAttribute("muted", "");
      video.setAttribute("loop", "");
      video.setAttribute("autoplay", "");
      video.preload = "auto";
      video.addEventListener("playing", function () {
        video.style.opacity = "";
      });
      video.addEventListener("ended", function () {
        try {
          video.currentTime = 0;
          var p = video.play();
          if (p && typeof p.catch === "function") p.catch(function () {});
        } catch (e) {}
      });
      video.addEventListener("canplay", function () {
        if (!document.hidden) setWallpaperPlayback(true);
      });
      layer.appendChild(video);
      if (!document.hidden) setWallpaperPlayback(true);
    } else {
      var img = document.createElement("img");
      img.id = "agy-wallpaper-img";
      img.src = targetUrl;
      img.alt = "";
      img.decoding = "async";
      layer.appendChild(img);
    }
  }

  window.__agyOnWallpaperSelected = function (rawJson) {
    try {
      var data = typeof rawJson === "string" ? JSON.parse(rawJson) : rawJson;
      if (data && data.ok && data.url) {
        wpState.meta = data;
        applyWallpaper();
        if (lastBrandHostEl && lastBrandHostEl.isConnected) {
          render(lastBrandHostEl);
        }
        var s = document.getElementById("agy-brand-status");
        if (s) {
          s.textContent = T3(
            data.type === "video" ? "已应用动态视频壁纸" : "已应用背景图片壁纸",
            "Обои применены",
            data.type === "video" ? "Video wallpaper applied" : "Image wallpaper applied"
          );
          s.style.color = "#10b981";
        }
      } else if (data && data.error) {
        var se = document.getElementById("agy-brand-status");
        if (se) {
          se.textContent = T3("壁纸导入失败：", "Ошибка: ", "Wallpaper failed: ") + data.error;
          se.style.color = "#ef4444";
        }
      }
    } catch (e) {}
  };

  document.addEventListener("visibilitychange", function () {
    setWallpaperPlayback(!document.hidden);
  });
  window.addEventListener("agy:host-pause", function () { setWallpaperPlayback(false); });
  window.addEventListener("agy:host-stop", function () { setWallpaperPlayback(false); });
  window.addEventListener("agy:host-resume", function () { setWallpaperPlayback(true); });
  loadWpCfg();

  /* -------------------------------------------------------- font apply */
  function applyFont(fontId) {
    var f = FONTS.filter(function (x) { return x.id === fontId; })[0] || FONTS[0];
    var root = document.documentElement;
    var body = document.body;
    if (!root) return;
    var styleEl = document.getElementById("agy-font-override-css");
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "agy-font-override-css";
      (document.head || root).appendChild(styleEl);
    }
    if (f.id === "system") {
      styleEl.textContent = "";
      root.style.removeProperty("--default-font-family");
      root.style.removeProperty("--font-sans");
      root.style.removeProperty("--vscode-font-family");
      if (body) body.style.removeProperty("font-family");
    } else {
      var cssRule =
        ":root, html, body, button, input, select, textarea, .font-sans {\n" +
        "  --default-font-family: " + f.family + " !important;\n" +
        "  --font-sans: " + f.family + " !important;\n" +
        "  --vscode-font-family: " + f.family + " !important;\n" +
        "  font-family: " + f.family + " !important;\n" +
        "}\n";
      if (f.isMono) {
        cssRule +=
          "code, pre, .font-mono {\n" +
          "  --default-mono-font-family: " + f.family + " !important;\n" +
          "  --font-mono: " + f.family + " !important;\n" +
          "  --editor-font-family: " + f.family + " !important;\n" +
          "  font-family: " + f.family + " !important;\n" +
          "}\n";
      }
      styleEl.textContent = cssRule;
    }
  }
  window.__agyApplyFont = applyFont;

  /* ------------------------------------------------------- colour apply */
  function hexToRgb(hex) {
    var h = String(hex).replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) return { r: 11, g: 132, b: 255 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function luminance(hex) {
    var c = hexToRgb(hex);
    function lin(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  }
  function contrastText(hex) { return luminance(hex) > 0.45 ? "#111111" : "#ffffff"; }

  function applyColor(hex) {
    var root = document.documentElement;
    if (!root || !root.style) return;
    var fg = contrastText(hex);
    root.style.setProperty("--primary", hex);
    root.style.setProperty("--primary-foreground", fg);
    root.style.setProperty("--color-primary", hex);
    root.style.setProperty("--color-primary-foreground", fg);
    root.style.setProperty("--accent", hex);
    root.style.setProperty("--brand-accent", hex);

    try {
      var st = document.getElementById("agy-brand-accent-css");
      if (!st) {
        st = document.createElement("style");
        st.id = "agy-brand-accent-css";
        (document.head || root).appendChild(st);
      }
      var css =
        ":root, html, body {\n" +
        "  --primary: " + hex + " !important;\n" +
        "  --primary-foreground: " + fg + " !important;\n" +
        "  --color-primary: " + hex + " !important;\n" +
        "  --color-primary-foreground: " + fg + " !important;\n" +
        "  --accent: " + hex + " !important;\n" +
        "  --brand-accent: " + hex + " !important;\n" +
        "}\n" +
        ".ripple-container .ripple {\n" +
        "  border-color: " + hex + " !important;\n" +
        "}\n";
      if (cfg.recolorLogo) {
        css +=
          ".google-symbols,\n" +
          "[data-testid=\"app-icon-new-conversation-button\"] svg,\n" +
          "[data-testid=\"sidebar-header-logo\"] svg,\n" +
          ".floating-icon,\n" +
          ".animated-logo-container svg,\n" +
          "button[aria-selected=\"true\"] svg,\n" +
          "button[data-state=\"active\"] svg,\n" +
          "[role=\"tab\"][aria-selected=\"true\"] svg,\n" +
          "nav button svg,\n" +
          "header button svg {\n" +
          "  color: " + hex + " !important;\n" +
          "}\n" +
          "[data-testid=\"app-icon-new-conversation-button\"] svg path,\n" +
          ".floating-icon path {\n" +
          "  fill: " + hex + " !important;\n" +
          "}\n";
      }
      st.textContent = css;
    } catch (e) {}
  }

  /* --------------------------------------------------------- logo apply */
  function bridge() {
    return window.AgyTools && typeof window.AgyTools.start === "function" ? window.AgyTools : null;
  }
  function applyLogo(packId, after) {
    var b = bridge();
    if (!b) { if (after) after(false); return; }
    var id = b.start("brand", packId + "@" + String(cfg.color || "").replace("#", ""));
    if (!id || /^ERR/.test(String(id))) { if (after) after(false); return; }
    var tries = 0;
    (function tick() {
      tries++;
      var r = {};
      try { r = JSON.parse(b.read(id) || "{}"); } catch (e) {}
      if (r.rc !== undefined && r.rc !== "") {
        if (after) after(String(r.rc) === "0");
        return;
      }
      if (tries > 240) { if (after) after(false); return; }
      setTimeout(tick, 250);
    })();
  }

  function persistForBuild() {
    try {
      var b = bridge();
      if (!b) return;
      b.start("brand", cfg.pack + "@" + String(cfg.color || "").replace("#", ""));
    } catch (e) {}
  }

  /* --------------------------------------------------------------- UI */
  function makeCard() {
    var c = document.createElement("div");
    c.style.cssText = "background:rgba(255,255,255,.025);border:1px solid rgba(127,127,127,.18);" +
      "border-radius:16px;padding:16px;margin-bottom:12px";
    return c;
  }
  function makeTitle(text) {
    var t = document.createElement("div");
    t.style.cssText = "font-size:16px;font-weight:600;color:var(--foreground,#eee);margin-bottom:4px";
    t.textContent = text;
    return t;
  }
  function makeNote(text) {
    var n = document.createElement("div");
    n.style.cssText = "font-size:12.5px;line-height:1.5;color:#999;margin-bottom:12px";
    n.textContent = text;
    return n;
  }

  function render(el) {
    el.innerHTML = "";
    var hasTools = !!bridge();

    /* ── header ── */
    var header = document.createElement("div");
    header.style.cssText = "font-size:18px;font-weight:600;color:var(--foreground,#eee);margin-bottom:12px";
    header.textContent = T("Кастомизация", "Customization");
    el.appendChild(header);

    /* ── Card 1: logo pack (only when AgyTools is present) ── */
    if (hasTools) {
      var c1 = makeCard();
      c1.appendChild(makeTitle(T("Логотип", "Logo")));
      c1.appendChild(makeNote(T(
        "Оригинал Antigravity, сова, рысь, монограмма LSX или угловой X. Сразу меняет логотип в шапке, на экране входа, сплэш-скрине и иконку приложения на рабочем столе.",
        "Original Antigravity, owl, lynx, LSX monogram or angular X. Immediately updates the header logo, login screen, splash screen and home-screen app icon."
      )));

      var grid = document.createElement("div");
      grid.style.cssText = "display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:10px";

      PACKS.forEach(function (p) {
        var selected = cfg.pack === p.id;
        var cell = document.createElement("button");
        cell.type = "button";
        cell.style.cssText = "position:relative;display:flex;flex-direction:column;align-items:center;gap:8px;" +
          "padding:12px 8px;border-radius:14px;cursor:pointer;font:inherit;text-align:center;" +
          "border:1px solid " + (selected ? cfg.color : "rgba(127,127,127,.22)") + ";" +
          "background:" + (selected ? "color-mix(in srgb, " + cfg.color + " 14%, transparent)" : "rgba(255,255,255,.02)") + ";" +
          "transition:border-color .15s, background .15s";

        var iconWrap = document.createElement("div");
        iconWrap.style.cssText = "width:56px;height:56px;display:flex;align-items:center;justify-content:center;pointer-events:none";
        if (typeof window.__agyBrandSvgMarkup === "function") {
          iconWrap.innerHTML = window.__agyBrandSvgMarkup(p.id, cfg.recolorLogo ? cfg.color : null, 52);
        }
        cell.appendChild(iconWrap);

        var lbl = document.createElement("div");
        lbl.style.cssText = "font-size:12.5px;line-height:1.3;color:var(--foreground,#ddd)";
        lbl.textContent = T(p.ru, p.en);
        cell.appendChild(lbl);

        if (selected) {
          var tick = document.createElement("span");
          tick.style.cssText = "position:absolute;top:6px;right:8px;font-size:11px;color:" + cfg.color;
          tick.textContent = "✓";
          cell.appendChild(tick);
        }

        cell.onclick = function () {
          if (cfg.pack === p.id) return;
          cfg.pack = p.id;
          saveCfg();
          try {
            window.dispatchEvent(new CustomEvent("agy:brand-changed", { detail: { pack: p.id, color: cfg.color } }));
          } catch (e) {}
          render(el);
          try {
            if (window.AgyTools && typeof window.AgyTools.switchIconPack === "function") {
              window.AgyTools.switchIconPack(p.id);
            }
          } catch (e) {}
          applyLogo(cfg.pack, function (ok) {
            var s = document.getElementById("agy-brand-status");
            if (!s) return;
            s.textContent = ok
              ? T("Логотип и иконка рабочего стола обновлены.",
                  "Logo and home-screen icon updated.")
              : T("Логотип обновлён.",
                  "Logo updated.");
            s.style.color = "#10b981";
          });
        };
        grid.appendChild(cell);
      });
      c1.appendChild(grid);
      el.appendChild(c1);
    }

    /* ── Card 2: accent colour ── */
    var c2 = makeCard();
    c2.appendChild(makeTitle(T("Цвет интерфейса и кнопок", "UI and button colour")));
    c2.appendChild(makeNote(T(
      "Акцентный цвет: задаёт тон кнопок, активных элементов и интерфейсных акцентов.",
      "Accent colour: sets the tint for buttons, active controls and UI accents."
    )));

    /* Switch: Recolor logos & icons */
    var toggleRow = document.createElement("label");
    toggleRow.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;" +
      "background:rgba(255,255,255,.03);border:1px solid rgba(127,127,127,.18);border-radius:12px;margin-bottom:14px;cursor:pointer";

    var toggleInfo = document.createElement("div");
    toggleInfo.style.cssText = "display:flex;flex-direction:column;gap:2px";
    var toggleTitle = document.createElement("div");
    toggleTitle.style.cssText = "font-size:13.5px;font-weight:600;color:var(--foreground,#eee)";
    toggleTitle.textContent = T("Перекрашивать логотипы и значки", "Recolor logos and icons");
    var toggleDesc = document.createElement("div");
    toggleDesc.style.cssText = "font-size:11.5px;color:#999;line-height:1.35";
    toggleDesc.textContent = T(
      "Если включено — логотипы в интерфейсе (шапка, вход, сплэш) перекрашиваются в выбранный акцентный цвет",
      "When on — in-app logos and icons are tinted with the selected accent colour"
    );
    toggleInfo.appendChild(toggleTitle);
    toggleInfo.appendChild(toggleDesc);
    toggleRow.appendChild(toggleInfo);

    var toggleSwitch = document.createElement("input");
    toggleSwitch.type = "checkbox";
    toggleSwitch.checked = !!cfg.recolorLogo;
    toggleSwitch.style.cssText = "width:20px;height:20px;accent-color:" + cfg.color + ";cursor:pointer;flex-shrink:0";
    toggleSwitch.onchange = function () {
      cfg.recolorLogo = toggleSwitch.checked;
      saveCfg();
      applyColor(cfg.color);
      try {
        window.dispatchEvent(new CustomEvent("agy:brand-changed", { detail: { pack: cfg.pack, color: cfg.color, recolorLogo: cfg.recolorLogo } }));
      } catch (e) {}
      render(el);
    };
    toggleRow.appendChild(toggleSwitch);
    c2.appendChild(toggleRow);

    var sw = document.createElement("div");
    sw.style.cssText = "display:grid;grid-template-columns:repeat(auto-fill,minmax(44px,1fr));gap:8px";

    COLORS.forEach(function (c) {
      var selected = cfg.color.toLowerCase() === c.hex.toLowerCase();
      var b = document.createElement("button");
      b.type = "button";
      b.title = T(c.ru, c.en) + " " + c.hex;
      b.setAttribute("aria-label", T(c.ru, c.en));
      b.style.cssText = "position:relative;width:100%;aspect-ratio:1;border-radius:12px;cursor:pointer;" +
        "border:2px solid " + (selected ? "var(--foreground,#eee)" : "transparent") + ";" +
        "background:" + c.hex + ";padding:0;transition:transform .12s";
      b.onmousedown = function () { b.style.transform = "scale(.92)"; };
      b.onmouseup = b.onmouseleave = function () { b.style.transform = ""; };
      b.onclick = function () {
        if (cfg.color.toLowerCase() === c.hex.toLowerCase()) return;
        cfg.color = c.hex;
        saveCfg();
        persistForBuild();
        applyColor(c.hex);
        try {
          window.dispatchEvent(new CustomEvent("agy:brand-changed", { detail: { pack: cfg.pack, color: c.hex } }));
        } catch (e) {}
        render(el);
        var s = document.getElementById("agy-brand-status");
        if (s) {
          s.textContent = T("Акцентный цвет применён: ", "Accent colour applied: ") + c.hex.toUpperCase();
          s.style.color = "#10b981";
        }
      };
      sw.appendChild(b);
    });
    c2.appendChild(sw);

    /* current colour chip + hex */
    var cur = document.createElement("div");
    cur.style.cssText = "display:flex;align-items:center;gap:10px;margin-top:12px;font-size:13px;color:#999";
    var chip = document.createElement("span");
    chip.style.cssText = "width:18px;height:18px;border-radius:6px;background:" + cfg.color +
      ";border:1px solid rgba(127,127,127,.3);flex-shrink:0";
    cur.appendChild(chip);
    var curTxt = document.createElement("span");
    curTxt.style.cssText = "font-family:ui-monospace,monospace";
    curTxt.textContent = cfg.color.toUpperCase();
    cur.appendChild(curTxt);
    c2.appendChild(cur);
    el.appendChild(c2);

    /* ── Card 2.2: Background Wallpaper (Image & Looping Video) ── */
    var hasWpBridge = !!(window.Android && typeof window.Android.pickWallpaper === "function");
    if (hasWpBridge) {
      var cWp = makeCard();
      cWp.appendChild(makeTitle(T3("背景壁纸（图片 / 循环视频）", "Фоновые обои", "Background wallpaper")));
      cWp.appendChild(makeNote(T3(
        "从系统相册选择图片或视频作为聊天与主界面背景。视频会自动无缝循环播放，切到后台自动暂停省电；可自由调节透明度、模糊度与视频声音开关。",
        "Выберите фото или видео из галереи для фона интерфейса.",
        "Pick an image or looping video from the system gallery as your app background. Videos auto-loop and pause in the background, with opacity, blur, and sound controls."
      )));

      var wpBtnRow = document.createElement("div");
      wpBtnRow.style.cssText = "display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px";

      var pickBtn = document.createElement("button");
      pickBtn.type = "button";
      pickBtn.style.cssText = "padding:8px 14px;border-radius:10px;border:1px solid " + cfg.color + ";" +
        "background:" + cfg.color + ";color:" + contrastText(cfg.color) + ";font:inherit;font-size:13px;font-weight:600;cursor:pointer";
      pickBtn.textContent = wpState.meta && wpState.meta.url
        ? T3("更换图片 / 视频壁纸", "Сменить обои", "Change image / video")
        : T3("从相册选择图片 / 视频", "Выбрать фото / видео", "Choose image / video");
      pickBtn.onclick = function () {
        try { window.Android.pickWallpaper(); } catch (e) {}
      };
      wpBtnRow.appendChild(pickBtn);

      if (wpState.meta && wpState.meta.url) {
        var clearBtn = document.createElement("button");
        clearBtn.type = "button";
        clearBtn.style.cssText = "padding:8px 12px;border-radius:10px;border:1px solid rgba(239,68,68,.4);" +
          "background:rgba(239,68,68,.12);color:#f87171;font:inherit;font-size:12.5px;font-weight:500;cursor:pointer";
        clearBtn.textContent = T3("清除壁纸", "Убрать обои", "Clear wallpaper");
        clearBtn.onclick = function () {
          try { if (window.Android && window.Android.clearWallpaper) window.Android.clearWallpaper(); } catch (e) {}
          wpState.meta = null;
          applyWallpaper();
          render(el);
          var s = document.getElementById("agy-brand-status");
          if (s) {
            s.textContent = T3("已恢复默认纯色背景", "Обои удалены", "Wallpaper cleared");
            s.style.color = "#10b981";
          }
        };
        wpBtnRow.appendChild(clearBtn);
      }
      cWp.appendChild(wpBtnRow);

      var wpInfo = document.createElement("div");
      wpInfo.style.cssText = "font-size:12px;color:#999;margin-bottom:10px";
      if (wpState.meta && wpState.meta.url) {
        var wpTypeLbl = wpState.meta.type === "video"
          ? T3("动态视频壁纸（循环播放中）", "Видео-обои", "Looping video wallpaper")
          : T3("静态图片壁纸", "Фото-обои", "Image wallpaper");
        wpInfo.textContent = T3("当前：", "Текущие: ", "Active: ") + wpTypeLbl;
      } else {
        wpInfo.textContent = T3("当前未设置壁纸（使用主题纯色背景）", "Обои не выбраны", "No wallpaper selected");
      }
      cWp.appendChild(wpInfo);

      function makeWpSliderRow(labelText, minV, maxV, stepV, curV, fmtVal, onInputVal) {
        var wrap = document.createElement("div");
        wrap.style.cssText = "display:flex;flex-direction:column;gap:5px;margin-top:8px";
        var top = document.createElement("div");
        top.style.cssText = "display:flex;align-items:center;justify-content:space-between;font-size:12.5px;color:var(--foreground,#eee)";
        var lSpan = document.createElement("span");
        lSpan.textContent = labelText;
        var vSpan = document.createElement("span");
        vSpan.style.cssText = "font-family:ui-monospace,monospace;font-size:12px;color:#999";
        vSpan.textContent = fmtVal(curV);
        top.appendChild(lSpan);
        top.appendChild(vSpan);
        var rng = document.createElement("input");
        rng.type = "range";
        rng.min = String(minV);
        rng.max = String(maxV);
        rng.step = String(stepV);
        rng.value = String(curV);
        rng.style.cssText = "width:100%;accent-color:" + cfg.color + ";cursor:pointer;margin:0";
        rng.oninput = function () {
          var nv = Number(rng.value);
          vSpan.textContent = fmtVal(nv);
          onInputVal(nv);
        };
        wrap.appendChild(top);
        wrap.appendChild(rng);
        return wrap;
      }

      cWp.appendChild(makeWpSliderRow(
        T3("壁纸透明度", "Прозрачность обоев", "Wallpaper opacity"),
        10, 100, 1, Math.round(wpState.opacity * 100),
        function (v) { return v + "%"; },
        function (v) {
          wpState.opacity = Math.max(0.1, Math.min(1, v / 100));
          saveWpCfg();
          syncWallpaperVars();
        }
      ));
      cWp.appendChild(makeWpSliderRow(
        T3("背景模糊程度", "Размытие фона", "Background blur"),
        0, 24, 1, Math.round(wpState.blur),
        function (v) { return v + "px"; },
        function (v) {
          wpState.blur = Math.max(0, Math.min(24, v));
          saveWpCfg();
          syncWallpaperVars();
        }
      ));

      var wpSoundRow = document.createElement("label");
      wpSoundRow.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:12px;" +
        "padding:10px 12px;margin-top:12px;border-radius:12px;" +
        "background:rgba(255,255,255,.03);border:1px solid rgba(127,127,127,.16);cursor:pointer";
      var wpSoundLeft = document.createElement("div");
      wpSoundLeft.style.cssText = "display:flex;flex-direction:column;gap:2px;min-width:0";
      var wpSoundTitle = document.createElement("div");
      wpSoundTitle.style.cssText = "font-size:13px;font-weight:500;color:var(--foreground,#eee)";
      wpSoundTitle.textContent = T3("视频壁纸声音", "Звук видео-обоев", "Video wallpaper sound");
      var wpSoundHint = document.createElement("div");
      wpSoundHint.style.cssText = "font-size:11.5px;color:#888;line-height:1.35";
      wpSoundHint.textContent = T3(
        "开启后播放视频原声（切到后台自动暂停），关闭则保持静音",
        "Включает звук видео-обоев (пауза в фоне)",
        "Play original audio for video wallpapers (auto-pauses in background); muted when off"
      );
      wpSoundLeft.appendChild(wpSoundTitle);
      wpSoundLeft.appendChild(wpSoundHint);
      wpSoundRow.appendChild(wpSoundLeft);

      var wpSoundToggle = document.createElement("input");
      wpSoundToggle.type = "checkbox";
      wpSoundToggle.checked = !wpState.muted;
      wpSoundToggle.style.cssText = "width:18px;height:18px;accent-color:" + cfg.color + ";cursor:pointer;flex-shrink:0";
      wpSoundToggle.onchange = function () {
        wpState.muted = !wpSoundToggle.checked;
        saveWpCfg();
        syncWallpaperVars();
        var s = document.getElementById("agy-brand-status");
        if (s) {
          s.textContent = wpState.muted
            ? T3("视频壁纸已静音", "Звук выключен", "Video wallpaper muted")
            : T3("已开启视频壁纸声音", "Звук включён", "Video wallpaper sound enabled");
          s.style.color = "#10b981";
        }
      };
      wpSoundRow.appendChild(wpSoundToggle);
      cWp.appendChild(wpSoundRow);

      /* ── Liquid Glass Optical Refraction & Frosted Controls ── */
      if (hasNativeGlass()) {
        var lgDivider = document.createElement("div");
        lgDivider.style.cssText = "height:1px;background:rgba(127,127,127,.16);margin:14px 0 12px";
        cWp.appendChild(lgDivider);

        var lgHead = document.createElement("div");
        lgHead.style.cssText = "font-size:13.5px;font-weight:600;color:var(--foreground,#eee);margin-bottom:4px";
        lgHead.textContent = T3("液态玻璃效果", "Эффект жидкого стекла", "Liquid Glass shader");
        cWp.appendChild(lgHead);

        var lgSub = document.createElement("div");
        lgSub.style.cssText = "font-size:11.5px;color:#888;line-height:1.4;margin-bottom:10px";
        lgSub.textContent = T3(
          "基于 GPU 着色器实时渲染对话气泡与发送框的边缘光学折射、色散和多层毛玻璃模糊。",
          "GPU-шейдер преломления краёв и размытия фона под карточками.",
          "Real-time GPU edge refraction, dispersion, and Gaussian frosted glass beneath cards and composer."
        );
        cWp.appendChild(lgSub);

        var lgGrid = document.createElement("div");
        lgGrid.style.cssText = "display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:8px";
        GLASS_PRESETS.forEach(function (gp) {
          var isSel = wpState.glassPreset === gp.id;
          var gb = document.createElement("button");
          gb.type = "button";
          gb.style.cssText = "padding:8px 4px;border-radius:10px;cursor:pointer;font:inherit;font-size:12.5px;font-weight:" + (isSel ? "600" : "500") + ";" +
            "border:1px solid " + (isSel ? cfg.color : "rgba(127,127,127,.22)") + ";" +
            "background:" + (isSel ? "color-mix(in srgb, " + cfg.color + " 16%, transparent)" : "rgba(255,255,255,.02)") + ";" +
            "color:var(--foreground,#eee)";
          gb.textContent = T3(gp.zh, gp.ru, gp.en);
          gb.onclick = function () {
            if (wpState.glassPreset === gp.id) return;
            wpState.glassPreset = gp.id;
            saveWpCfg();
            syncWallpaperVars();
            render(el);
          };
          lgGrid.appendChild(gb);
        });
        cWp.appendChild(lgGrid);

        cWp.appendChild(makeWpSliderRow(
          T3("玻璃边缘折射", "Преломление краёв", "Edge refraction"),
          0, 60, 1, Math.round(wpState.glassRefract),
          function (v) { return v + "px"; },
          function (v) {
            wpState.glassRefract = Math.max(0, Math.min(60, v));
            saveWpCfg();
            syncWallpaperVars();
          }
        ));
        cWp.appendChild(makeWpSliderRow(
          T3("卡片毛玻璃模糊", "Матовое размытие", "Card frosted blur"),
          0, 16, 0.2, Number(wpState.glassBlur.toFixed(1)),
          function (v) { return Number(v).toFixed(1); },
          function (v) {
            wpState.glassBlur = Math.max(0, Math.min(16, v));
            saveWpCfg();
            syncWallpaperVars();
          }
        ));
      }

      el.appendChild(cWp);
    }

    /* ── Card 2.5: UI density / scale ── */
    var cScale = makeCard();
    cScale.appendChild(makeTitle(T3("界面缩放", "Масштаб интерфейса", "Interface scale")));
    cScale.appendChild(makeNote(T3(
      "调整聊天、侧边栏和输入区的整体字号与紧凑程度。默认为紧凑模式，单屏能看到更多内容。",
      "Настройка плотности интерфейса и размера шрифтов. По умолчанию выбран компактный режим.",
      "Adjust overall text size and layout density. Compact is enabled by default to fit more on screen."
    )));
    var scaleGrid = document.createElement("div");
    scaleGrid.style.cssText = "display:grid;grid-template-columns:repeat(3,1fr);gap:8px";
    DENSITIES.forEach(function (d) {
      var isSel = cfg.density === d.id;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.style.cssText = "display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;" +
        "padding:10px 8px;border-radius:12px;cursor:pointer;font:inherit;text-align:center;" +
        "border:1px solid " + (isSel ? cfg.color : "rgba(127,127,127,.22)") + ";" +
        "background:" + (isSel ? "color-mix(in srgb, " + cfg.color + " 14%, transparent)" : "rgba(255,255,255,.02)") + ";" +
        "color:var(--foreground,#eee);transition:border-color .15s, background .15s";
      var bTitle = document.createElement("div");
      bTitle.style.cssText = "font-size:13px;font-weight:" + (isSel ? "600" : "500");
      bTitle.textContent = T3(d.zh, d.ru, d.en);
      btn.appendChild(bTitle);
      btn.onclick = function () {
        if (cfg.density === d.id) return;
        cfg.density = d.id;
        saveCfg();
        applyDensity(d.id);
        render(el);
        var s = document.getElementById("agy-brand-status");
        if (s) {
          s.textContent = T3("已切换界面缩放：", "Масштаб применён: ", "Scale applied: ") + T3(d.zh, d.ru, d.en);
          s.style.color = "#10b981";
        }
      };
      scaleGrid.appendChild(btn);
    });
    cScale.appendChild(scaleGrid);
    var activeD = DENSITIES.filter(function (x) { return x.id === cfg.density; })[0] || DENSITIES[0];
    var scaleHint = document.createElement("div");
    scaleHint.style.cssText = "font-size:11.5px;color:#999;margin-top:8px";
    scaleHint.textContent = T3(activeD.zhDesc, activeD.ruDesc, activeD.enDesc);
    cScale.appendChild(scaleHint);
    el.appendChild(cScale);

    /* ── Card 2.8: Gemini Girl Pet widget toggle & size (synced with Settings › Extensions) ── */
    var cPet = makeCard();
    cPet.appendChild(makeTitle(T3("桌面挂件（Gemini 娘）", "Виджет Gemini-тян", "Desktop Pet Widget")));
    cPet.appendChild(makeNote(T3(
      "开启后会在发送框顶部边缘显示纯视觉互动小人（无文字气泡），支持待机探头/休眠、思考与流式工作动画及完成庆祝；可沿发送框横向拖动调整位置，与「设置 › 拓展插件」实时同步。",
      "Визуальный компаньон над полем ввода (без текста): анимации ожидания, размышления, работы и завершения ответа. Синхронизирован с разделом «Расширения».",
      "Visual-only Gemini Girl pet docked strictly along the composer top edge with idle, thinking, working, and celebration animations. Synced with Settings › Extensions."
    )));

    var petEnabled = window.AgyExtensions && typeof window.AgyExtensions.isEnabled === "function"
      ? window.AgyExtensions.isEnabled("agy-gemini-pet")
      : true;
    var petCfg = window.AgyExtensions && typeof window.AgyExtensions.getConfig === "function"
      ? window.AgyExtensions.getConfig("agy-gemini-pet")
      : {};
    var curSizePreset = petCfg.sizePreset || "medium";

    var petRow = document.createElement("label");
    petRow.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;" +
      "background:rgba(255,255,255,.03);border:1px solid rgba(127,127,127,.18);border-radius:12px;cursor:pointer";
    var petInfo = document.createElement("div");
    petInfo.style.cssText = "display:flex;flex-direction:column;gap:2px";
    var petRowTitle = document.createElement("div");
    petRowTitle.style.cssText = "font-size:13.5px;font-weight:600;color:var(--foreground,#eee)";
    petRowTitle.textContent = T3("显示 Gemini 娘挂件", "Показывать питомца", "Show Gemini Girl widget");
    var petRowDesc = document.createElement("div");
    petRowDesc.style.cssText = "font-size:11.5px;color:#999;line-height:1.35";
    petRowDesc.textContent = petEnabled
      ? T3("当前已开启，吸附在发送框顶部边缘，可横向拖动位置", "Включено — закреплён на верхней границе поля ввода", "Enabled — docked along the composer top edge")
      : T3("当前已关闭，不占用界面与后台资源", "Выключено — не расходует ресурсы", "Disabled — cleanly unmounted");
    petInfo.appendChild(petRowTitle);
    petInfo.appendChild(petRowDesc);
    petRow.appendChild(petInfo);

    var petSwitch = document.createElement("input");
    petSwitch.type = "checkbox";
    petSwitch.checked = !!petEnabled;
    petSwitch.style.cssText = "width:20px;height:20px;accent-color:" + cfg.color + ";cursor:pointer;flex-shrink:0";
    petSwitch.onchange = function () {
      if (window.AgyExtensions && typeof window.AgyExtensions.setEnabled === "function") {
        window.AgyExtensions.setEnabled("agy-gemini-pet", petSwitch.checked);
      }
      render(el);
    };
    petRow.appendChild(petSwitch);
    cPet.appendChild(petRow);

    if (petEnabled) {
      var sizeBar = document.createElement("div");
      sizeBar.style.cssText = "display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px";
      var sizeItems = [
        { id: "small", zh: "小", ru: "Мал.", en: "Small" },
        { id: "medium", zh: "中 (默认)", ru: "Средний", en: "Medium" },
        { id: "large", zh: "大", ru: "Крупный", en: "Large" }
      ];
      sizeItems.forEach(function (si) {
        var isSel = curSizePreset === si.id;
        var sb = document.createElement("button");
        sb.type = "button";
        sb.style.cssText = "padding:8px 6px;border-radius:10px;cursor:pointer;font:inherit;font-size:12.5px;font-weight:" + (isSel ? "600" : "500") + ";" +
          "border:1px solid " + (isSel ? cfg.color : "rgba(127,127,127,.22)") + ";" +
          "background:" + (isSel ? "color-mix(in srgb, " + cfg.color + " 14%, transparent)" : "rgba(255,255,255,.02)") + ";" +
          "color:var(--foreground,#eee)";
        sb.textContent = T3(si.zh, si.ru, si.en);
        sb.onclick = function () {
          if (window.AgyExtensions && typeof window.AgyExtensions.setConfig === "function") {
            window.AgyExtensions.setConfig("agy-gemini-pet", { sizePreset: si.id });
          }
          render(el);
        };
        sizeBar.appendChild(sb);
      });
      cPet.appendChild(sizeBar);
    }
    el.appendChild(cPet);

    /* ── Card 3: fonts ── */
    var c3 = makeCard();
    c3.appendChild(makeTitle(T("Шрифт интерфейса", "Interface font")));
    c3.appendChild(makeNote(T(
      "Шрифты с поддержкой кириллицы, латиницы и CJK, свободные от авторских прав (SIL OFL / Apache 2.0 / Ubuntu).",
      "Open-source interface fonts with full Latin, Cyrillic, and code coverage (SIL OFL / Apache 2.0 / Ubuntu)."
    )));

    var currentFont = FONTS.filter(function (x) { return x.id === cfg.font; })[0] || FONTS[0];
    var fontContainer = document.createElement("div");
    fontContainer.style.cssText = "display:flex;flex-direction:column;gap:10px;width:100%;box-sizing:border-box;margin-top:6px";

    var previewCol = document.createElement("div");
    previewCol.id = "agy-font-preview-box";
    previewCol.style.cssText = "width:100%;box-sizing:border-box;background:rgba(255,255,255,.03);border:1px solid rgba(127,127,127,.2);" +
      "border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;justify-content:center;gap:6px;transition:all .15s";
    var previewHead = document.createElement("div");
    previewHead.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:2px";
    var previewLabel = document.createElement("span");
    previewLabel.style.cssText = "font-size:10.5px;font-weight:600;letter-spacing:0.5px;text-transform:uppercase;color:var(--muted-foreground,#888)";
    previewLabel.textContent = T("Предпросмотр", "Live preview");
    previewHead.appendChild(previewLabel);
    var previewBadge = document.createElement("span");
    previewBadge.id = "agy-font-preview-badge";
    previewBadge.style.cssText = "font-size:10px;padding:2px 7px;border-radius:6px;background:rgba(127,127,127,.15);color:var(--muted-foreground,#888);font-family:monospace";
    previewBadge.textContent = currentFont.license;
    previewHead.appendChild(previewBadge);
    previewCol.appendChild(previewHead);

    var previewText = document.createElement("div");
    previewText.id = "agy-font-preview-text";
    previewText.style.cssText = "font-size:13.5px;line-height:1.45;color:var(--foreground,#eee);font-family:" + currentFont.family;
    previewText.innerHTML =
      "<strong>Antigravity</strong> — " + esc(T("умный агент для Android.", "smart agent for Android.")) + "<br>" +
      "The quick brown fox jumps over the lazy dog.<br>" +
      "<span style='font-size:11.5px;opacity:0.8'>0123456789 • 中文示例 • АБВГД • ABCDEF • { ok: true }</span>";
    previewCol.appendChild(previewText);
    fontContainer.appendChild(previewCol);

    var selectCol = document.createElement("div");
    selectCol.style.cssText = "width:100%;box-sizing:border-box;position:relative;display:flex;flex-direction:column";
    var fontBtn = document.createElement("button");
    fontBtn.type = "button";
    fontBtn.id = "agy-font-select-btn";
    fontBtn.setAttribute("aria-haspopup", "listbox");
    fontBtn.setAttribute("aria-expanded", "false");
    fontBtn.style.cssText = "width:100%;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 14px;" +
      "background:var(--secondary,rgba(255,255,255,.05));border:1px solid rgba(127,127,127,.25);border-radius:12px;" +
      "color:var(--foreground,#eee);font-size:13.5px;font-weight:500;cursor:pointer;transition:border-color .15s, background .15s";
    var btnContent = document.createElement("div");
    btnContent.style.cssText = "display:flex;flex-direction:column;align-items:flex-start;text-align:left;overflow:hidden;flex:1 1 auto";
    var btnTitle = document.createElement("span");
    btnTitle.id = "agy-font-btn-title";
    btnTitle.style.cssText = "font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
    btnTitle.textContent = T(currentFont.ru, currentFont.en);
    btnContent.appendChild(btnTitle);
    var btnSub = document.createElement("span");
    btnSub.id = "agy-font-btn-sub";
    btnSub.style.cssText = "font-size:11px;color:var(--muted-foreground,#888);white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
    btnSub.textContent = currentFont.license;
    btnContent.appendChild(btnSub);
    fontBtn.appendChild(btnContent);
    var arrowIcon = document.createElement("span");
    arrowIcon.style.cssText = "flex-shrink:0;opacity:0.7;display:inline-flex";
    arrowIcon.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>';
    fontBtn.appendChild(arrowIcon);
    selectCol.appendChild(fontBtn);

    var dropdown = document.createElement("div");
    dropdown.id = "agy-font-dropdown";
    dropdown.setAttribute("role", "listbox");
    dropdown.style.cssText = "display:none;position:absolute;top:calc(100% + 6px);left:0;right:0;width:100%;" +
      "max-height:280px;overflow-y:auto;z-index:9999;border-radius:14px;background:var(--agy-glass-surface,rgba(24,24,28,.95));" +
      "border:1px solid var(--agy-glass-border,rgba(127,127,127,.25));" +
      "box-shadow:var(--agy-glass-shadow,0 16px 40px rgba(0,0,0,.5));padding:6px;box-sizing:border-box";

    FONTS.forEach(function (f) {
      var isSel = f.id === cfg.font;
      var item = document.createElement("div");
      item.setAttribute("role", "option");
      item.setAttribute("aria-selected", isSel ? "true" : "false");
      item.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px;border-radius:8px;" +
        "cursor:pointer;transition:background .12s;background:" + (isSel ? "var(--agy-glass-item-hover,rgba(255,255,255,.08))" : "transparent");
      var itemInfo = document.createElement("div");
      itemInfo.style.cssText = "display:flex;flex-direction:column;gap:1px;text-align:left";
      var itemTitle = document.createElement("span");
      itemTitle.style.cssText = "font-size:13px;font-weight:" + (isSel ? "600" : "500") + ";color:var(--foreground,#eee);font-family:" + f.family;
      itemTitle.textContent = T3(f.zh || f.en, f.ru, f.en);
      itemInfo.appendChild(itemTitle);
      var itemDesc = document.createElement("span");
      itemDesc.style.cssText = "font-size:10.5px;color:var(--muted-foreground,#888)";
      itemDesc.textContent = T3(f.zhDesc || f.enDesc, f.desc, f.enDesc || f.desc) + " · " + f.license;
      itemInfo.appendChild(itemDesc);
      item.appendChild(itemInfo);
      if (isSel) {
        var check = document.createElement("span");
        check.style.cssText = "color:" + cfg.color + ";font-size:13px;font-weight:700";
        check.textContent = "✓";
        item.appendChild(check);
      }
      item.onmouseenter = function () {
        if (!isSel) item.style.background = "var(--agy-glass-item-hover,rgba(255,255,255,.05))";
      };
      item.onmouseleave = function () {
        if (!isSel) item.style.background = "transparent";
      };
      item.onclick = function (e) {
        e.stopPropagation();
        cfg.font = f.id;
        saveCfg();
        store("agyFontFamily", f.id);
        applyFont(f.id);
        dropdown.style.display = "none";
        fontBtn.setAttribute("aria-expanded", "false");
        previewText.style.fontFamily = f.family;
        previewBadge.textContent = f.license;
        btnTitle.textContent = T(f.ru, f.en);
        btnSub.textContent = f.license;
        render(el);
        var s = document.getElementById("agy-brand-status");
        if (s) {
          s.textContent = T("Шрифт применён: ", "Font applied: ") + T(f.ru, f.en) + " (" + f.license + ")";
          s.style.color = "#10b981";
        }
      };
      dropdown.appendChild(item);
    });
    selectCol.appendChild(dropdown);
    fontBtn.onclick = function (e) {
      e.stopPropagation();
      var open = dropdown.style.display === "block";
      dropdown.style.display = open ? "none" : "block";
      fontBtn.setAttribute("aria-expanded", open ? "false" : "true");
    };
    document.addEventListener("pointerdown", function (e) {
      if (dropdown.style.display === "block" && !selectCol.contains(e.target)) {
        dropdown.style.display = "none";
        fontBtn.setAttribute("aria-expanded", "false");
      }
    }, true);
    fontContainer.appendChild(selectCol);
    c3.appendChild(fontContainer);
    el.appendChild(c3);

    /* ── status ── */
    var st = document.createElement("div");
    st.id = "agy-brand-status";
    st.style.cssText = "font-size:12.5px;line-height:1.5;color:#999;min-height:18px;padding:0 2px";
    var statusParts = [];
    if (hasTools) statusParts.push(T("Логотип: ", "Logo: ") + packName(cfg.pack));
    statusParts.push(T("Цвет: ", "Colour: ") + cfg.color.toUpperCase());
    statusParts.push(T("Шрифт: ", "Font: ") + fontName(cfg.font));
    st.textContent = statusParts.join(" · ");
    el.appendChild(st);
  }

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function fontName(id) {
    var f = FONTS.filter(function (x) { return x.id === id; })[0];
    return f ? T3(f.zh || f.en, f.ru, f.en) : id;
  }
  function packName(id) {
    var p = PACKS.filter(function (x) { return x.id === id; })[0];
    return p ? T(p.ru, p.en) : id;
  }

  /* ------------------------------------------------------------- mount */
  window.__agyBrandMount = function (el) {
    if (!el) return;
    lastBrandHostEl = el;
    applyColor(cfg.color);
    applyFont(cfg.font);
    applyDensity(cfg.density);
    applyWallpaper();
    if (el.getAttribute("data-brand-mounted") === "1") { render(el); return; }
    el.setAttribute("data-brand-mounted", "1");
    el.style.cssText = "padding:4px 4px 24px;max-width:620px;box-sizing:border-box";
    render(el);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      applyColor(cfg.color);
      applyFont(cfg.font);
      applyDensity(cfg.density);
      applyWallpaper();
    });
  } else {
    applyColor(cfg.color);
    applyFont(cfg.font);
    applyDensity(cfg.density);
    applyWallpaper();
  }
})();
