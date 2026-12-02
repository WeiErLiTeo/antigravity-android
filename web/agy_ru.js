/* Antigravity RU — small runtime fixes on top of the original 2.4.1 bundle.
 * Never moves or edits React-owned nodes; only adds its own fixed elements. */
(function () {
  "use strict";
  if (window.__agyRuFixes) return;
  window.__agyRuFixes = true;

  /* ---- Unified IME / Typing Activity Guard --------------------------------
   * Keeps CrRendererMain & RemoteInputConnection free from background DOM
   * observers, translations, pet layout reads, and non-essential animations
   * while the user is composing pinyin/text in any editable field. */
  window.__agyTypingActive = false;
  (function installTypingGuard() {
    var typingClearTimer = 0;
    var blurClearTimer = 0;
    var isComposing = false;

    function isEditableEl(el) {
      if (!el || el.nodeType !== 1) return false;
      if (el.isContentEditable) return true;
      var tag = el.tagName;
      if (tag === "TEXTAREA") return true;
      if (tag === "INPUT") {
        var tp = (el.type || "").toLowerCase();
        return tp !== "checkbox" && tp !== "radio" && tp !== "button" && tp !== "submit" && tp !== "range";
      }
      return false;
    }

    function setTypingState(active) {
      var next = !!active;
      if (window.__agyTypingActive === next) return;
      window.__agyTypingActive = next;
      try {
        if (document.documentElement && document.documentElement.classList) {
          document.documentElement.classList.toggle("agy-typing-active", next);
        }
      } catch (e) {}
      if (!next) {
        try { window.dispatchEvent(new Event("agy:typing-end")); } catch (e) {}
      }
    }

    function scheduleTypingEnd(ms) {
      if (typingClearTimer) clearTimeout(typingClearTimer);
      typingClearTimer = setTimeout(function () {
        typingClearTimer = 0;
        if (!isComposing) setTypingState(false);
      }, ms || 2800);
    }

    document.addEventListener("compositionstart", function (e) {
      if (!isEditableEl(e && e.target)) return;
      if (blurClearTimer) { clearTimeout(blurClearTimer); blurClearTimer = 0; }
      if (typingClearTimer) { clearTimeout(typingClearTimer); typingClearTimer = 0; }
      isComposing = true;
      setTypingState(true);
    }, true);

    document.addEventListener("compositionend", function () {
      isComposing = false;
      scheduleTypingEnd(2800);
    }, true);

    function onInputActivity(e) {
      if (!isEditableEl(e && e.target)) return;
      if (blurClearTimer) { clearTimeout(blurClearTimer); blurClearTimer = 0; }
      setTypingState(true);
      if (!isComposing) scheduleTypingEnd(2800);
    }
    document.addEventListener("beforeinput", onInputActivity, true);
    document.addEventListener("input", onInputActivity, true);
    document.addEventListener("keydown", function (e) {
      if (e && e.key === "Enter" && !e.shiftKey && !isComposing && isEditableEl(e.target)) {
        if (typingClearTimer) { clearTimeout(typingClearTimer); typingClearTimer = 0; }
        scheduleTypingEnd(120);
      }
    }, true);

    document.addEventListener("focusout", function (e) {
      if (!isEditableEl(e && e.target)) return;
      isComposing = false;
      if (typingClearTimer) { clearTimeout(typingClearTimer); typingClearTimer = 0; }
      if (blurClearTimer) clearTimeout(blurClearTimer);
      blurClearTimer = setTimeout(function () {
        blurClearTimer = 0;
        if (!isEditableEl(document.activeElement)) setTypingState(false);
      }, 80);
    }, true);
  })();

  /* ---- Dynamic Theme-Adaptive Glass Variables ----------------------------
   * Reads the active theme tokens (--background, --foreground) directly from
   * document.documentElement (which main.js updates on theme switch) and sets
   * precise RGBA glass tokens for all menus, dropdowns, and popups.
   * Supports Default Dark, Default Light, and ALL theme presets (Dracula,
   * Catppuccin, One Dark, Monokai, Tokyo Night, Gruvbox, etc.). */
  function resolveCssColor(val, doc, body) {
    if (!val || typeof val !== "string") return "";
    var s = val.trim();
    for (var depth = 0; depth < 4 && s.indexOf("var(") === 0; depth++) {
      var m = s.match(/^var\(\s*(--[a-zA-Z0-9_-]+)\s*(?:,\s*([^)]+))?\)/);
      if (!m) break;
      var prop = m[1];
      var fb = (m[2] || "").trim();
      var next = (doc && doc.style && doc.style.getPropertyValue(prop)) || "";
      if (!next && doc) {
        try { next = getComputedStyle(doc).getPropertyValue(prop) || ""; } catch (e) {}
      }
      if (!next && body) {
        try { next = getComputedStyle(body).getPropertyValue(prop) || ""; } catch (e) {}
      }
      s = (next || fb || "").trim();
    }
    return s;
  }

  function parseColorToRgb(str, fallback) {
    if (!str || typeof str !== "string") return fallback;
    str = str.trim();
    if (str.startsWith("#")) {
      var raw = str.slice(1);
      if (raw.length === 3) raw = raw[0] + raw[0] + raw[1] + raw[1] + raw[2] + raw[2];
      if (raw.length === 6 || raw.length === 8) {
        var num = parseInt(raw.slice(0, 6), 16);
        if (!isNaN(num)) return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
      }
      return fallback;
    }
    var m = str.match(/rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (m) {
      return { r: parseInt(m[1], 10), g: parseInt(m[2], 10), b: parseInt(m[3], 10) };
    }
    var spaceM = str.match(/^(\d+)\s+(\d+)\s+(\d+)$/);
    if (spaceM) {
      return { r: parseInt(spaceM[1], 10), g: parseInt(spaceM[2], 10), b: parseInt(spaceM[3], 10) };
    }
    return fallback;
  }

  var POPUP_STYLE_KEY = "agyPopupStyle";
  function normPopupStyle() {
    return "solid";
  }
  function getPopupStyle() {
    try {
      if (window.localStorage.getItem(POPUP_STYLE_KEY) !== "solid") {
        window.localStorage.setItem(POPUP_STYLE_KEY, "solid");
      }
    } catch (e) {}
    return "solid";
  }

  var lastGlassBg = "";
  var lastGlassFg = "";
  var lastGlassDark = null;
  var lastGlassPrimary = "";
  var lastPopupStyle = "";

  function updateGlassTheme(force) {
    var doc = document.documentElement;
    var body = document.body;
    if (!doc) return;
    var popupStyle = getPopupStyle();
    if (doc.getAttribute("data-agy-popup-style") !== popupStyle) {
      doc.setAttribute("data-agy-popup-style", popupStyle);
    }

    var bg = (doc.style && doc.style.getPropertyValue("--background")) || "";
    var fg = (doc.style && doc.style.getPropertyValue("--foreground")) || "";
    var primary = (doc.style && doc.style.getPropertyValue("--primary")) || "";
    if (!bg) {
      try { bg = getComputedStyle(doc).getPropertyValue("--background") || ""; } catch (e) {}
    }
    if (!fg) {
      try { fg = getComputedStyle(doc).getPropertyValue("--foreground") || ""; } catch (e) {}
    }
    if (!primary) {
      try { primary = getComputedStyle(doc).getPropertyValue("--primary") || ""; } catch (e) {}
    }

    bg = resolveCssColor(bg, doc, body);
    fg = resolveCssColor(fg, doc, body);
    primary = resolveCssColor(primary, doc, body);

    if ((!bg || bg.indexOf("var(") === 0) && body) {
      try {
        var bodyBg = getComputedStyle(body).backgroundColor || "";
        if (bodyBg && bodyBg !== "rgba(0, 0, 0, 0)" && bodyBg !== "transparent") bg = bodyBg;
      } catch (e) {}
    }

    /* agyBrandConfig НЕ перебивает --primary: акцент бренда красит ТОЛЬКО
       лого/иконки/сплэшскрин (agy_brand.js applyColor()), а --primary
       берётся напрямую из выбранного пресета темы (Dracula, Monokai и т.д.) */

    bg = bg.trim();
    fg = fg.trim();

    // Надёжное определение тёмной/светлой темы:
    // 1. Проверяем классы document.body (main.js переключает theme-light / theme-dark именно на body)
    // 2. Вычисляем яркость фона (lum < 128)
    var isLight = !!(body && (body.classList.contains("theme-light") || body.classList.contains("light")));
    var isDarkExplicit = !!(body && (body.classList.contains("dark") || body.classList.contains("theme-dark") || body.classList.contains("dark-theme")));
    var tempBgRgb = parseColorToRgb(bg, { r: 24, g: 24, b: 28 });
    var lum = (tempBgRgb.r * 299 + tempBgRgb.g * 587 + tempBgRgb.b * 114) / 1000;
    var isDark = isLight ? false : (isDarkExplicit ? true : lum < 128);

    // Синхронизируем documentElement.classList со значением темы, чтобы CSS-селекторы html.light и html.dark работали безупречно
    doc.classList.toggle("dark", isDark);
    doc.classList.toggle("light", !isDark);

    primary = primary.trim() || (isDark ? "#a3e635" : "#0b84ff");

    if (force !== true && bg === lastGlassBg && fg === lastGlassFg && isDark === lastGlassDark && primary === lastGlassPrimary && popupStyle === lastPopupStyle) return;
    lastGlassBg = bg;
    lastGlassFg = fg;
    lastGlassDark = isDark;
    lastGlassPrimary = primary;
    lastPopupStyle = popupStyle;

    var bgRgb = parseColorToRgb(bg, isDark ? { r: 24, g: 24, b: 28 } : { r: 255, g: 255, b: 255 });
    var fgRgb = parseColorToRgb(fg, isDark ? { r: 220, g: 220, b: 220 } : { r: 20, g: 20, b: 20 });

    var r = Math.round(bgRgb.r);
    var g = Math.round(bgRgb.g);
    var b = Math.round(bgRgb.b);
    var opaqueSurface = "rgb(" + r + ", " + g + ", " + b + ")";
    var surface = opaqueSurface;
    var sheetSurface = opaqueSurface;
    var blur = "none";

    var border = "color-mix(in srgb, " + primary + " " + (isDark ? "26%" : "25%") + ", " + (isDark ? "rgba(255, 255, 255, 0.14)" : "rgba(0, 0, 0, 0.14)") + ")";
    var hover = "color-mix(in srgb, " + primary + " " + (isDark ? "15%" : "14%") + ", transparent)";
    var active = "color-mix(in srgb, " + primary + " " + (isDark ? "26%" : "24%") + ", transparent)";
    var shadow = isDark
      ? "0 18px 46px -6px rgba(0, 0, 0, 0.55), 0 0 0 1px color-mix(in srgb, " + primary + " 18%, transparent)"
      : "0 14px 38px -4px rgba(0, 0, 0, 0.14), 0 0 0 1px color-mix(in srgb, " + primary + " 14%, transparent)";

    [doc, body].forEach(function (el) {
      if (!el || !el.style) return;
      el.style.setProperty("--agy-glass-surface", surface, "important");
      el.style.setProperty("--agy-sheet-surface", sheetSurface, "important");
      el.style.setProperty("--agy-glass-blur", blur, "important");
      el.style.setProperty("--agy-glass-border", border, "important");
      el.style.setProperty("--agy-glass-item-hover", hover, "important");
      el.style.setProperty("--agy-glass-item-active", active, "important");
      el.style.setProperty("--agy-glass-shadow", shadow, "important");
      el.style.setProperty("--popover", surface, "important");
    });
    try {
      window.dispatchEvent(new Event("agy:brand-changed"));
    } catch (e) {}
  }
  window.__agyUpdateGlassTheme = updateGlassTheme;
  window.__agyGetPopupStyle = getPopupStyle;
  window.__agySetPopupStyle = function () {
    var val = "solid";
    try { window.localStorage.setItem(POPUP_STYLE_KEY, val); } catch (e) {}
    updateGlassTheme(true);
    return val;
  };
  updateGlassTheme();
  if (typeof MutationObserver !== "undefined") {
    try {
      var glassRaf = 0;
      var computeGlassAttrSig = function () {
        var h = document.documentElement;
        var b = document.body;
        var hdt = h ? (h.getAttribute("data-theme") || "") : "";
        var hbg = (h && h.style) ? (h.style.getPropertyValue("--background") || h.style.backgroundColor || "") : "";
        var bbg = (b && b.style) ? (b.style.getPropertyValue("--background") || b.style.backgroundColor || "") : "";
        var hcls = "";
        if (h && typeof h.className === "string") {
          var ps = h.className.split(/\s+/);
          for (var i = 0; i < ps.length; i++) {
            var c = ps[i];
            if (c === "dark" || c === "light" || c.indexOf("theme") >= 0 || c.indexOf("preset") >= 0) hcls += c + " ";
          }
        }
        return hdt + "|" + hbg + "|" + bbg + "|" + hcls;
      };
      var lastGlassAttrSig = computeGlassAttrSig();
      var scheduleGlassTheme = function () {
        var nextSig = computeGlassAttrSig();
        if (nextSig === lastGlassAttrSig) return;
        lastGlassAttrSig = nextSig;
        if (glassRaf) return;
        glassRaf = requestAnimationFrame(function () {
          glassRaf = 0;
          updateGlassTheme(false);
        });
      };
      var themeObs = new MutationObserver(scheduleGlassTheme);
      if (document.documentElement) {
        themeObs.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ["style", "class", "data-theme"]
        });
      }
      if (document.body) {
        themeObs.observe(document.body, {
          attributes: true,
          attributeFilter: ["style", "class", "data-theme"]
        });
      }
    } catch (_) {}
  }


  /* ---- Usage: "Refreshing…" without changing the panel height ----------
   * 2.4.1 inserts a status row (+ separator) above the quota list while it
   * refreshes, so the sheet grows and then shrinks. agy_ru.css hides that row;
   * here we mirror its presence as a small spinner pinned to the right end of
   * the sheet header (the row with "‹ Usage"). */
  var ROW_SEL = '[data-testid="model-quota-refreshing"]';
  var badge = null;
  var raf = 0;

  function inlineRow() {
    // Only the inline variant (the empty-state one is a tall flex-col block
    // that IS the content and stays as it is).
    var rows = document.querySelectorAll(ROW_SEL);
    for (var i = 0; i < rows.length; i++) {
      if (!rows[i].classList.contains("flex-col") && rows[i].getClientRects().length === 0) return rows[i];
    }
    return null;
  }

  function headerFor(row) {
    // The scroll list is the row's parent; the header is the nearest preceding
    // block above it that starts higher on screen inside the same sheet.
    var list = row.parentElement;
    if (!list) return null;
    var listTop = list.getBoundingClientRect().top;
    var node = list;
    for (var depth = 0; node && depth < 6; depth++) {
      var prev = node.previousElementSibling;
      while (prev) {
        var r = prev.getBoundingClientRect();
        if (r.height > 16 && r.bottom <= listTop + 2 && r.width > 120) return prev;
        prev = prev.previousElementSibling;
      }
      node = node.parentElement;
    }
    return null;
  }

  function label() {
    var lang = "";
    try { lang = (window.__agyI18n && window.__agyI18n.getLanguage()) || (window.AgyLang && window.AgyLang.getLang()) || ""; } catch (e) {}
    if (lang === "system" || !lang) lang = /^zh\b/i.test(navigator.language || "") ? "zh" : "en";
    return lang === "zh" ? "正在刷新…" : "Refreshing…";
  }

  var badgeShown = false;
  function place() {
    raf = 0;
    var row = inlineRow();
    var header = row && headerFor(row);
    if (!header) {
      if (badge && badgeShown) {
        badge.style.display = "none";
        badgeShown = false;
      }
      return;
    }
    if (!badge) {
      badge = document.createElement("div");
      badge.className = "agy-usage-refreshing";
      badge.setAttribute("role", "status");
      badge.setAttribute("aria-live", "polite");
      badge.innerHTML = '<span class="agy-usage-spin" aria-hidden="true"></span><span class="agy-usage-text"></span>';
      document.body.appendChild(badge);
    }
    badge.querySelector(".agy-usage-text").textContent = label();
    var r = header.getBoundingClientRect();
    badge.style.display = "flex";
    badgeShown = true;
    badge.style.top = Math.round(r.top) + "px";
    badge.style.height = Math.round(r.height) + "px";
    badge.style.right = Math.max(12, Math.round(window.innerWidth - r.right + 16)) + "px";
  }

  var BOX = "[data-testid='agent-input-box']";
  var cachedComposerBox = null;
  function getComposerBox() {
    if (cachedComposerBox && cachedComposerBox.isConnected) return cachedComposerBox;
    cachedComposerBox = document.querySelector(BOX);
    return cachedComposerBox;
  }
  function hasElementNodes(nodes) {
    if (!nodes) return false;
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i] && nodes[i].nodeType === 1) return true;
    }
    return false;
  }
  function matchesNodeOrDesc(nodes, sel) {
    if (!nodes) return false;
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n && n.nodeType === 1 && ((n.matches && n.matches(sel)) || (n.querySelector && n.querySelector(sel)))) return true;
    }
    return false;
  }
  function isAttachmentMutation(list, includeRemoved) {
    var box = getComposerBox();
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      var hasAd = hasElementNodes(m.addedNodes);
      var hasRm = includeRemoved && hasElementNodes(m.removedNodes);
      if (!hasAd && !hasRm) continue;
      if (box) {
        var t = m.target;
        if (t && (box === t || box.contains(t))) {
          if (matchesNodeOrDesc(m.addedNodes, "[data-testid='input-attachment']") ||
              (includeRemoved && matchesNodeOrDesc(m.removedNodes, "[data-testid='input-attachment']"))) return true;
          continue;
        }
        if (t && t.closest && t.closest("[data-testid='agent-turn'],[data-testid='cascade-step']")) continue;
        var ad = m.addedNodes;
        if (ad) {
          for (var j = 0; j < ad.length; j++) {
            var n = ad[j];
            if (n && n.nodeType === 1 && n.contains && n.contains(box) && box.querySelector("[data-testid='input-attachment']")) return true;
          }
        }
        continue;
      }
      if (matchesNodeOrDesc(m.addedNodes, "[data-testid='input-attachment']") ||
          (includeRemoved && matchesNodeOrDesc(m.removedNodes, "[data-testid='input-attachment']"))) return true;
    }
    return false;
  }
  function isBottomSheetVisible() {
    var sh = document.querySelectorAll("[data-testid='bottom-sheet']");
    for (var i = 0; i < sh.length; i++) {
      var s = sh[i];
      if (!s.hidden && !s.hasAttribute("data-closed") && !s.hasAttribute("data-ending-style") && s.getAttribute("aria-hidden") !== "true") {
        return true;
      }
    }
    return false;
  }

  function hasSheetOrPortalMutation(list) {
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      var t = m.target;
      if (m.type === "attributes") {
        if (t && t.getAttribute && t.getAttribute("data-testid") === "bottom-sheet") return true;
        continue;
      }
      if (!hasElementNodes(m.addedNodes) && !hasElementNodes(m.removedNodes)) continue;
      if (t && t.closest && t.closest("[data-testid='agent-turn'],[data-testid='cascade-step']," + BOX)) continue;
      return true;
    }
    return false;
  }

  var badgeSheetPresent = false;
  function schedule() {
    if (raf) return;
    if (!badgeShown && !badgeSheetPresent) return;
    raf = requestAnimationFrame(place);
  }

  function start() {
    badgeSheetPresent = isBottomSheetVisible();
    new MutationObserver(function (list) {
      if (window.__agyTypingActive || window.__agyScrollingActive) return;
      if (!hasSheetOrPortalMutation(list)) return;
      badgeSheetPresent = isBottomSheetVisible();
      if (badgeShown || badgeSheetPresent) schedule();
    }).observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["hidden", "aria-hidden", "data-closed", "data-ending-style"]
    });
    window.addEventListener("resize", schedule, { passive: true });
    document.addEventListener("scroll", schedule, { passive: true, capture: true });
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start, { once: true });

  /* ---- Composer focus guard (ТЗ 6.3, B-08) ---------------------------------
   * Keyboard must open ONLY when user focuses directly on the chat editor,
   * after selecting Mentions/Actions/Browser, or when an attachment is added.
   * Tapping buttons (+, model selector, shield, mic, subagent) must NOT open keyboard. */
  var GUARD_MS = 3500;
  var POPUP_OPEN_SEL = "[role='menu'],[role='listbox'],[role='dialog'],[data-testid='model-selector-panel'],[data-select-popup],[data-testid='bottom-sheet'],#agy-subagents-popover,#agy-shield";
  var MENUISH = "[role='menu'],[role='menuitem'],[role='listbox'],[role='option'],[role='dialog']," +
                "[data-testid^='model-selector'],[data-select-popup],[data-testid='bottom-sheet'],[data-testid='bottom-sheet-backdrop']," +
                "[aria-label='Add context'],[aria-label='Добавить контекст'],[aria-label='添加上下文']," +
                "#agy-subagent-btn,#agy-subagents-popover,.agy-shield-btn,#agy-shield,[data-testid='model-selector-trigger'],button[aria-haspopup]";
  var NEEDS_INPUT_RE = /^(Mentions|Actions|Browser|Упоминания|Действия|Браузер|提及|操作|浏览器)$/;
  var MEDIA_PICKER_RE = /^(Media|Files|Медиа|Файлы|Photos & Videos|Фото и видео|Folder|Папка|媒体|媒体文件|文件|照片\/视频|照片图片|文件夹)$/;
  var ICON_NODE_SEL = "[data-icon],.google-symbols,.material-symbols-outlined,.material-symbols-rounded,.material-symbols-sharp,svg,[aria-hidden='true']";
  function menuItemLabel(item) {
    if (!item) return "";
    try {
      var clone = item.cloneNode(true);
      var icons = clone.querySelectorAll(ICON_NODE_SEL);
      for (var i = 0; i < icons.length; i++) icons[i].remove();
      var txt = (clone.textContent || "").trim();
      if (txt) return txt;
    } catch (_) {}
    return (item.textContent || "").trim().replace(/^[a-z0-9_]+\s*/i, "").trim();
  }
  var guard = { t: 0, block: false };
  var lastUserEditorTap = 0;

  function isEditor(el) {
    return !!(el && el.nodeType === 1 && el.closest && el.closest(BOX) &&
      (el.isContentEditable || el.tagName === "TEXTAREA"));
  }
  function isPopupVisible(m) {
    if (!m || !m.isConnected) return false;
    if (m.closest && m.closest("#typeahead-menu,[data-testid='typeahead-menu'],[hidden],[inert],[data-closed],[data-ending-style],[aria-hidden='true']")) return false;
    return m.getClientRects ? m.getClientRects().length > 0 : true;
  }
  function menuOpen() {
    var ms = document.querySelectorAll(POPUP_OPEN_SEL);
    for (var i = 0; i < ms.length; i++) {
      if (isPopupVisible(ms[i])) return true;
    }
    return false;
  }
  function getTargetEl(e) {
    var t = e && e.target;
    return t && t.nodeType === 1 ? t : (t && t.parentElement ? t.parentElement : null);
  }
  function clearEditorSelection() {
    try {
      var sel = window.getSelection && window.getSelection();
      if (!sel || !sel.rangeCount) return;
      var box = getComposerBox();
      if (!box) return;
      var a = sel.anchorNode, f = sel.focusNode;
      if ((a && box.contains(a)) || (f && box.contains(f))) {
        sel.removeAllRanges();
      }
    } catch (_) {}
  }
  var KEEP_IME_POPUP_SEL = "[data-testid='model-selector-panel'],[data-testid='bottom-sheet']:has([data-testid*='model-selector']),[data-testid='bottom-sheet'].agy-compact-sheet,[role='menu'],#agy-shield,#agy-subagents-popover,.ces-ag-section";
  var keepImeUntil = 0;
  function findOpenModelSelectorSheet() {
    var sheets = document.querySelectorAll("[data-testid='bottom-sheet']");
    for (var i = sheets.length - 1; i >= 0; i--) {
      var sh = sheets[i];
      if (!sh || sh.hidden || sh.hasAttribute("data-closed") || sh.hasAttribute("data-ending-style")) continue;
      if (sh.querySelector("[data-testid*='model-selector']")) return sh;
    }
    return null;
  }

  var lastNativeModelSheetOpen = null;
  function syncNativeModelSelectorFlag() {
    var isOpen = !!findOpenModelSelectorSheet();
    if (isOpen === lastNativeModelSheetOpen) return;
    lastNativeModelSheetOpen = isOpen;
    try {
      if (window.Android && typeof window.Android.setModelSelectorOpen === "function") {
        window.Android.setModelSelectorOpen(isOpen);
      }
    } catch (_) {}
  }

  function closeModelSelectorKeepIme() {
    var sh = findOpenModelSelectorSheet();
    if (!sh) {
      syncNativeModelSelectorFlag();
      return false;
    }
    var hadEditorFocus = isEditor(document.activeElement) || !!window.__agyTypingActive;
    if (hadEditorFocus) {
      keepImeUntil = Date.now() + 1400;
      guard = { t: 0, block: false };
      lastUserEditorTap = Date.now();
    }
    var parent = sh.parentElement;
    var bd = (parent && parent.previousElementSibling && parent.previousElementSibling.getAttribute("data-testid") === "bottom-sheet-backdrop")
      ? parent.previousElementSibling : null;
    try {
      if (bd && !bd.hidden && !bd.hasAttribute("data-closed") && !bd.hasAttribute("data-ending-style")) {
        var peOpts = { bubbles: true, cancelable: true, pointerId: 1, pointerType: "touch", isPrimary: true, button: 0, buttons: 1 };
        if (typeof PointerEvent === "function") bd.dispatchEvent(new PointerEvent("pointerdown", peOpts));
        bd.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0, buttons: 1 }));
        if (typeof PointerEvent === "function") bd.dispatchEvent(new PointerEvent("pointerup", peOpts));
        bd.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true, button: 0 }));
        bd.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
      }
    } catch (_) {}
    try {
      var target = document.activeElement || sh;
      target.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", keyCode: 27, which: 27, bubbles: true, cancelable: true }));
      target.dispatchEvent(new KeyboardEvent("keyup", { key: "Escape", code: "Escape", keyCode: 27, which: 27, bubbles: true, cancelable: true }));
    } catch (_) {}
    setTimeout(syncNativeModelSelectorFlag, 40);
    return true;
  }
  window.__agyCloseModelSelectorKeepIme = closeModelSelectorKeepIme;

  function isKeepImeControlTarget(t) {
    if (!t || !t.closest) return false;
    if (t.closest("input,textarea,select,[contenteditable='true']")) return false;
    var item = t.closest("[role='menuitem'],[role='option'],button");
    if (item && MEDIA_PICKER_RE.test(menuItemLabel(item))) return false;
    var sendBtn = t.closest("button[data-testid='send-button']");
    if (sendBtn && !sendBtn.disabled && sendBtn.getAttribute("aria-disabled") !== "true") return true;
    var inComposer = !!t.closest(BOX);
    if (inComposer && t.closest("button,[role='button'],[aria-haspopup],[data-testid='model-selector-trigger'],[data-testid='project-selector-trigger'],[data-testid='permissions-selector-trigger'],.agy-shield-btn")) {
      return true;
    }
    if (t.closest(KEEP_IME_POPUP_SEL)) {
      return true;
    }
    if (t.closest("[data-testid='bottom-sheet-backdrop']") && findOpenModelSelectorSheet()) {
      return true;
    }
    return false;
  }
  function handleSendKeepIme(e) {
    var t = getTargetEl(e);
    if (!t || !t.closest) return false;
    if (!isEditor(document.activeElement)) return false;
    if (!isKeepImeControlTarget(t)) return false;
    keepImeUntil = Date.now() + 1400;
    if (e.type === "mousedown") {
      e.preventDefault();
    }
    return true;
  }
  function handleGuardInteraction(e, isClick) {
    var t = getTargetEl(e);
    if (!t || !t.closest) return;
    if (isEditor(document.activeElement) && isKeepImeControlTarget(t)) {
      keepImeUntil = Date.now() + 1400;
      if (!isClick) handleSendKeepIme(e);
      guard = { t: 0, block: false };
      return;
    }
    if (!isClick && handleSendKeepIme(e)) return;
    if (t.closest("button[data-testid='send-button']")) return;
    if (!t.closest(BOX) && t.closest("input,textarea,select")) return;
    var item = t.closest("[role='menuitem'],[role='option'],button");
    var label = menuItemLabel(item);
    /* File picker (Media/Files/Folder/Photo Picker button) needs a clean user-gesture context on Android.
       If we blur/block here, input.click() won't open the system file dialog.
       Return early — let React's onClick or our photo picker click handle everything. */
    if (MEDIA_PICKER_RE.test(label)) {
      keepImeUntil = 0;
      return;
    }
    var needsInput = NEEDS_INPUT_RE.test(label) ||
      !!t.closest("#typeahead-menu,[data-testid='typeahead-menu'],#agy-subagents-popover button");
    var inEditable = isEditor(t) || !!t.closest(BOX + " [contenteditable='true']");
    var openMenu = menuOpen();
    var onEditor = inEditable || (!!t.closest(BOX) && !openMenu && !t.closest("button,[role='button'],[role='menuitem'],[role='option'],[aria-haspopup],a,input,select"));
    var onControls = !needsInput && !inEditable && !!t.closest(MENUISH);

    if (onEditor || needsInput) {
      lastUserEditorTap = Date.now();
      guard = { t: 0, block: false };
    } else if (onControls || openMenu || (isClick && guard.block && Date.now() - guard.t < 1000)) {
      keepImeUntil = 0;
      lastUserEditorTap = 0;
      guard = { t: Date.now(), block: true };
      var ae = document.activeElement;
      if (ae && isEditor(ae)) {
        clearEditorSelection();
        try { ae.blur(); } catch (_) {}
      }
    }
  }

  /* ---- Model Selector in-sheet swipe / pull-down to dismiss without hiding keyboard ---- */
  (function installModelSheetDismissGestures() {
    var msStartX = 0, msStartY = 0, msActive = false, msAllowDown = false, msAllowHoriz = false;
    window.addEventListener("touchstart", function (e) {
      msActive = false;
      if (!e.touches || e.touches.length !== 1) return;
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest(".ces-track,.ces-root,.ces-ag-section,.ces-inline,input[type='range']")) return;
      var sh = t.closest("[data-testid='bottom-sheet']");
      if (!sh || !sh.querySelector("[data-testid*='model-selector']")) return;
      var x = e.touches[0].clientX;
      var y = e.touches[0].clientY;
      msStartX = x;
      msStartY = y;
      msActive = true;
      var panel = sh.querySelector("[data-testid='model-selector-panel']") || sh;
      var nearGrabber = !!t.closest("[data-testid='bottom-sheet-grabber']") || (y - sh.getBoundingClientRect().top <= 48);
      msAllowDown = nearGrabber || (panel.scrollTop <= 2);
      msAllowHoriz = (x > 36 && x < (window.innerWidth || 400) - 36);
    }, { passive: true });

    window.addEventListener("touchend", function (e) {
      if (!msActive) return;
      msActive = false;
      if (!e.changedTouches || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - msStartX;
      var dy = e.changedTouches[0].clientY - msStartY;
      var absX = Math.abs(dx);
      var absY = Math.abs(dy);
      if ((msAllowDown && dy > 48 && dy > absX * 1.2) || (msAllowHoriz && absX > 55 && absY < 48)) {
        closeModelSelectorKeepIme();
      }
    }, { passive: true });
  })();

  /* Sync model selector open flag to native WebView for PreIme Back handling */
  if (typeof MutationObserver !== "undefined" && document.documentElement) {
    var msFlagTimer = 0;
    new MutationObserver(function () {
      if (msFlagTimer) return;
      msFlagTimer = setTimeout(function () {
        msFlagTimer = 0;
        syncNativeModelSelectorFlag();
      }, 30);
    }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-open", "data-closed", "hidden"] });
  }
  document.addEventListener("pointerdown", function (e) { handleGuardInteraction(e, false); }, true);
  document.addEventListener("mousedown", handleSendKeepIme, true);
  document.addEventListener("click", function (e) { handleGuardInteraction(e, true); }, true);

  function shouldBlock(el) {
    if (!guard.block) return false;
    if (Date.now() - lastUserEditorTap < GUARD_MS) return false;
    return Date.now() - guard.t < GUARD_MS && isEditor(el);
  }
  function findBlockedEditor(node) {
    var el = node && (node.nodeType === 1 ? node : node.parentElement);
    if (!el || !el.closest) return null;
    var box = getComposerBox();
    if (!box || !box.contains(el)) return null;
    var ed = el.closest("[contenteditable='true'],textarea");
    return ed && shouldBlock(ed) ? ed : null;
  }
  var nativeFocus = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function () {
    if (shouldBlock(this)) return;
    if (keepImeUntil && Date.now() < keepImeUntil) {
      var ae = document.activeElement;
      if (ae && isEditor(ae) && this !== ae) {
        var isFormInput = this.matches && this.matches("input,textarea,select,[contenteditable='true']");
        if (!isFormInput) return;
      }
    }
    return nativeFocus.apply(this, arguments);
  };
  if (window.Selection && Selection.prototype && Selection.prototype.addRange) {
    var nativeAddRange = Selection.prototype.addRange;
    Selection.prototype.addRange = function (range) {
      if (guard.block && range && findBlockedEditor(range.startContainer || range.commonAncestorContainer)) {
        return;
      }
      return nativeAddRange.apply(this, arguments);
    };
  }
  document.addEventListener("focusin", function (e) {
    if (shouldBlock(e.target)) {
      clearEditorSelection();
      try { e.target.blur(); } catch (err) {}
    }
  }, true);

  /* ---- Focus allowed again once an attachment is really added --- */
  new MutationObserver(function (list) {
    if (window.__agyTypingActive) return;
    if (isAttachmentMutation(list, false)) {
      guard = { t: 0, block: false };
      lastUserEditorTap = Date.now();
      setTimeout(focusEditor, 120);
    }
  }).observe(document.documentElement, { childList: true, subtree: true });

  /* ---- Focus the chat input (after an action / after an attachment) ------ */
  function focusEditor() {
    var box = getComposerBox();
    if (!box) return;
    var el = box.querySelector("[contenteditable='true']");
    if (!el) return;
    var ae = document.activeElement;
    if (ae === el || (ae && el.contains(ae))) return;
    guard = { t: 0, block: false };
    lastUserEditorTap = Date.now();
    try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (_) {} }
  }

  /* ---- Attach: Media must be as fast as Folder ---------------------------
   * `Folder` creates a *bare* <input type=file> (no accept) and Chromium hands
   * it to DocumentsUI at once. `Media` reuses the composer input; if that input
   * carries a long accept list (~80 MIME entries) the WebView resolves every
   * entry before the chooser is created — that is the visible delay.
   * The fix lives in the bundle (`generated/main.js`: PYb is the wildcard MIME),
   * so normally nothing is intercepted here. This listener is only a safety net
   * for a bundle update that brings the heavy list back: collapse `accept` to the
   * wildcard MIME and let the native path run unchanged.
   *
   * IMPORTANT: never preventDefault / stopPropagation on this click. React's
   * onClick is what calls input.click(); cancelling it (the old fast-picker
   * workaround did exactly that) leaves the dialog closed when the synthetic
   * picker fails, which is worse than the delay it tried to remove.
   * MainActivity.onShowFileChooser ignores `accept` entirely (always
   * ACTION_OPEN_DOCUMENT + ALLOW_MULTIPLE), so both entries behave identically. */
  function composerFileInput() {
    var box = document.querySelector(BOX) || document;
    var list;
    try { list = box.querySelectorAll("input[type='file']"); } catch (e) { return null; }
    for (var i = 0; i < list.length; i++) {
      if (!list[i].hasAttribute("webkitdirectory")) return list[i];
    }
    return null;
  }

  var MEDIA_LABEL = /^(Media|Files|Медиа|Файлы|媒体|媒体文件|文件)$/;
  var PHOTOS_LABEL = /^(Photos & Videos|Фото и видео|照片\/视频|照片图片)$/;
  var ACTION_LABEL = /^(Mentions|Actions|Browser|Упоминания|Действия|Браузер|提及|操作|浏览器)$/;

  function menuItemOf(el) {
    if (!el || !el.closest) return null;
    return el.closest("[role='menuitem'],[role='option']") ||
      el.closest("[role='menu'] button,[data-testid='bottom-sheet'] button");
  }

  document.addEventListener("click", function (e) {
    var item = menuItemOf(e.target);
    if (!item) return;
    var label = menuItemLabel(item);
    if (MEDIA_LABEL.test(label)) {
      var target = composerFileInput();
      if (target) target.setAttribute("accept", "*/*");
      return;
    }
    if (PHOTOS_LABEL.test(label)) {
      var targetPhotos = composerFileInput();
      if (targetPhotos) targetPhotos.setAttribute("accept", "image/*,video/*");
      return;
    }
    /* Mentions / Actions / Browser insert a chip — the user types next, so the
       keyboard must come back without an extra tap. */
    if (ACTION_LABEL.test(label)) {
      guard = { t: 0, block: false };
      lastUserEditorTap = Date.now();
      setTimeout(focusEditor, 20);
      setTimeout(focusEditor, 140);
    }
  }, true);

  /* ---- Mention chip (/browser, @file …) is removable -------------------- */
  var CHIP_SEL = "[data-beautiful-mention],[data-lexical-beautiful-mention]";

  function chipText(chip) {
    var holder = chip.parentElement && chip.parentElement.closest
      ? chip.parentElement : chip;
    return ((holder.textContent || chip.textContent || "")).trim();
  }

  function removeMentionNode(root, label) {
    var editor = root.__lexicalEditor;
    if (!editor || typeof editor.update !== "function") return false;
    var removed = false;
    try {
      editor.update(function () {
        var map = editor.getEditorState()._nodeMap;
        var victims = [];
        map.forEach(function (node) {
          try {
            if (node && typeof node.getType === "function" &&
                node.getType() === "beautifulMention" &&
                (node.getTextContent() || "").trim() === label) victims.push(node.getKey());
          } catch (e) {}
        });
        for (var i = 0; i < victims.length; i++) {
          var node = map.get(victims[i]);
          try { node.remove(); removed = true; } catch (e) {}
        }
      }, { discrete: true });
    } catch (e) { return false; }
    return removed;
  }

  function caretAfter(chip, root) {
    try {
      var sel = window.getSelection();
      var r = document.createRange();
      r.setStartAfter(chip);
      r.collapse(true);
      sel.removeAllRanges();
      sel.addRange(r);
      root.focus({ preventScroll: true });
    } catch (e) {}
  }

  function synthKey(root, key, keyCode) {
    try {
      root.dispatchEvent(new KeyboardEvent("keydown", {
        key: key, code: key, keyCode: keyCode, which: keyCode,
        bubbles: true, cancelable: true
      }));
    } catch (e) {}
  }

  function removeChip(root, chip) {
    guard = { t: 0, block: false };
    var label = chipText(chip);
    if (removeMentionNode(root, label)) { setTimeout(focusEditor, 60); return; }
    /* Fallback: Lexical's own Backspace handler with the caret right after it. */
    caretAfter(chip, root);
    synthKey(root, "Backspace", 8);
    setTimeout(function () {
      if (!document.contains(chip)) { setTimeout(focusEditor, 60); return; }
      caretAfter(chip, root);
      synthKey(root, "Backspace", 8);
    }, 130);
  }

  document.addEventListener("click", function (e) {
    var chip = e.target && e.target.closest ? e.target.closest(CHIP_SEL) : null;
    if (!chip) return;
    var root = chip.closest("[contenteditable='true']");
    if (!root) return;
    e.preventDefault();
    e.stopPropagation();
    removeChip(root, chip);
  }, true);

  /* ---- Chat input repaint nudge (No scroll jiggle) ------------------------ */
  function nudge() {
    var box = document.querySelector(BOX);
    if (!box || !box.contains(document.activeElement)) return;
    compositingAncestors(document.activeElement || box).forEach(repaint);
  }
  function nudgeSeries() { setTimeout(nudge, 120); }

  /* Whole-page repaint after returning from a system window */
  var OVERLAY_SEL = '[role="menu"],[role="listbox"],[role="dialog"],[data-select-popup],' +
    '[data-radix-popper-content-wrapper],.typeahead-popover,#typeahead-menu,' +
    '[data-testid="bottom-sheet"],[class*="animate-slideIn"],[class*="animate-in"],.z-\\[6000\\]';
  function repaintOverlays() {
    var nodes;
    try { nodes = document.querySelectorAll(OVERLAY_SEL); } catch (e) { return; }
    for (var i = 0; i < nodes.length; i++) repaint(nodes[i]);
  }
  function nudgePage() {
    repaintOverlays();
    var ae = document.activeElement;
    if (ae && ae !== document.body) compositingAncestors(ae).forEach(repaint);
  }
  var pageTimer = 0;
  function nudgePageSeries() {
    clearTimeout(pageTimer);
    pageTimer = setTimeout(nudgePage, 150);
  }

  /* Settings / Providers inputs live inside the settings panel, which is a
   * transformed (animated) subtree with its own scroll container and compositing
   * layer. Toggling body opacity does not force that layer to repaint, so the
   * keyboard can leave a black overlay over the fields. Repaint the field's own
   * scroll ancestor directly (a 1px scroll jiggle + an opacity/transform no-op). */
  function scrollAncestor(el) {
    for (var p = el && el.parentElement; p; p = p.parentElement) {
      var cs;
      try { cs = getComputedStyle(p); } catch (e) { continue; }
      if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 2) return p;
    }
    return document.scrollingElement || document.documentElement;
  }
  // Ancestors that sit on their own compositing layer (transform/filter/opacity/
  // fixed) — on this WebView the keyboard can leave that layer's texture black,
  // and only repainting THAT layer clears it.
  function compositingAncestors(el) {
    var out = [];
    for (var p = el && el.parentElement; p && p !== document.body; p = p.parentElement) {
      var cs; try { cs = getComputedStyle(p); } catch (e) { continue; }
      if ((cs.transform && cs.transform !== "none") || (cs.filter && cs.filter !== "none") ||
          (cs.backdropFilter && cs.backdropFilter !== "none") || /transform|opacity/.test(cs.willChange || "") ||
          (cs.opacity && cs.opacity !== "1") || cs.position === "fixed" || cs.position === "sticky") out.push(p);
    }
    return out;
  }
  /* Clear the black GPU texture on an ALREADY-compositing element by forcing it
   * to re-rasterize. A brief opacity delta does this; 0.999 for two frames is
   * imperceptible. CRITICAL: only call this on an element that is ALREADY its own
   * compositing layer (transform/filter/opacity/fixed). Never on <body> or a big
   * content scroller — toggling opacity there restructures child layers and makes
   * them flash black ("черные пятна"). That is why the earlier broad version was
   * wrong: here we repaint ONLY the specific layer that blacked out. */
  // Do not mutate compositing transforms on live app layers. Concurrent
  // repaint timers can overwrite an animation or change stacking order.
  function repaint(n) { if (n) void n.offsetWidth; }
  function revealProviderField(el) {
    if (!el || !el.isConnected || document.activeElement !== el) return;
    var rect = el.getBoundingClientRect();
    var vv = window.visualViewport;
    var bottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
    var top = vv ? vv.offsetTop : 0;
    if (rect.bottom > bottom - 12 || rect.top < top + 12) {
      try { el.scrollIntoView({block: "center", behavior: "auto"}); } catch (e) {}
    }
  }
  function revealProviderSeries(el) {
    fieldTimers.forEach(clearTimeout);
    fieldTimers = [0, 120, 300, 600].map(function (ms) { return setTimeout(function () { revealProviderField(el); }, ms); });
  }
  function nudgeField(el) {
    if (!el || !el.isConnected) return;
    try { el.scrollIntoView({ block: "center", behavior: "auto" }); } catch (e) {}
    // Compositing-safe: jiggle the scroll container by 1px (keeps the field above
    // the keyboard, re-rasterizes without layer changes).
    var sc = scrollAncestor(el);
    try { var top = sc.scrollTop; sc.scrollTop = top + 1; sc.scrollTop = top; } catch (e) {}
    // Clear the black texture ONLY on the containers that are already their own
    // compositing layer (the settings panel / popover). NOT body, NOT the scroll
    // container — repainting those causes the flashing black spots.
    compositingAncestors(el).forEach(repaint);
  }
  var fieldTimers = [];
  function nudgeFieldSeries(el) {
    fieldTimers.forEach(clearTimeout);
    fieldTimers = [120, 350].map(function (ms) { return setTimeout(function () { nudgeField(el); }, ms); });
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") {
      if (!isEditor(document.activeElement)) {
        guard = { t: Date.now(), block: true };
      }
      nudgePageSeries();
    }
  });

  /* Slash / mention list: show every item without an inner scroll (Out27),
   * compact rows, kept right above the input box. */
  function fitTypeahead() {
    var m = document.getElementById("typeahead-menu");
    if (!m) return;
    var all = m.querySelectorAll("*");
    for (var i = 0; i < all.length; i++) {
      var cs = getComputedStyle(all[i]);
      if (/(auto|scroll)/.test(cs.overflowY) || cs.maxHeight !== "none") {
        all[i].style.setProperty("max-height", "none", "important");
        all[i].style.setProperty("overflow", "visible", "important");
      }
    }
    m.classList.add("agy-typeahead");
    var box = document.querySelector(BOX);
    if (!box) return;
    var br = box.getBoundingClientRect(), h = m.getBoundingClientRect().height;
    var top = Math.max(4, br.top - h - 6);
    m.style.setProperty("top", Math.round(top + window.pageYOffset) + "px", "important");
  }
  /* Popovers / menus (projects "+", filter, …): narrow vertical cards like
   * Out27 — width by content, and the current value shown next to a row with
   * a submenu ("Group by  Project >") is hidden: it is visible in the submenu. */
  function fitPopups() {
    var ps = document.querySelectorAll("[class*='animate-slideIn']");
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i];
      if (p.closest("[data-testid^='model-selector']") || p.querySelector("[data-testid^='model-selector'],[data-testid='model-quota-refreshing']")) continue;
      if (p.matches("[data-select-popup],[role='listbox'],[role='menu']")) continue;   // menus keep their own width   // selects keep trigger width
      if (p.querySelector("input,textarea,[contenteditable='true']")) continue;
      p.style.setProperty("width", "max-content", "important");
      p.style.setProperty("min-width", "0", "important");
      p.style.setProperty("max-width", "min(240px, calc(100vw - 16px))", "important");
      var rows = p.querySelectorAll("button,[role='menuitem'],.main-row-trigger");
      for (var r = 0; r < rows.length; r++) {
        var row = rows[r];
        var texts = [];
        for (var c = 0; c < row.children.length; c++) {
          var ch = row.children[c];
          if (ch.tagName !== "svg" && (ch.textContent || "").trim()) texts.push(ch);
        }
        if (texts.length < 2 || !row.querySelector("svg")) continue;
        for (var t = 1; t < texts.length; t++) {
          if (/text-(muted|secondary)-foreground/.test(texts[t].className || "") || texts[t].querySelector("[class*='text-muted'],[class*='text-secondary']") || t === texts.length - 1) {
            texts[t].style.setProperty("display", "none", "important");
          }
        }
      }
    }
  }
  /* Позиционирование всплывающих окон и списков из архива 03_popup_positioning_engine.js:
   * Защита от вылета за правый и левый край экрана без ломки ширины и геометрии Base UI. */
  function compactPoppers() {
    var popups = document.querySelectorAll(
      "[role='menu'], [class*='animate-slideIn']:not([data-select-popup])"
    );
    var viewW = (window.visualViewport && window.visualViewport.width) || window.innerWidth;
    for (var i = 0; i < popups.length; i++) {
      var popup = popups[i];
      if (popup.closest("[data-testid*='model-selector']") || popup.matches("[data-select-popup]") || popup.closest("[data-select-popup]")) continue;
      var rect = popup.getBoundingClientRect();
      if (rect.width < 2 && rect.height < 2) continue;
      if (rect.right > viewW - 6) {
        var overflow = rect.right - (viewW - 6);
        var currentLeft = parseFloat(popup.style.left) || rect.left;
        popup.style.left = Math.max(6, Math.round(currentLeft - overflow)) + "px";
      }
      if (rect.left < 6) {
        popup.style.left = "6px";
      }
    }
  }

  /* Selects (Base UI select popup):
   * Списки с описанием пунктов (в Настройках: «Профиль безопасности», «Браузер»)
   * точно подгоняются по ширине карточки/колонки и выравниваются по ее левому краю,
   * не выходя за границы. */
  var selTrigger = null, selLoop = 0;
  function selTick() {
    if (selLoop) { clearTimeout(selLoop); selLoop = 0; }
    if (!document.querySelector("[data-select-popup]")) return;
    fitSelects();
    selLoop = setTimeout(function () {
      selLoop = 0;
      if (document.querySelector("[data-select-popup]")) fitSelects();
    }, 140);
  }
  document.addEventListener("pointerdown", function (e) {
    var t = e.target && e.target.closest ? e.target.closest("[role='combobox'],[aria-haspopup],button") : null;
    if (t && !t.closest("[data-select-popup]")) selTrigger = t;
  }, true);
  function fitSelects() {
    var ps = document.querySelectorAll("[data-select-popup]");
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i];
      var tr = (selTrigger && selTrigger.isConnected ? selTrigger : null) ||
               (p.id ? document.querySelector('[aria-controls="' + p.id + '"]') : null) ||
               (p.querySelector("[role='listbox']") && p.querySelector("[role='listbox']").id ?
                document.querySelector('[aria-controls="' + p.querySelector("[role='listbox']").id + '"]') : null) ||
               document.querySelector('[role="combobox"][aria-expanded="true"], button[aria-expanded="true"]');
      if (!tr) continue;
      var opts = p.querySelectorAll("[role='option']");
      var described = false;
      for (var o = 0; o < opts.length; o++) {
        var lines = (opts[o].textContent || "").split("\n").filter(function (x) { return x.trim(); });
        if (lines.length > 1) { described = true; break; }
      }
      if (!described) {
        p.style.removeProperty("translate");
        delete p.dataset.agyDx;
        continue;
      }
      var card = (tr.closest && (tr.closest(".rounded-xl, .divide-y, [class*='rounded-xl']") || tr.closest(".space-y-2"))) || tr.parentElement, vw = window.innerWidth;
      while (card && card !== document.body) {
        var cs = getComputedStyle(card), r = card.getBoundingClientRect();
        if (r.width >= vw * 0.7 && parseFloat(cs.borderTopWidth) > 0 && parseFloat(cs.borderTopLeftRadius) > 0) break;
        card = card.parentElement;
      }
      var cr = card && card !== document.body ? card.getBoundingClientRect() : { left: 16, width: vw - 32 };
      var targetW = Math.round(cr.width);
      p.style.setProperty("width", targetW + "px", "important");
      p.style.setProperty("min-width", "0", "important");
      p.style.setProperty("max-width", targetW + "px", "important");
      var cur = parseFloat(p.dataset.agyDx || "0") || 0;
      var base = p.getBoundingClientRect().left - cur;      // исходное положение floating-ui
      var dx = Math.round(cr.left - base);
      if (dx !== cur) {
        p.dataset.agyDx = String(dx);
        p.style.setProperty("translate", dx + "px 0", "important");
      }
    }
  }

  var RU_DIRECT_BACK_SEL = "[data-testid='mermaid-lightbox-close'],[data-testid='media-modal-close'],[data-testid='comments-modal-close'],[data-testid='cloud-trigger-detail-close'],[data-testid='rc-qr-fullscreen-overlay'],[data-testid='google-drive-back-btn'],[data-testid='create-abfs-workspace-back-button'],[data-testid='create-citc-workspace-back-button'],[data-testid='create-cog-workspace-back-button'],[data-testid='onboarding-back']";
  var RU_SIDE_OVERLAY_SEL = "[data-testid='in-tab-sidebar-overlay'],[data-testid='sidebar-popover-backdrop'],[data-testid='overview-panel-overlay-backdrop']";
  var RU_POPUP_SEL = "[data-select-popup],[class*='animate-slideIn'],#typeahead-menu,[data-testid='context-menu-popup'],[data-testid='lifted-context-menu'],[data-testid='workspace-mismatch-menu'],[role='menu'][data-open],[role='listbox'][data-open],[data-radix-popper-content-wrapper]";
  var RU_BACK_RE = /(?:^|\s|chevron_left|arrow_back|arrow_back_ios|chevron_backward|navigate_before)(Назад|Back|返回)$/i;
  var RU_BACK_ARIA_RE = /^(Назад|Back|返回)/i;

  function ruIsVisible(el) {
    if (!el || !el.isConnected) return false;
    if (el.hidden || el.hasAttribute("data-ending-style") || el.hasAttribute("data-closed")) return false;
    if (el.closest && el.closest("[hidden],[data-ending-style],[data-closed],[inert],[aria-hidden='true']")) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function ruIsBackBtn(btn) {
    if (!btn || !btn.isConnected) return false;
    var t = (btn.textContent || "").trim();
    var aria = (btn.getAttribute("aria-label") || "").trim();
    if (!RU_BACK_RE.test(t) && !RU_BACK_ARIA_RE.test(aria)) return false;
    if (!ruIsVisible(btn)) return false;
    var r = btn.getBoundingClientRect();
    return r.left >= -2 && r.left < window.innerWidth / 2;
  }

  function ruDispatchEscape(target) {
    var ev = { key: "Escape", code: "Escape", keyCode: 27, which: 27, bubbles: true, cancelable: true };
    try { document.dispatchEvent(new KeyboardEvent("keydown", ev)); } catch (_) {}
    if (target && target !== document) {
      try { target.dispatchEvent(new KeyboardEvent("keydown", ev)); } catch (_) {}
    }
  }

  function ruOutsidePress(el) {
    if (!el) return false;
    try {
      var opts = { bubbles: true, cancelable: true, view: window, button: 0, buttons: 1 };
      if (typeof PointerEvent === "function") {
        el.dispatchEvent(new PointerEvent("pointerdown", Object.assign({ pointerId: 1, pointerType: "touch", isPrimary: true }, opts)));
      }
      el.dispatchEvent(new MouseEvent("mousedown", opts));
      if (typeof PointerEvent === "function") {
        el.dispatchEvent(new PointerEvent("pointerup", Object.assign({ pointerId: 1, pointerType: "touch", isPrimary: true, buttons: 0 }, opts)));
      }
      el.dispatchEvent(new MouseEvent("mouseup", Object.assign({}, opts, { buttons: 0 })));
      el.click();
      return true;
    } catch (_) {
      try { el.click(); return true; } catch (__) { return false; }
    }
  }

  /* Fast, zero-reflow system Back handler: closes popups/subpages/modals/AuxPane
   * and keeps user in chat conversation rather than jumping back to Lobby /. */
  window.__agyBack = function () {
    if (window.__agyPulseClose && window.__agyPulseClose()) return true;
    if (window.__agyShieldClose && window.__agyShieldClose()) return true;
    var subPop = document.getElementById("agy-subagents-popover");
    if (subPop) { subPop.remove(); return true; }
    var customModal = document.querySelector(".agy-mcp-modal-overlay, .agy-cust-modal-overlay");
    if (customModal) { customModal.click(); return true; }

    var directBtns = document.querySelectorAll(RU_DIRECT_BACK_SEL);
    for (var db = 0; db < directBtns.length; db++) {
      if (ruIsVisible(directBtns[db])) { directBtns[db].click(); return true; }
    }
    var sideOverlays = document.querySelectorAll(RU_SIDE_OVERLAY_SEL);
    for (var so = sideOverlays.length - 1; so >= 0; so--) {
      if (ruIsVisible(sideOverlays[so])) { ruOutsidePress(sideOverlays[so]); return true; }
    }
    var popups = document.querySelectorAll(RU_POPUP_SEL);
    for (var p = popups.length - 1; p >= 0; p--) {
      if (!popups[p].closest("[data-testid='bottom-sheet']") && ruIsVisible(popups[p])) {
        ruDispatchEscape(document.activeElement || popups[p]);
        return true;
      }
    }

    var sheets = document.querySelectorAll("[data-testid='bottom-sheet']");
    var visibleSheets = [];
    for (var vs = 0; vs < sheets.length; vs++) {
      if (ruIsVisible(sheets[vs])) visibleSheets.push(sheets[vs]);
    }
    for (var s = visibleSheets.length - 1; s >= 0; s--) {
      var bs = visibleSheets[s].querySelectorAll("button");
      var foundBack = null;
      for (var b = 0; b < bs.length; b++) {
        if (ruIsBackBtn(bs[b])) foundBack = bs[b];
      }
      if (foundBack) { foundBack.click(); return true; }
    }
    for (var i = visibleSheets.length - 1; i >= 0; i--) {
      var sh = visibleSheets[i];
      var parent = sh.parentElement;
      var bd = (parent && parent.previousElementSibling && parent.previousElementSibling.getAttribute("data-testid") === "bottom-sheet-backdrop")
        ? parent.previousElementSibling : null;
      if (bd && !bd.hidden && !bd.hasAttribute("data-closed") && !bd.hasAttribute("data-ending-style")) {
        ruOutsidePress(bd);
      }
      ruDispatchEscape(document.activeElement || sh);
      if (visibleSheets.length === 1 && sh.getAttribute("data-sheet-depth") === "0" && !sh.querySelector("[data-testid*='model-selector']")) {
        (function (targetSheet) {
          setTimeout(function () {
            try {
              if (!targetSheet.isConnected || targetSheet.hidden || targetSheet.hasAttribute("data-ending-style") || targetSheet.hasAttribute("data-closed") || !targetSheet.hasAttribute("data-open")) return;
              var headTx = (targetSheet.textContent || "").slice(0, 800);
              if (/(Общие|General|常规)/.test(headTx) && /(Оформление|Appearance|外观)/.test(headTx)) return;
              var auxToggle = document.querySelector("[data-testid='mobile-toggle-aux-sidebar']");
              if (auxToggle && ruIsVisible(auxToggle)) auxToggle.click();
            } catch (_) {}
          }, 16);
        })(sh);
      }
      return true;
    }
    return false;
  };

  /* ---- Edge Swipe Back Gesture (left and right edges) --------------------
   * Swiping from left edge (x < 35px) to right, or right edge (x > window.innerWidth - 35px)
   * to left triggers navigation back one page. Settings sheet ignores edge swipe. */
  (function () {
    var touchStartX = 0, touchStartY = 0, isEdge = false;
    window.addEventListener("touchstart", function (e) {
      if (e.touches && e.touches.length === 1) {
        var x = e.touches[0].clientX;
        var y = e.touches[0].clientY;
        touchStartX = x;
        touchStartY = y;
        isEdge = (x <= 35 || x >= window.innerWidth - 35);
      } else {
        isEdge = false;
      }
    }, { passive: true });

    window.addEventListener("touchend", function (e) {
      if (!isEdge) return;
      isEdge = false;
      if (!e.changedTouches || e.changedTouches.length === 0) return;
      var dx = e.changedTouches[0].clientX - touchStartX;
      var dy = Math.abs(e.changedTouches[0].clientY - touchStartY);
      if (Math.abs(dx) > 55 && dy < 70) {
        if ((touchStartX <= 35 && dx > 0) || (touchStartX >= window.innerWidth - 35 && dx < 0)) {
          window.__agyBack();
        }
      }
    }, { passive: true });
  })();

  var popRaf = 0;
  function hasElementMutation(list) {
    for (var i = 0; i < list.length; i++) {
      var ad = list[i].addedNodes, rm = list[i].removedNodes;
      for (var a = 0; a < ad.length; a++) if (ad[a].nodeType === 1) return true;
      for (var r = 0; r < rm.length; r++) if (rm[r].nodeType === 1) return true;
    }
    return false;
  }
  var hasSelectPopup = false;
  function hasOverlayOrPopupMutation(list) {
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (!hasElementNodes(m.addedNodes) && !hasElementNodes(m.removedNodes)) continue;
      var t = m.target;
      if (t && t.closest && t.closest("[data-testid='agent-turn'],[data-testid='cascade-step']," + BOX + " [contenteditable='true']")) continue;
      return true;
    }
    return false;
  }
  function syncSelectPopupAndTick() {
    if (!hasSelectPopup || selLoop) return;
    if (!document.querySelector("[data-select-popup]")) { hasSelectPopup = false; return; }
    selTick();
  }
  new MutationObserver(function (list) {
    if (window.__agyTypingActive) return;
    if (!hasOverlayOrPopupMutation(list)) return;
    var sp = document.querySelector("[data-select-popup]");
    hasSelectPopup = !!sp;
    if (popRaf) return;
    if (!sp && !document.querySelector("[class*='animate-slideIn'], [role='menu']")) return;
    popRaf = requestAnimationFrame(function () {
      popRaf = 0;
      hasSelectPopup = !!document.querySelector("[data-select-popup]");
      fitPopups();
      compactPoppers();
      if (!selLoop) selTick();
    });
  }).observe(document.body, { childList: true, subtree: true });
  window.addEventListener("scroll", syncSelectPopupAndTick, true);
  window.addEventListener("resize", syncSelectPopupAndTick, true);

  var taRaf = 0;
  new MutationObserver(function () {
    if (taRaf || !document.getElementById("typeahead-menu")) return;
    taRaf = requestAnimationFrame(function () { taRaf = 0; fitTypeahead(); });
  }).observe(document.body, { childList: true, subtree: true });
  window.addEventListener("focus", nudgePageSeries);
  window.addEventListener("pageshow", nudgePageSeries);
  document.addEventListener("load", function (e) {
    if (e.target && e.target.tagName === "IMG" && e.target.closest && e.target.closest("[data-testid='input-attachment']")) nudgePageSeries();
  }, true);
  new MutationObserver(function (list) {
    if (window.__agyTypingActive) return;
    if (isAttachmentMutation(list, true)) nudgePageSeries();
  }).observe(document.documentElement, { childList: true, subtree: true });

  /* A context menu / select popover / bottom sheet opens on its own compositing
   * layer; on this WebView that layer can appear fully black. Repaint it the
   * moment it is added (and once more after its slide-in settles). */
  var ovTimers = [];
  function repaintOverlaysSeries() {
    ovTimers.forEach(clearTimeout);
    ovTimers = [setTimeout(repaintOverlays, 260)];
  }
  new MutationObserver(function (list) {
    if (window.__agyTypingActive) return;
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      var ad = m.addedNodes;
      if (!ad || !ad.length) continue;
      var t = m.target;
      if (t && t.closest && t.closest("[data-testid='agent-turn'],[data-testid='cascade-step']," + BOX)) continue;
      try {
        if (matchesNodeOrDesc(ad, OVERLAY_SEL)) { repaintOverlaysSeries(); return; }
      } catch (e) {}
    }
  }).observe(document.documentElement, { childList: true, subtree: true });

  /* The reasoning (Thinking) block is a maxHeight collapsible with its own
   * scroll/transform panel; on Mali WebViews that panel can render black when
   * expanded. Repaint only its container & direct scroll/panel children on
   * structural/expand-state changes (never on every characterData token). */
  var THINK = "[data-testid='thinking-collapsible-trigger']";
  var THINK_ACTIVE = THINK + "[aria-expanded='true']," + THINK + "[data-panel-open]," + THINK + "[data-open]," + THINK + "[data-state='open']";
  function repaintThinking() {
    if (document.hidden || window.__agyScrollingActive || window.__agyTypingActive) return;
    var trigs;
    try { trigs = document.querySelectorAll(THINK_ACTIVE); } catch (e) { return; }
    for (var i = 0; i < trigs.length; i++) {
      var blk = trigs[i].parentElement; if (!blk) continue;
      compositingAncestors(trigs[i]).forEach(repaint);
      repaint(blk);
      var kids = blk.children;
      for (var j = 0; j < kids.length && j < 12; j++) {
        repaint(kids[j]);
      }
    }
  }
  var thTimer = 0;
  function repaintThinkingSoon() {
    if (thTimer || document.hidden || window.__agyTypingActive) return;
    thTimer = setTimeout(function () { thTimer = 0; repaintThinking(); }, 450);
  }
  new MutationObserver(function (list) {
    if (thTimer || document.hidden || window.__agyScrollingActive || window.__agyTypingActive) return;
    try {
      var activeTrigs = null;
      for (var i = 0; i < list.length; i++) {
        var rec = list[i];
        var t = rec.target;
        var el = t && t.nodeType === 1 ? t : (t && t.parentElement);
        if (!el || (el.closest && el.closest(BOX))) continue;
        if (rec.type === "attributes") {
          if (el.matches && el.matches(THINK_ACTIVE)) {
            repaintThinkingSoon();
            return;
          }
          continue;
        }
        if (!rec.addedNodes || !rec.addedNodes.length) continue;
        if (!activeTrigs) {
          activeTrigs = document.querySelectorAll(THINK_ACTIVE);
          if (!activeTrigs.length) return;
        }
        for (var k = 0; k < activeTrigs.length; k++) {
          var blk = activeTrigs[k].parentElement;
          if (blk && (blk.contains(el) || (el.contains && el.contains(blk)))) {
            repaintThinkingSoon();
            return;
          }
        }
      }
    } catch (e) {}
  }).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["aria-expanded", "data-state", "data-open", "data-panel-open"]
  });
  // Expand / collapse: repaint through the animation.
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (t && t.closest && t.closest(THINK)) { [0, 120, 320].forEach(function (ms) { setTimeout(repaintThinking, ms); }); }
  }, true);

  document.addEventListener("focusin", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest(BOX)) { nudgeSeries(); return; }
    if (t.closest('.agy-providers')) {
      clearTimeout(pageTimer); revealProviderSeries(t);
      return;
    }
    // Any other editable field (settings inputs, Providers, Tools): opening the
    // keyboard can leave black areas on this WebView — repaint the whole page and
    // the field's own (transformed) scroll container.
    if (t.matches && t.matches("input:not([type='checkbox']):not([type='radio']),textarea,select,[contenteditable='true']")) { nudgePageSeries(); nudgeFieldSeries(t); }
  }, true);
  if (window.visualViewport) {
    var vvTimer = 0;
    var lastVvHeight = Math.round(window.visualViewport.height || window.innerHeight || 0);
    window.visualViewport.addEventListener("resize", function () {
      var curH = Math.round(window.visualViewport.height || 0);
      var shrink = lastVvHeight - curH;
      var absDelta = Math.abs(shrink);
      lastVvHeight = curH;
      // Ignore small IME candidate-bar height shifts or composer line wraps while typing;
      // only run Mali WebView anti-black-screen repaint when the soft keyboard actually opens (>80px drop).
      if (absDelta <= 80) return;
      clearTimeout(vvTimer);
      var ae = document.activeElement;
      var isInput = (ae && ae !== document.body && ae.matches && ae.matches("input:not([type='checkbox']):not([type='radio']),textarea,[contenteditable='true']"));
      if (!isInput || shrink <= 80 || window.__agyTypingActive) {
        return;
      }
      vvTimer = setTimeout(function () {
        if (window.__agyTypingActive) return;
        var active = document.activeElement;
        if (active && active.closest && active.closest('.agy-providers')) { revealProviderSeries(active); return; }
        nudgeSeries();
        var e = document.activeElement;
        if (e && e.matches && e.matches("input:not([type='checkbox']):not([type='radio']),textarea,select,[contenteditable='true']") && !e.closest(BOX)) nudgeFieldSeries(e);
      }, 60);
    }, { passive: true });
  }

  /* ---- Compact menus & Glass Popovers (Release 3.0.7) --------------------- */
  var lastTrigger = null;
  var sheetTriggers = new WeakMap();
  document.addEventListener("pointerdown", function (e) {
    var t = e.target && e.target.closest ? e.target.closest("button,[role='button']") : null;
    if (t && !t.closest("[data-testid='bottom-sheet']")) lastTrigger = t;
  }, true);

  var ITEM = "[role='menuitem'],[role='menuitemradio'],[role='menuitemcheckbox'],[role='option']";
  function sheetKind(sheet, trigger) {
    if (!sheet) return null;
    // Bottom sheet grabber indicates a modal full-sheet (Settings, Drawers), never a compact popover
    if (sheet.querySelector("[data-testid='bottom-sheet-grabber']")) return null;
    if (sheet.querySelector("[data-testid^='settings-nav-item'],[data-testid^='settings-']")) return null;
    if (sheet.querySelector(".agy-tools, .agy-tools-host, .agy-providers, .agy-providers-host, .agy-extensions, .agy-extensions-host, .agy-cust, .agy-customizations-host, .agy-mcp, .agy-mcp-host, .agy-backup, .agy-backup-host, .agy-about, .agy-about-host, .agy-feedback-host, .agy-dictation-host, .agy-brand-host")) return null;
    if (trigger && trigger.closest && (trigger.closest("[data-testid^='settings-nav-item']") || trigger.closest("[data-testid='model-selector-trigger']"))) return null;

    // Model selector: keep native bottom sheet as in builds prior to 3.0.6
    if (sheet.querySelector("[data-testid^='model-selector'],[data-testid='model-selector-panel'],[data-testid='model-quota-refreshing']")) return null;

    // Tabs / complex sheets (Settings, Workspace Drawer, Terminal, Files, History, Artifacts)
    if (sheet.querySelector("[role='tablist'], [role='tab']")) return null;

    // Any sheet that contains form inputs
    if (sheet.querySelector("input:not([type='checkbox']):not([type='radio']),textarea,[contenteditable='true']")) return null;

    var txt = (sheet.textContent || "").trim();
    if (txt.length > 220) return null;
    if (/^(Настройки|Settings|Оформление|Appearance|Провайдер|Поставщик|Provider|Расширения|Extensions|拓展插件|Пользователь|Customiz|MCP|Инструмент|Tools|Резерв|Backup|О приложении|About|Субагенты|Subagents|Файлы|Files|Терминал|Terminal|История|History|Артефакты|Artifacts|Изменённые|Modified|设置|外观|服务商|自定义|工具|备份|关于|子代理|子智能体|文件|终端|历史|产物|已修改)/i.test(txt)) return null;

    var btns = sheet.querySelectorAll("button, [role='menuitem'], [role='option']");
    if (btns.length === 0 || btns.length > 9) return null;

    if (sheet.querySelector("[role='option'],[role='menuitemradio']")) return "select";
    if (sheet.querySelector(ITEM)) return "menu";
    if (!sheet.style.height && btns.length <= 9 && txt.length < 220) return "menu";
    return null;
  }

  function lines(el) {
    /* textContent вместо innerText: innerText принудительно пересчитывает
       layout (рефлоу) и вызывал подтормаживание при открытии медиа-меню. */
    return (el.textContent || "").split("\n").map(function (x) { return x.trim(); }).filter(Boolean);
  }

  function layoutCompact() {
    /* Ранний выход: если bottom-sheet нет в DOM, ничего не делаем —
       избегаем лишних querySelectorAll/getComputedStyle на каждую мутацию. */
    if (!document.querySelector("[data-testid='bottom-sheet']")) {
      if (sheetTriggers.size) sheetTriggers.clear();
      return;
    }
    var sheets = document.querySelectorAll("[data-testid='bottom-sheet']");
    var backs = document.querySelectorAll("[data-testid='bottom-sheet-backdrop']");
    var compactBacks = new Set();
    for (var i = 0; i < sheets.length; i++) {
      var sh = sheets[i];
      var kind = sheetKind(sh, sheetTriggers.get(sh) || lastTrigger);
      if (!kind) {
        sheetTriggers.delete(sh);
        if (sh.classList.contains("agy-compact-sheet")) {
          sh.classList.remove("agy-compact-sheet", "agy-tight-menu", "agy-model-menu");
          ["left", "top", "bottom", "width", "max-height", "transform"].forEach(function (k) { sh.style.removeProperty(k); });
        }
        continue;
      }
      if (!sheetTriggers.has(sh) && lastTrigger && lastTrigger.isConnected) sheetTriggers.set(sh, lastTrigger);
      sh.classList.add("agy-compact-sheet");
      sh.classList.toggle("agy-model-menu", kind === "model-menu");
      var layer = sh.parentElement;
      var z = layer ? parseInt(getComputedStyle(layer).zIndex, 10) : NaN;
      for (var k = 0; k < backs.length; k++) {
        if (parseInt(getComputedStyle(backs[k]).zIndex, 10) === z - 1) compactBacks.add(backs[k]);
      }
      var viewport = window.visualViewport;
      var vw = window.innerWidth, vh = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
      var trigger = sheetTriggers.get(sh);
      var r = trigger && trigger.isConnected ? trigger.getBoundingClientRect() : null;
      var tw = r ? r.width : 0;
      var ls = lines(sh);
      var short = ls.length > 0 && ls.every(function (x) { return x.length <= 26; });
      var w;
      if (kind === "model-menu") w = Math.round(Math.min(340, vw - 20));
      else if (kind === "select" && tw >= 60) w = tw;
      else if (short) w = Math.round(Math.min(188, Math.max(tw, 124)));
      else w = 0;
      sh.classList.toggle("agy-tight-menu", short);
      if (w) sh.style.setProperty("width", Math.min(w, vw - 16) + "px", "important");
      else sh.style.removeProperty("width");
      var rect = sh.getBoundingClientRect();
      var ww = rect.width, h = rect.height;
      var left, placeAbove = false, top = 0, bottom = 0;
      if (r) {
        if (kind === "select") left = r.left;
        else left = (r.left + r.width / 2 > vw / 2) ? r.right - ww : r.left;
        var spaceBelow = vh - r.bottom - 8, spaceAbove = r.top - 8;
        placeAbove = spaceBelow < Math.min(h, 260) && spaceAbove > spaceBelow;
        if (placeAbove) bottom = Math.round(window.innerHeight - r.top + 6);
        else top = Math.round(r.bottom + 6);
      } else {
        left = (vw - ww) / 2; placeAbove = true; bottom = 16;
      }
      left = Math.max(8, Math.min(left, vw - ww - 8));
      sh.style.setProperty("left", Math.round(left) + "px", "important");
      if (placeAbove) {
        sh.style.setProperty("bottom", bottom + "px", "important");
        sh.style.setProperty("top", "auto", "important");
        sh.style.setProperty("max-height", Math.max(120, (r ? r.top : vh) - 14) + "px", "important");
      } else {
        sh.style.setProperty("top", top + "px", "important");
        sh.style.setProperty("bottom", "auto", "important");
        sh.style.setProperty("max-height", Math.max(120, vh - top - 8) + "px", "important");
      }
    }
    for (var b = 0; b < backs.length; b++) backs[b].classList.toggle("agy-compact-backdrop", compactBacks.has(backs[b]));
  }
  var compactRaf = 0;
  var hasCompactCandidate = isBottomSheetVisible();
  function scheduleCompact() {
    if (compactRaf || !hasCompactCandidate) return;
    compactRaf = requestAnimationFrame(function () {
      compactRaf = 0;
      hasCompactCandidate = isBottomSheetVisible();
      if (!hasCompactCandidate) {
        if (sheetTriggers.size) sheetTriggers.clear();
        return;
      }
      layoutCompact();
    });
  }
  function scheduleCompactOnScroll() {
    if (!hasCompactCandidate || window.__agyScrollingActive) return;
    scheduleCompact();
  }
  new MutationObserver(function (list) {
    if (!hasSheetOrPortalMutation(list)) return;
    hasCompactCandidate = isBottomSheetVisible();
    if (!hasCompactCandidate) {
      if (sheetTriggers.size) sheetTriggers.clear();
      return;
    }
    scheduleCompact();
  }).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["hidden", "aria-hidden", "data-closed", "data-ending-style"]
  });
  window.addEventListener("resize", scheduleCompact, { passive: true });
  window.addEventListener("scroll", scheduleCompactOnScroll, { passive: true });
  document.addEventListener("scroll", scheduleCompactOnScroll, { passive: true, capture: true });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", scheduleCompact, { passive: true });
    window.visualViewport.addEventListener("scroll", scheduleCompactOnScroll, { passive: true });
  }
  if (window.ResizeObserver) {
    var compRoDebounce = 0;
    var composerObserver = new ResizeObserver(function () {
      if (window.__agyTypingActive) return;
      if (compRoDebounce) clearTimeout(compRoDebounce);
      compRoDebounce = setTimeout(function () {
        compRoDebounce = 0;
        scheduleCompact();
      }, 160);
    });
    var lastObservedBox = null;
    function watchComposer() {
      if (window.__agyTypingActive) return;
      if (lastObservedBox && lastObservedBox.isConnected) return;
      var box = document.querySelector(BOX);
      if (box) {
        lastObservedBox = box;
        if (!box.__agyCompactObserved) { box.__agyCompactObserved = true; composerObserver.observe(box); }
      }
    }
    new MutationObserver(function () {
      if (window.__agyTypingActive) return;
      watchComposer();
    }).observe(document.documentElement, { childList: true, subtree: true });
    watchComposer();
  }

})();

/* ===================================================================== *
 * Provider-mode voice input (local, on-device) — drives the NATIVE mic button.
 *
 * In provider mode the core's own Gemini transcription is unavailable, so the
 * core streaming path can't work. Instead of a separate button, we hijack the
 * app's own mic button: when it is tapped in provider mode we intercept the tap
 * in the capture phase (React's handler never runs), drive Android's on-device
 * SpeechRecognizer (AgySTT bridge — no key, no cost) and insert the recognised
 * text straight into the chat editor. In standard mode we do nothing and the
 * button behaves exactly as before.
 *
 * The native mic button is `vA`: <button aria-label="Record voice memo"> (or
 * "Stop recording" while recording). We match it by that aria-label.
 * ===================================================================== */
(function () {
  // Prefer the offline streaming engine (Vosk: continuous, no beep, no reconnect)
  // when the model is bundled; otherwise fall back to the system SpeechRecognizer
  // (AgySTT: one phrase per tap). Both expose the same poll protocol, so the UI
  // below is identical for either.
  function voskReady() { try { return !!(window.AgyVosk && window.AgyVosk.available && window.AgyVosk.available()); } catch (e) { return false; } }
  var VOSK = voskReady() ? window.AgyVosk : null;   // offline streaming (preferred)
  var SYS = window.AgySTT || null;                   // system recognizer (fallback)
  if (!VOSK && !SYS) return;
  var BOX = "[data-testid='agent-input-box']";
  var MIC_SEL = 'button[aria-label="Record voice memo"],button[aria-label="Stop recording"],button[aria-label="Записать голосовое сообщение"],button[aria-label="Остановить запись"],button[aria-label="录制语音消息"],button[aria-label="停止录音"]';
  var listening = false, pollTimer = null, liveBtn = null, lastPartial = "", gotFinal = false;
  var curEng = null, sawEvent = false, wdTimer = 0;

  function providerMode() {
    try { 
      var s = window.__agyProviderSpecs && window.__agyProviderSpecs();
      return !!(s && s.length); 
    } catch (e) { 
      console.log("[AgyMic] providerMode error:", e);
      return false; 
    }
  }
  function editorEl() {
    var box = document.querySelector(BOX);
    if (!box) return null;
    return box.querySelector("[contenteditable='true']") || box.querySelector("textarea");
  }
  function placeCaret(ed) {
    // execCommand("insertText") needs a live selection INSIDE the editor;
    // tapping the mic button leaves the caret elsewhere, so put it at the end.
    try {
      var sel = window.getSelection();
      if (!sel) return;
      if (!sel.rangeCount || !ed.contains(sel.anchorNode)) {
        var r = document.createRange();
        r.selectNodeContents(ed); r.collapse(false);
        sel.removeAllRanges(); sel.addRange(r);
      }
    } catch (e) {}
  }
  function insertText(text) {
    var ed = editorEl();
    if (!ed) return false;
    try { ed.focus(); } catch (e) {}
    placeCaret(ed);
    var ok = false;
    try { ok = document.execCommand("insertText", false, text); } catch (e) {}
    if (!ok) {
      try {
        ed.dispatchEvent(new InputEvent("beforeinput", { inputType: "insertText", data: text, bubbles: true, cancelable: true }));
        ed.dispatchEvent(new InputEvent("input", { inputType: "insertText", data: text, bubbles: true }));
        ok = true;
      } catch (e2) {}
    }
    return ok;
  }
  function mark(on) {
    // Visual feedback on the native button (re-applied each poll tick, since React re-renders).
    var b = liveBtn && liveBtn.isConnected ? liveBtn : document.querySelector(MIC_SEL);
    if (!b) return;
    if (on) b.classList.add("agy-stt-live"); else b.classList.remove("agy-stt-live");
  }
  function stopPoll() { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } mark(false); }
  // If an utterance produced only interim results (no final arrived), commit the
  // last interim so speech is never silently lost.
  function flushPartial() {
    if (!gotFinal && lastPartial) { insertText(lastPartial.replace(/\s+$/, "") + " "); }
    lastPartial = ""; gotFinal = false;
  }
  function startPoll() {
    stopPoll();
    var boxCheckTicks = 0;
    pollTimer = setInterval(function () {
      if (listening) {
        mark(true);
        if (++boxCheckTicks >= 6) {
          boxCheckTicks = 0;
          if (!providerMode() || !document.querySelector(BOX)) { hardStop(); return; }
        }
      }
      var e; try { e = curEng ? curEng.pollStt() : ""; } catch (err) { e = ""; }
      if (!e) return;
      sawEvent = true;
      var tag = e.charAt(0);
      if (tag === "F") { var t = e.slice(2); if (t) { insertText(t.replace(/\s+$/, "") + " "); gotFinal = true; } lastPartial = ""; }
      else if (tag === "P") { lastPartial = e.slice(2); }       // remember newest interim
      else if (tag === "R" || tag === "B") { lastPartial = ""; gotFinal = false; } // new utterance
      else if (tag === "E") {
        // Offline engine failed (e.g. model/native-lib load) -> fall back to the
        // system recogniser instead of dying.
        if (curEng === VOSK && SYS && listening) { clearWd(); lastPartial = ""; gotFinal = false; engStart(SYS); }
        else { flushPartial(); listening = false; stopPoll(); }
      }
      else if (tag === "X") {
        // Vosk "X" only on real stop; but if it ended without ever producing a
        // result and we have a fallback, switch to it.
        if (curEng === VOSK && SYS && listening && !gotFinal && !lastPartial) { clearWd(); engStart(SYS); }
        else { flushPartial(); listening = false; stopPoll(); }
      }
    }, 180);
  }
  function dictCfg() { try { return (window.__agyDictationCfg && window.__agyDictationCfg()) || {}; } catch (e) { return {}; } }
  function uiLang() {
    // Dictation language: the explicit choice from the Dictation tab, else the
    // app's UI language (agy_i18n sets <html data-agy-language="zh|en">).
    var c = dictCfg();
    if (c.lang === "zh") return "zh-CN";
    if (c.lang === "en") return "en-US";
    var l;
    try { l = (document.documentElement.getAttribute("data-agy-language") || "en").toLowerCase(); } catch (e) { l = "en"; }
    return l.indexOf("zh") === 0 ? "zh-CN" : "en-US";
  }
  function pickEngine() {
    // Engine from the Dictation tab: system / vosk / auto (Vosk if present).
    var c = dictCfg();
    if (c.engine === "system") return SYS || VOSK;
    if (c.engine === "vosk") return VOSK || SYS;
    return VOSK || SYS;
  }
  function clearWd() { if (wdTimer) { clearTimeout(wdTimer); wdTimer = 0; } }
  function engStart(eng) {
    curEng = eng; sawEvent = false;
    try { eng.ensurePermission && eng.ensurePermission(); } catch (e) {}
    var r = "ERR"; try { r = eng.start(uiLang()); } catch (e) { console.error("[AgyMic] eng.start error:", e); }
    console.log("[AgyMic] engStart engine:", (eng === VOSK ? "VOSK" : "SYS"), "lang:", uiLang(), "result:", r);
    return !(typeof r === "string" && r.indexOf("ERR") === 0);
  }
  function startListening(btn) {
    liveBtn = btn || null;
    var eng = pickEngine();
    if (!eng) { listening = false; return; }
    if (!engStart(eng)) { listening = false; return; } // e.g. permission just requested — tap again
    listening = true;
    var ed = editorEl(); if (ed) try { ed.focus(); } catch (e) {}
    mark(true); startPoll();
    // Watchdog: if the offline engine (Vosk) produces nothing (e.g. native lib
    // failed to load), fall back to the system recogniser so the mic still works.
    clearWd();
    if (eng === VOSK && SYS) {
      wdTimer = setTimeout(function () {
        if (listening && !sawEvent) {
          try { VOSK.stop && VOSK.stop(); } catch (e) {}
          lastPartial = ""; gotFinal = false;
          engStart(SYS);
        }
      }, 4500);
    }
  }
  function stopListening() {
    if (!listening) return;
    clearWd();
    try { if (curEng) curEng.stop(); } catch (e) {}
    listening = false;
    flushPartial();
    setTimeout(stopPoll, 600);
  }
  function toggle(btn) { if (listening) stopListening(); else startListening(btn); }

  // Capture-phase: intercept the native mic tap BEFORE React, in all chat modes.
  document.addEventListener("click", function (e) {
    if (!providerMode()) return; // Standard models use the original core transcription.
    if (dictCfg().enabled === false) return;   // voice input turned off in the Dictation tab
    var b = e.target && e.target.closest && e.target.closest(MIC_SEL);
    if (!b) return;
    var pm = providerMode();
    console.log("[AgyMic] Mic button tapped! providerMode:", pm, "dictCfg:", dictCfg());
    e.preventDefault();
    e.stopPropagation();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    toggle(b);
  }, true);

  // Hard stop: cancel recognition immediately and clear state. Used whenever the
  // app is backgrounded or the chat is left, so the recogniser never keeps
  // running (and beeping) off-screen.
  function hardStop() {
    clearWd();
    try { if (curEng) { if (curEng.cancel) curEng.cancel(); else curEng.stop(); } } catch (e) {}
    listening = false; lastPartial = ""; gotFinal = false; stopPoll();
  }
  // App backgrounded / tab hidden -> stop at once (this was the "keeps beeping in
  // the background" bug: we only stopped when leaving provider mode before).
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState !== "visible" && listening) hardStop();
  });
  window.addEventListener("pagehide", function () { if (listening) hardStop(); }, true);
  window.addEventListener("blur", function () { if (listening && document.visibilityState !== "visible") hardStop(); }, true);

})();

/* Dismiss expired November 2026 third-party model notice (Claude 4.6 -> 5.5) */
(function () {
  var scheduled = false, seen = new WeakSet();
  function dismissNotice() {
    scheduled = false;
    if (!document.body) return;

    // Check only small standalone notice dialogs/alerts, never bottom-sheets or settings pages
    var candidates = document.querySelectorAll(
      '[role="dialog"], [role="alertdialog"], [data-radix-portal]'
    );
    for (var k = 0; k < candidates.length; k++) {
      var node = candidates[k];
      if (
        node.getAttribute('data-testid') === 'bottom-sheet' ||
        node.closest('[data-testid="bottom-sheet"], [data-testid="agent-input-box"], .agy-providers, .agy-extensions, .agy-extensions-host, .agy-cust, .agy-mcp, .agy-tools, .agy-backup, .agy-about') ||
        node.querySelector('[data-testid="bottom-sheet"], [data-testid^="settings-"], .agy-providers, .agy-extensions, .agy-extensions-host, .agy-cust, .agy-mcp, .agy-tools, .agy-backup, .agy-about')
      ) {
        continue;
      }
      var text = (node.textContent || '').toLowerCase();
      if (text.length > 450) continue;
      var hasModelNotice =
        (text.indexOf('opus 5.5') >= 0 || text.indexOf('sonnet 5.5') >= 0) &&
        (text.indexOf('2 ноября') >= 0 || text.indexOf('november 2') >= 0);
      if (!hasModelNotice) continue;

      var container = node;

      // Click close / ok / dismiss button
      var btns = container.querySelectorAll('button');
      var clicked = false;
      for (var i = 0; i < btns.length; i++) {
        var b = btns[i];
        if (seen.has(b)) continue;
        var lbl = (b.textContent || b.getAttribute('aria-label') || b.getAttribute('title') || '').trim().toLowerCase();
        if (/^(понятно|ok|ок|закрыть|close|dismiss|got it|хорошо|продолжить|continue)$/i.test(lbl)) {
          seen.add(b);
          try { b.click(); } catch (e) {}
          clicked = true;
          break;
        }
      }
      if (!clicked && btns.length === 1 && !seen.has(btns[0])) {
        seen.add(btns[0]);
        try { btns[0].click(); } catch (e) {}
      }

      // Hide container immediately to prevent flashing
      container.style.display = 'none';
      container.setAttribute('aria-hidden', 'true');
    }
  }

  var DIALOG_SEL = '[role="dialog"], [role="alertdialog"], [data-radix-portal]';
  function schedule() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(dismissNotice);
    }
  }

  function start() {
    var obs = new MutationObserver(function (records) {
      if (scheduled || window.__agyTypingActive) return;
      for (var i = 0; i < records.length; i++) {
        var added = records[i].addedNodes;
        if (!added || !added.length) continue;
        for (var j = 0; j < added.length; j++) {
          var n = added[j];
          if (n && n.nodeType === 1) {
            if ((n.matches && n.matches(DIALOG_SEL)) || (n.querySelector && n.querySelector(DIALOG_SEL))) {
              schedule();
              return;
            }
          }
        }
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });
    schedule();
    // Re-check right after login, then disconnect observer to avoid permanent DOM watch
    setTimeout(schedule, 600);
    setTimeout(schedule, 2200);
    setTimeout(function () { try { obs.disconnect(); } catch (e) {} }, 25000);
  }

  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
})();

/* -------------------------------------------------------------------------- */
/* Agent Shade Reply & Chat Insertion Bridge (Release 3.0.6)                  */
/* -------------------------------------------------------------------------- */
(function() {
  var BOX = "[data-testid='agent-input-box']";

  function getEditor() {
    var box = document.querySelector(BOX);
    if (!box) return document.querySelector("[contenteditable='true']");
    return box.querySelector("[contenteditable='true']") || box.querySelector("textarea") || box;
  }

  function placeCaretAtEnd(ed) {
    try {
      var sel = window.getSelection();
      if (!sel) return;
      if (!sel.rangeCount || !ed.contains(sel.anchorNode)) {
        var r = document.createRange();
        r.selectNodeContents(ed);
        r.collapse(false);
        sel.removeAllRanges();
        sel.addRange(r);
      }
    } catch (e) {}
  }

  window.__agyInsertIntoChat = function(text, send) {
    if (!text) return false;
    var ed = getEditor();
    if (!ed) return false;
    /* Unlock focus guard so programmatic insertion (subagents, notification replies) is never blocked */
    guard = { t: 0, block: false };
    lastUserEditorTap = Date.now();
    try { nativeFocus.call(ed, { preventScroll: true }); } catch (e) {
      try { nativeFocus.call(ed); } catch (_) {}
    }
    try {
      var sel = window.getSelection();
      if (sel) {
        var r = document.createRange();
        r.selectNodeContents(ed);
        r.collapse(false);
        sel.removeAllRanges();
        if (typeof nativeAddRange === "function") nativeAddRange.call(sel, r);
        else sel.addRange(r);
      }
    } catch (e) {}

    var ok = false;
    try {
      ok = !!document.execCommand("insertText", false, text);
    } catch (e) { ok = false; }

    /* Lexical updates DOM asynchronously on the next microtask, so NEVER check
       ed.textContent synchronously after execCommand and cascade into paste +
       beforeinput + input (that caused 4x duplicate insertions!). Only fall back
       if execCommand itself returned false / threw. */
    if (!ok) {
      try {
        var dt = new DataTransfer();
        dt.setData("text/plain", text);
        ed.dispatchEvent(new ClipboardEvent("paste", {
          clipboardData: dt,
          bubbles: true,
          cancelable: true
        }));
        ok = true;
      } catch (e1) {
        try {
          ed.dispatchEvent(new InputEvent("beforeinput", { inputType: "insertText", data: text, bubbles: true, cancelable: true }));
          ok = true;
        } catch (e2) {}
      }
    }

    if (send) {
      setTimeout(function() {
        var box = document.querySelector(BOX);
        var sendBtn = box ? (box.querySelector("button[data-testid='send-button']") || box.querySelector("button[aria-label*='Send']")) : null;
        if (!sendBtn) sendBtn = document.querySelector("button[data-testid='send-button']") || document.querySelector("button[aria-label*='Send']");
        if (sendBtn && !sendBtn.disabled) {
          sendBtn.click();
        }
      }, 100);
    }
    return ok;
  };

  var lastShadeTime = 0;
  window.__agyOnShadeReply = function(payload) {
    if (!payload) return;
    if (payload.time && payload.time === lastShadeTime) return;
    if (payload.time) lastShadeTime = payload.time;
    var text = payload.text || "";
    var isApprove = (payload.type === "approve" || text === "__AGY_APPROVE__");

    if (isApprove) {
      var btns = Array.from(document.querySelectorAll("button"));
      var approveBtn = btns.find(function(b) {
        if (!b.offsetParent) return false;
        var tid = b.getAttribute("data-testid") || "";
        if (tid === "run-button" || tid === "accept-action-button" || tid === "approve-button") return true;
        var t = (b.textContent || "").trim().toLowerCase();
        return /^(разрешить|разрешить один раз|разрешить всегда|выполнить|продолжить|run|allow|allow once|always allow|accept|允许|仅允许本次执行|始终允许|运行|运行命令|执行|继续|接受|批准|提交)$/i.test(t);
      });
      if (approveBtn) {
        approveBtn.click();
      }
      return;
    }

    if (text && text !== "__AGY_APPROVE__") {
      window.__agyInsertIntoChat(text, true);
    }
  };

  /* Event-driven drain of queued Android shade replies (primary delivery is direct
     push from AgyShade.java -> window.__agyOnShadeReply; drain once on startup and resume). */
  function drainShadeReplies() {
    try {
      if (window.AgyShade && typeof window.AgyShade.pollReplies === "function") {
        var res = window.AgyShade.pollReplies();
        if (res && res !== "[]") {
          var arr = JSON.parse(res);
          for (var i = 0; i < arr.length; i++) {
            window.__agyOnShadeReply(arr[i]);
          }
        }
      }
    } catch (e) {}
  }
  setTimeout(drainShadeReplies, 600);
  window.addEventListener("agy:host-resume", drainShadeReplies);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) drainShadeReplies();
  });

  /* Watch for approval prompts and agent responses to post Android notifications
     ONLY while backgrounded (zero foreground polling overhead). */
  var lastNotifiedApproval = 0;
  var lastApprovalSnippet = "";
  var lastNotifiedMessage = "";
  var bgActTimer = 0;
  var bgIdleTicks = 0;
  function shieldAutoMode() {
    try {
      var o = JSON.parse(window.localStorage.getItem("agyShieldOv") || "{}");
      return !!o && o.term === 3;
    } catch (e) { return false; }
  }
  if (!window.AgyShade && window.Android && typeof window.Android.postNotification === "function") {
    window.AgyShade = {
      notify: function (tag, title, body) {
        try { window.Android.postNotification(String(title || "Antigravity"), String(body || ""), String(tag || "agy")); } catch (e) {}
      }
    };
  }
  function cancelForegroundNotifs() {
    try {
      if (window.AgyShade && window.AgyShade.cancel) {
        window.AgyShade.cancel("agent_progress");
        window.AgyShade.cancel("agent_approval");
      }
    } catch (e) {}
  }
  function stopBgActivityWatch() {
    if (bgActTimer) {
      clearInterval(bgActTimer);
      bgActTimer = 0;
    }
    bgIdleTicks = 0;
  }
  function checkAgentActivity() {
    try {
      if (!document.hidden) {
        stopBgActivityWatch();
        cancelForegroundNotifs();
        return;
      }
      if (!window.AgyShade || typeof window.AgyShade.notify !== "function") return;

      var running = typeof window.__agyIsChatRunning === "function" && window.__agyIsChatRunning();

      // 1. Approval requests (background only)
      var btns = Array.from(document.querySelectorAll("button"));
      var approveBtn = null;
      if (!shieldAutoMode()) {
        approveBtn = btns.find(function (b) {
          if (b.disabled) return false;
          if (b.closest("[data-testid='bottom-sheet'],.agy-providers,.agy-cust,.agy-mcp,.agy-tools")) return false;
          var t = (b.textContent || "").trim().toLowerCase();
          return /^(allow|allow once|always allow|yes, allow once|yes, allow this time|仅允许本次执行|始终允许|允许)$/i.test(t) ||
            b.getAttribute("data-testid") === "run-button" || b.getAttribute("data-testid") === "accept-action-button";
        });
      }

      if (approveBtn) {
        bgIdleTicks = 0;
        var now = Date.now();
        var container = approveBtn.closest("[class*='step'],[class*='card'],[role='dialog']") || approveBtn.parentElement;
        var textSnippet = container ? (container.textContent || "").replace(/\s+/g, " ").trim().slice(0, 160) : subTxt("", "Agent action confirmation required", "需要确认代理操作");
        if (textSnippet !== lastApprovalSnippet || (now - lastNotifiedApproval > 300000)) {
          lastApprovalSnippet = textSnippet;
          lastNotifiedApproval = now;
          window.AgyShade.notify("agent_approval", subTxt("", "Antigravity — Action Required", "Antigravity — 需要确认操作"), textSnippet, true);
        }
      } else {
        if (lastApprovalSnippet) {
          lastApprovalSnippet = "";
          try { if (window.AgyShade.cancel) window.AgyShade.cancel("agent_approval"); } catch (e) {}
        }
        try { if (window.AgyShade.cancel) window.AgyShade.cancel("agent_progress"); } catch (e) {}
      }

      // 2. Detect Agent Response completion (background only)
      var responses = document.querySelectorAll("[data-testid='agent-turn'],[class*='agent-message'],[data-testid='cascade-step']");
      if (responses.length > 0) {
        var lastResp = responses[responses.length - 1];
        var respText = (lastResp.textContent || "").replace(/\s+/g, " ").trim();
        if (respText && respText !== lastNotifiedMessage && respText.length > 10) {
          var isStreaming = running || !!lastResp.querySelector("[class*='animate-spin'],.spinner,[data-testid='spinner']");
          if (!isStreaming) {
            lastNotifiedMessage = respText;
            var snippet = respText.slice(0, 150) + (respText.length > 150 ? "..." : "");
            window.AgyShade.notify("agent_reply", subTxt("", "Antigravity — Agent Reply", "Antigravity — 代理回复"), snippet, false);
          }
        }
      }

      // Stop background polling once fully idle (no running stream and no pending approval)
      if (running || approveBtn) {
        bgIdleTicks = 0;
      } else {
        bgIdleTicks++;
        if (bgIdleTicks >= 8) {
          stopBgActivityWatch();
        }
      }
    } catch (e) {}
  }
  function startBgActivityWatch() {
    if (!document.hidden) return;
    bgIdleTicks = 0;
    checkAgentActivity();
    if (!bgActTimer) {
      bgActTimer = setInterval(checkAgentActivity, 3000);
    }
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) startBgActivityWatch();
    else { stopBgActivityWatch(); cancelForegroundNotifs(); }
  });
  window.addEventListener("agy:host-resume", function () {
    stopBgActivityWatch();
    cancelForegroundNotifs();
  });
  window.addEventListener("agy:agent-busy", function () {
    if (document.hidden) startBgActivityWatch();
  });
  var SVG_ICONS = {
    bot: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/></svg>',
    search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    bug: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m8 2 1.88 1.88"/><path d="M14.12 3.88 16 2"/><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"/><path d="M12 20v-9"/><path d="M6.53 9C4.6 8.8 3 7.1 3 5"/><path d="M6 13H2"/><path d="M3 21c0-2.1 1.7-3.9 3.8-4"/><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4"/><path d="M22 13h-4"/><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4"/></svg>',
    code: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
    doc: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/><line x1="10" x2="8" y1="9" y2="9"/></svg>',
    shield: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>',
    test: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/></svg>',
    image: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>',
    cpu: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/></svg>'
  };

  function subLang() {
    try { return (window.__agyI18n && window.__agyI18n.getLanguage()) || document.documentElement.getAttribute("data-agy-language") || "en"; }
    catch (e) { return "en"; }
  }
  function subTxt(_ru, en, zh) {
    return subLang() === "zh" ? (zh || en) : en;
  }

  var CHAT_SUBAGENTS = [
    { id: "self", name: "self", ruTitle: "Текущий агент", enTitle: "Current agent", zhTitle: "当前主代理", ruDesc: "Копия контекста и инструментов", enDesc: "Clone current context & tools", zhDesc: "继承当前对话上下文与全部工具", svg: SVG_ICONS.bot },
    { id: "research", name: "research", ruTitle: "Исследователь", enTitle: "Researcher", zhTitle: "代码与网络研究员", ruDesc: "Поиск в кодовой базе и сети", enDesc: "Search codebase and the web", zhDesc: "深入检索代码库与互联网资料", svg: SVG_ICONS.search },
    { id: "android-debugger", name: "android-debugger", ruTitle: "Android отладчик", enTitle: "Android Debugger", zhTitle: "Android 调试专家", ruDesc: "Краши, logcat, JNI, jadx-agy", enDesc: "Crashes, logcat, JNI, jadx-agy", zhDesc: "崩溃分析、logcat、JNI 与反编译调试", svg: SVG_ICONS.bug },
    { id: "code-reviewer", name: "code-reviewer", ruTitle: "Код-ревью", enTitle: "Code Reviewer", zhTitle: "代码审查员", ruDesc: "Поиск багов и утечек памяти", enDesc: "Bugs, races and memory leaks", zhDesc: "排查潜在 Bug、并发问题与内存泄漏", svg: SVG_ICONS.code },
    { id: "docs-architect", name: "docs-architect", ruTitle: "Архитектор доков", enTitle: "Docs Architect", zhTitle: "文档架构师", ruDesc: "README, CHANGELOG, Mermaid", enDesc: "README, CHANGELOG, Mermaid", zhDesc: "编写维护 README、更新日志与架构图", svg: SVG_ICONS.doc },
    { id: "security-auditor", name: "security-auditor", ruTitle: "Аудитор безопасности", enTitle: "Security Auditor", zhTitle: "安全审计员", ruDesc: "OWASP Top 10, уязвимости", enDesc: "OWASP Top 10 & vulnerabilities", zhDesc: "排查 OWASP Top 10 风险与安全漏洞", svg: SVG_ICONS.shield },
    { id: "test-engineer", name: "test-engineer", ruTitle: "Инженер тестов", enTitle: "Test Engineer", zhTitle: "测试工程师", ruDesc: "Модульные и интеграционные тесты", enDesc: "Unit and integration tests", zhDesc: "编写并执行单元测试与集成测试", svg: SVG_ICONS.test },
    { id: "image-generator", name: "image-generator", ruTitle: "Генератор картинок", enTitle: "Image Generator", zhTitle: "图像生成助手", ruDesc: "Создание и редактирование изображений", enDesc: "Create and edit images", zhDesc: "生成与编辑应用图片及视觉素材", svg: SVG_ICONS.image }
  ];

  function getSubagentsCatalog() {
    var list = CHAT_SUBAGENTS.map(function (it) {
      return {
        id: it.id,
        name: it.name,
        title: subTxt(it.ruTitle, it.enTitle, it.zhTitle),
        desc: subTxt(it.ruDesc, it.enDesc, it.zhDesc),
        svg: it.svg
      };
    });
    try {
      var raw = localStorage.getItem("agyCustomSubagents");
      if (raw) {
        var extra = JSON.parse(raw);
        if (Array.isArray(extra)) {
          extra.forEach(function (x) {
            if (x && x.name && !list.some(function (i) { return i.name === x.name; })) {
              list.push({ id: x.name, name: x.name, title: x.title || x.name, desc: x.desc || subTxt("Кастомный субагент", "Custom subagent", "自定义子代理"), svg: SVG_ICONS.cpu });
            }
          });
        }
      }
    } catch (e) {}
    return list;
  }

  function closeSubagentsMenu() {
    var old = document.getElementById("agy-subagents-popover");
    if (old) old.remove();
  }

  function placeSubagentsMenu(pop) {
    if (!pop) return;
    var box = document.querySelector(BOX);
    if (!box) { closeSubagentsMenu(); return; }
    var r = box.getBoundingClientRect();
    var vw = window.innerWidth || document.documentElement.clientWidth;
    var w = Math.min(r.width, vw - 8);
    var left = Math.max(4, Math.min(r.left, vw - w - 4));
    pop.style.setProperty("width", Math.round(w) + "px", "important");
    pop.style.setProperty("max-width", Math.round(w) + "px", "important");
    pop.style.setProperty("min-width", Math.round(w) + "px", "important");
    pop.style.setProperty("left", Math.round(left) + "px", "important");
    pop.style.setProperty("right", "auto", "important");
    pop.style.setProperty("top", "auto", "important");
    pop.style.setProperty("bottom", Math.round(window.innerHeight - r.top + 6) + "px", "important");
    pop.style.setProperty("max-height", Math.max(160, Math.round(r.top - 64)) + "px", "important");
  }

  function toggleSubagentsMenu(anchorBtn) {
    var existing = document.getElementById("agy-subagents-popover");
    if (existing) { existing.remove(); return; }

    var pop = document.createElement("div");
    pop.id = "agy-subagents-popover";
    pop.setAttribute("data-agy-no-translate", "");
    pop.style.cssText = "position:fixed;z-index:9000;" +
      "background:var(--agy-glass-surface);border:1px solid var(--agy-glass-border);" +
      "border-radius:16px;box-shadow:var(--agy-glass-shadow);" +
      "padding:10px;display:flex;flex-direction:column;gap:4px;overflow-y:auto;box-sizing:border-box";

    var hdr = document.createElement("div");
    hdr.style.cssText = "display:flex;align-items:center;justify-content:space-between;padding:4px 6px 8px;" +
      "border-bottom:1px solid rgba(127,127,127,.18);margin-bottom:4px;font-size:13px;font-weight:600;color:var(--foreground,#eee)";
    hdr.innerHTML = "<span style='display:inline-flex;align-items:center;gap:6px'>" + SVG_ICONS.bot + "<span>" + subTxt("Субагенты", "Subagents", "子代理") + "</span></span>" +
      "<span style='font-size:11px;font-weight:400;color:#888'>" + subTxt("нажмите для вызова", "tap to insert", "点击插入") + "</span>";
    pop.appendChild(hdr);

    var list = getSubagentsCatalog();
    list.forEach(function (ag) {
      var item = document.createElement("button");
      item.type = "button";
      item.style.cssText = "display:flex;align-items:center;gap:10px;width:100%;padding:8px 10px;" +
        "border:0;border-radius:10px;background:transparent;cursor:pointer;text-align:left;font:inherit;" +
        "color:var(--foreground,#eee);transition:background .12s";
      item.onmouseenter = function () { item.style.background = "var(--agy-glass-item-hover, rgba(255,255,255,.08))"; };
      item.onmouseleave = function () { item.style.background = "transparent"; };

      var ic = document.createElement("span");
      ic.style.cssText = "display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;color:var(--primary,#0b84ff);flex-shrink:0";
      ic.innerHTML = ag.svg || SVG_ICONS.bot;
      item.appendChild(ic);

      var txtWrap = document.createElement("div");
      txtWrap.style.cssText = "display:flex;flex-direction:column;gap:1px;min-width:0;flex:1";

      var tTitle = document.createElement("div");
      tTitle.style.cssText = "font-size:13px;font-weight:600;line-height:1.2;color:var(--foreground,#eee);display:flex;align-items:center;gap:6px";
      tTitle.textContent = ag.title;
      var tBadge = document.createElement("span");
      tBadge.style.cssText = "font-size:10.5px;font-weight:400;color:var(--primary,#0b84ff);font-family:ui-monospace,monospace";
      tBadge.textContent = "@" + ag.name;
      tTitle.appendChild(tBadge);
      txtWrap.appendChild(tTitle);

      var tDesc = document.createElement("div");
      tDesc.style.cssText = "font-size:11px;color:#999;white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
      tDesc.textContent = ag.desc;
      txtWrap.appendChild(tDesc);

      item.appendChild(txtWrap);

      var lastSubTapAt = 0;
      item.onclick = function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        var now = Date.now();
        if (now - lastSubTapAt < 300) return;
        lastSubTapAt = now;
        guard = { t: 0, block: false };
        lastUserEditorTap = now;
        closeSubagentsMenu();
        var prompt = "@" + ag.name + " ";
        window.__agyInsertIntoChat(prompt, false);
      };
      pop.appendChild(item);
    });

    document.body.appendChild(pop);
    placeSubagentsMenu(pop);
  }

  window.addEventListener("resize", function () {
    var p = document.getElementById("agy-subagents-popover");
    if (p) placeSubagentsMenu(p);
  });

  document.addEventListener("pointerdown", function (e) {
    var p = document.getElementById("agy-subagents-popover");
    if (!p) return;
    if (!p.contains(e.target) && !e.target.closest("#agy-subagent-btn")) {
      closeSubagentsMenu();
    }
  }, true);

  function attachSubagentButton() {
    var box = document.querySelector(BOX);
    if (!box) return;

    var plus = box.querySelector("[aria-label='Add context'],[aria-label='Добавить контекст'],[aria-label='添加上下文'],[data-testid='attach-button']");
    var footer = plus ? plus.closest("[class*='input-footer']") : box.querySelector("[class*='input-footer']");
    if (!footer) return;
    var group = footer.lastElementChild;
    if (!group) return;

    if (!document.getElementById("agy-subagent-btn")) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.id = "agy-subagent-btn";
      btn.title = subTxt("Субагенты (вызов в чате)", "Subagents (call in chat)", "子代理（在聊天中调用）");
      btn.setAttribute("aria-label", subTxt("Субагенты", "Subagents", "子代理"));
      btn.className = "agy-subagent-btn p-1.5 rounded-full text-secondary-foreground hover:bg-secondary cursor-pointer";
      btn.style.cssText = "display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;" +
        "padding:0;border:0;border-radius:9999px;background:transparent;cursor:pointer;line-height:1;" +
        "color:var(--secondary-foreground, currentColor);flex-shrink:0;transition:background-color .15s, color .15s";
      btn.innerHTML = SVG_ICONS.bot;
      btn.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        guard = { t: Date.now(), block: true };
        var ae = document.activeElement;
        if (ae && isEditor(ae)) { try { ae.blur(); } catch (_) {} }
      });
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        toggleSubagentsMenu(btn);
      });

      var shield = group.querySelector(".agy-shield-btn,[data-testid='permissions-selector-trigger']");
      if (shield) group.insertBefore(btn, shield);
      else group.insertBefore(btn, group.firstChild);
    }

    /* Clean up legacy outer photo picker button if present (photo picker now lives inside + menu) */
    var oldPhotoBtn = document.getElementById("agy-photo-picker-btn");
    if (oldPhotoBtn && oldPhotoBtn.parentNode) oldPhotoBtn.parentNode.removeChild(oldPhotoBtn);
  }

  function syncThirdPartyModeClass() {
    var active = false;
    try {
      if (typeof window.__agyProviderSpecs === "function") {
        var specs = window.__agyProviderSpecs();
        if (specs && specs.length > 0) active = true;
      }
      if (!active) {
        var raw = (window.AgyProviders && typeof window.AgyProviders.load === "function")
          ? window.AgyProviders.load()
          : (localStorage.getItem("agyProviders") || "");
        if (raw) {
          var cfg = JSON.parse(raw);
          if (cfg && cfg.useProviders) active = true;
        }
      }
    } catch (_) {}
    try {
      document.documentElement.classList.toggle("agy-third-party-active", active);
    } catch (_) {}
  }

  window.addEventListener("agy-providers-updated", syncThirdPartyModeClass);
  syncThirdPartyModeClass();

  setInterval(function () {
    if (document.hidden || window.__agyScrollingActive || window.__agyTypingActive) return;
    if (!document.getElementById("agy-subagent-btn")) attachSubagentButton();
  }, 5000);

  /* ---- Background Keep-Alive for Uninterrupted Chat & Agent Execution ------
   * When the user minimizes the app while an agent run is actively streaming,
   * Chromium WebView on Android throttles timers and suspends SSE connections
   * unless an active media session is present.
   * We arm a silent HTML5 audio loop ONLY after the app has remained hidden
   * AND actively running for 1.8s (zero AudioTrack churn on brief focus
   * flickers, IME switches, or idle sessions). */
  var bgAudio = null;
  var isKeepAliveActive = false;
  var keepAliveArmTimer = 0;
  var KEEP_ALIVE_ARM_DELAY_MS = 1800;
  var lastUserActivity = 0;

  function markUserActivity() {
    lastUserActivity = Date.now();
  }

  /* Detection against the real shipped bundle (generated/main.js):
       data-tooltip-id="input-send-button-cancel-tooltip"  – cancel/stop button
       data-testid="send-button-pending"                   – request in flight
     Stop/Cancel aria-label fallbacks are strictly scoped inside the composer
     so modal/dialog Cancel buttons never trigger false-positive AudioTracks. */
  function isChatRunning() {
    try {
      if (document.querySelector(
        "[data-tooltip-id='input-send-button-cancel-tooltip']," +
        "[data-tooltip-id='input-send-button-cancel']," +
        "[data-testid='send-button-pending']," +
        "[data-testid='agent-input-box'] [aria-label='Stop']," +
        "[data-testid='agent-input-box'] [aria-label='Cancel']," +
        "[data-testid='agent-input-box'] [aria-label='停止']," +
        "[data-testid='agent-input-box'] [aria-label='取消']," +
        "[data-state='streaming'],[data-streaming='true']," +
        ".agy-streaming-indicator")) {
        return true;
      }
    } catch (e) {}
    return false;
  }
  window.__agyIsChatRunning = isChatRunning;

  /* Pause CSS animations/transitions whenever the host Activity stops/hides,
     and pause decorative infinite animations while actively typing in IME. */
  (function installBgAnimationPauseCss() {
    try {
      if (document.getElementById("agy-bg-pause-css")) return;
      var s = document.createElement("style");
      s.id = "agy-bg-pause-css";
      s.textContent =
        "html.agy-bg-paused *,html.agy-bg-paused *::before,html.agy-bg-paused *::after{animation-play-state:paused!important;transition:none!important;}" +
        "html.agy-typing-active #agy-pulse-backdrop.open .dashboard-cat-frame,html.agy-typing-active #agy-pulse-backdrop.open .dashboard-clawd-streaks line,html.agy-typing-active #agy-pulse-backdrop.open .dashboard-cat-sparkle,html.agy-typing-active .agy-usage-spin,html.agy-typing-active .animate-shimmer-text,html.agy-typing-active .animate-pulse,html.agy-typing-active .animate-pulse-strong,html.agy-typing-active .animate-spin{animation-play-state:paused!important;}";
      (document.head || document.documentElement).appendChild(s);
    } catch (e) {}
  })();

  function setBgAnimationsPaused(paused) {
    try {
      if (document.documentElement && document.documentElement.classList) {
        document.documentElement.classList.toggle("agy-bg-paused", !!paused);
      }
    } catch (e) {}
  }

  var lastReportedBusy = null;
  var busyWatchTimer = 0;

  function reportAgentBusy(busy) {
    var b = !!busy;
    if (lastReportedBusy === b) return;
    lastReportedBusy = b;
    try {
      if (document.documentElement && document.documentElement.classList) {
        document.documentElement.classList.toggle("agy-chat-running", b);
      }
    } catch (e) {}
    try {
      if (window.AgyShade && typeof window.AgyShade.setAgentBusy === "function") {
        window.AgyShade.setAgentBusy(b);
      }
    } catch (e) {}
    if (b) {
      try { window.dispatchEvent(new Event("agy:agent-busy")); } catch (e) {}
    } else {
      try { window.dispatchEvent(new Event("agy:agent-idle")); } catch (e) {}
    }
  }

  function startKeepAliveNow() {
    // STRICT: never keep a silent AudioTrack open in foreground or when idle
    if (!document.hidden || !isChatRunning()) {
      stopKeepAlive();
      return;
    }
    if (isKeepAliveActive) return;
    try {
      if (!bgAudio) {
        bgAudio = new Audio("data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA");
        bgAudio.loop = true;
        bgAudio.volume = 0.001;
      }
      isKeepAliveActive = true;
      var p = bgAudio.play();
      if (p && p.catch) p.catch(function () { isKeepAliveActive = false; });
    } catch (e) {
      isKeepAliveActive = false;
    }
  }

  function startKeepAlive() {
    if (!document.hidden || !isChatRunning()) {
      stopKeepAlive();
      return;
    }
    if (isKeepAliveActive || keepAliveArmTimer) return;
    keepAliveArmTimer = setTimeout(function () {
      keepAliveArmTimer = 0;
      startKeepAliveNow();
    }, KEEP_ALIVE_ARM_DELAY_MS);
  }

  function stopKeepAlive() {
    if (keepAliveArmTimer) {
      clearTimeout(keepAliveArmTimer);
      keepAliveArmTimer = 0;
    }
    if (!isKeepAliveActive && !bgAudio) return;
    try {
      if (bgAudio) {
        bgAudio.pause();
        bgAudio.removeAttribute("src");
        bgAudio.load();
      }
    } catch (e) {}
    bgAudio = null;
    isKeepAliveActive = false;
  }

  function syncPowerAndKeepAlive() {
    var running = isChatRunning();
    reportAgentBusy(running);
    setBgAnimationsPaused(document.hidden);

    if (document.hidden && running) {
      startKeepAlive();
    } else {
      stopKeepAlive();
    }

    // Only keep a slow 3s watch timer while streaming is active so we detect completion
    // and immediately tear down AudioTrack + release native WakeLock. Zero polling when idle!
    if (running) {
      if (!busyWatchTimer) {
        busyWatchTimer = setInterval(syncPowerAndKeepAlive, 3000);
      }
    } else if (busyWatchTimer) {
      clearInterval(busyWatchTimer);
      busyWatchTimer = 0;
    }
  }

  var activityCheckDebounce = 0;
  function nudgeBusyCheck(delay) {
    markUserActivity();
    if (activityCheckDebounce) return;
    activityCheckDebounce = setTimeout(function () {
      activityCheckDebounce = 0;
      syncPowerAndKeepAlive();
    }, delay || 250);
  }

  document.addEventListener("visibilitychange", syncPowerAndKeepAlive);
  window.addEventListener("agy:host-pause", function () {
    setBgAnimationsPaused(true);
    syncPowerAndKeepAlive();
  });
  window.addEventListener("agy:host-stop", function () {
    setBgAnimationsPaused(true);
    syncPowerAndKeepAlive();
  });
  document.addEventListener("pointerdown", function (e) {
    var t = e && e.target;
    if (lastReportedBusy || (t && t.closest && t.closest("button,[role='button'],[data-testid='send-button']"))) {
      nudgeBusyCheck(350);
    } else {
      markUserActivity();
    }
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e && e.key === "Enter") nudgeBusyCheck(350);
    else markUserActivity();
  }, true);
  document.addEventListener("input", markUserActivity, true);

  markUserActivity();
  syncPowerAndKeepAlive();

  /* ---- Return from background / screen lock -------------------------------
   * Immediately release any background silent AudioTrack, resume CSS animations,
   * sync WakeLock busy state, and nudge reconnectable streams via `online`. */
  function recoverAfterBackground() {
    markUserActivity();
    setBgAnimationsPaused(false);
    stopKeepAlive();
    syncPowerAndKeepAlive();
    try { window.dispatchEvent(new Event("online")); } catch (e) {}
  }
  window.addEventListener("agy:host-resume", recoverAfterBackground);
  document.addEventListener("resume", recoverAfterBackground);
  window.addEventListener("focus", recoverAfterBackground);
  window.addEventListener("pageshow", recoverAfterBackground);

  /* ---- Battery optimisation (Doze) bootstrap ------------------------------
   * With an active screen-off Doze the OS blocks the app's network, the
   * core↔gateway stream stalls and the running session is dropped. The native
   * `power` op whitelists the app through Shizuku when it is available, and
   * always reports the state to the log so the cause is diagnosable. Runs at
   * most once every 6 hours, silently. */
  (function ensurePowerExemption() {
    var KEY = "agyPowerExemptCheck", SIX_H = 6 * 60 * 60 * 1000;
    try {
      if (Date.now() - parseInt(localStorage.getItem(KEY) || "0", 10) < SIX_H) return;
    } catch (e) { return; }
    var bridge = window.AgyTools;
    if (!bridge || typeof bridge.start !== "function" || typeof bridge.read !== "function") return;
    var job = "";
    try { job = bridge.start("power", ""); } catch (e) { return; }
    if (!job || /^ERR/.test(job)) return;
    try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {}
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      var res = {};
      try { res = JSON.parse(bridge.read(job) || "{}"); } catch (e) {}
      var done = res && res.rc !== undefined && res.rc !== "";
      if (!done && tries < 20) return;
      clearInterval(timer);
      var log = (res && res.log) || "";
      var m = /whitelisted=([A-Za-z-]+)/.exec(log);
      var st = m ? m[1] : "";
      if (st === "no") {
        console.warn("[AGY power] Battery optimisation is ON for the app: " +
          "background sessions may drop when the screen turns off.");
      } else if (st && st !== "yes") {
        console.warn("[AGY power] Battery optimisation state unavailable (" + st + ").");
      }
    }, 700);
  })();

  try { sessionStorage.removeItem("agy_composer_draft"); } catch (e) {}
})();
