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

  var BRAND_ZH = {
    "Customization": "外观自定义",
    "Logo": "图标样式",
    "UI and button colour": "主题强调色",
    "Recolor logos and icons": "同步着色图标与徽标",
    "Accent colour applied: ": "强调色已应用：",
    "Interface font": "界面字体",
    "Open-source interface fonts with full Latin, Cyrillic, and code coverage (SIL OFL / Apache 2.0 / Ubuntu).": "内置多种开源界面字体，完整覆盖中文、英文与代码字符（SIL OFL / Apache 2.0 / Ubuntu）。",
    "Live preview": "实时预览",
    "smart agent for Android.": "Android 智能体助手。",
    "Font applied: ": "字体已应用：",
    "Logo: ": "图标：",
    "Colour: ": "颜色：",
    "Font: ": "字体：",
    "Original Antigravity": "原版 Antigravity",
    "Owl": "猫头鹰",
    "Lynx": "猞猁",
    "LSX monogram": "LSX 徽标",
    "Angular X": "棱角 X"
  };

  function lang() {
    try { return window.__agyI18n ? window.__agyI18n.getLanguage() : "en"; }
    catch (e) { return "en"; }
  }
  function T(_r, e) {
    if (lang() === "zh") {
      if (Object.prototype.hasOwnProperty.call(BRAND_ZH, e)) return BRAND_ZH[e];
      if (window.__agyZhTranslate) return window.__agyZhTranslate(e) || e;
    }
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

  var lastBrandHostEl = null;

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
      root.style.removeProperty("--agy-font-family");
      root.style.removeProperty("--default-font-family");
      root.style.removeProperty("--font-sans");
      root.style.removeProperty("--vscode-font-family");
      if (body) body.style.removeProperty("font-family");
    } else {
      root.style.setProperty("--agy-font-family", f.family);
      var cssRule =
        ":root, html, body, button, input, select, textarea, .font-sans {\n" +
        "  --agy-font-family: " + f.family + " !important;\n" +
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
    if (el.getAttribute("data-brand-mounted") === "1") { render(el); return; }
    el.setAttribute("data-brand-mounted", "1");
    el.style.cssText = "padding:4px 4px 24px;max-width:620px;box-sizing:border-box";
    render(el);
  };

  window.addEventListener("agy-language-changed", function () {
    if (lastBrandHostEl && lastBrandHostEl.isConnected) render(lastBrandHostEl);
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      applyColor(cfg.color);
      applyFont(cfg.font);
      applyDensity(cfg.density);
    });
  } else {
    applyColor(cfg.color);
    applyFont(cfg.font);
    applyDensity(cfg.density);
  }
})();
