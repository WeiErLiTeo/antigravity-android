/*
 * agy_enhancements.js — Retained standalone UX enhancements extracted from legacy agy_zh.js:
 *   1. Touch-only scroll frame-rate guard (window.__agyScrollingActive + agy:scroll-end)
 *   2. Double-tap / double-click quick copy on inline <code> + toast
 *   3. Native dialog localization via window.__agTranslateString
 *   4. Upstream hooks (__agyBack, __agyOnShadeReply, AgySTT zh-CN auto, compact sheet guard)
 *   5. Main UI expanded thinking block online auto-translation via /__agy_translate + toggle
 */
(function () {
  "use strict";
  if (window.__agyEnhancementsInstalled) return;
  window.__agyEnhancementsInstalled = true;

  function isChineseMode() {
    try {
      if (window.__agUiI18n && typeof window.__agUiI18n.getResolvedLang === "function") {
        return window.__agUiI18n.getResolvedLang() === "zh-cn";
      }
      if (window.__agyI18n && typeof window.__agyI18n.getLanguage === "function") {
        return window.__agyI18n.getLanguage() === "zh";
      }
      var attr = document.documentElement.getAttribute("data-agy-language");
      if (attr) return attr === "zh";
    } catch (e) {}
    return true;
  }

  /* --------------------------------------------------------------------------
   * 1. Touch-only Scroll Frame-Rate Protection (120Hz Smoothness + Battery)
   * -------------------------------------------------------------------------- */
  var scrollIdleTimer = 0;
  var lastTouchMoveAt = 0;
  window.__agyScrollingActive = false;
  function markScrolling() {
    window.__agyScrollingActive = true;
    if (scrollIdleTimer) clearTimeout(scrollIdleTimer);
    scrollIdleTimer = setTimeout(function () {
      window.__agyScrollingActive = false;
      try { window.dispatchEvent(new Event("agy:scroll-end")); } catch (e) {}
    }, 140);
  }
  window.addEventListener("touchmove", function () {
    lastTouchMoveAt = Date.now();
    markScrolling();
  }, { passive: true, capture: true });
  window.addEventListener("scroll", function () {
    if (Date.now() - lastTouchMoveAt < 350) {
      markScrolling();
    }
  }, { passive: true, capture: true });

  /* --------------------------------------------------------------------------
   * 2. Double-Tap / Double-Click Quick Copy on Inline <code>
   * -------------------------------------------------------------------------- */
  var toastEl = null;
  var toastTimer = 0;
  function showCopyToast(text) {
    try {
      if (!toastEl) {
        toastEl = document.createElement("div");
        toastEl.id = "agy-copy-toast";
        toastEl.setAttribute("data-agy-toast", "1");
        toastEl.setAttribute("data-agy-no-translate", "1");
        toastEl.setAttribute("data-no-i18n", "1");
        toastEl.style.cssText =
          "position:fixed;left:50%;bottom:calc(82px + env(safe-area-inset-bottom, 0px));" +
          "transform:translateX(-50%) translateY(6px) scale(0.96);" +
          "background:var(--popover, #18181c);" +
          "color:var(--popover-foreground, #f4f4f5);" +
          "border:1px solid var(--border, rgba(127,127,127,0.22));" +
          "backdrop-filter:none;-webkit-backdrop-filter:none;" +
          "box-shadow:0 10px 28px rgba(0,0,0,0.24);" +
          "padding:7px 12px;border-radius:12px;font-size:12.5px;line-height:1.3;" +
          "z-index:2147483647;pointer-events:none;opacity:0;" +
          "transition:opacity 0.16s ease, transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);" +
          "max-width:86vw;display:inline-flex;align-items:center;gap:7px;";
        (document.body || document.documentElement).appendChild(toastEl);
      }
      var preview = text.replace(/\s+/g, " ").trim();
      if (preview.length > 26) preview = preview.slice(0, 26) + "…";
      var label = isChineseMode() ? "已复制" : "Copied";
      var safePreview = String(preview || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      toastEl.innerHTML =
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--primary, #0b84ff);flex-shrink:0"><path d="M20 6L9 17l-5-5"/></svg>' +
        '<span style="font-weight:600;flex-shrink:0">' + label + "</span>" +
        '<code style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;color:var(--muted-foreground, #9ca3af);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:52vw;background:transparent;padding:0;margin:0">' + safePreview + "</code>";
      requestAnimationFrame(function () {
        if (!toastEl) return;
        toastEl.style.opacity = "1";
        toastEl.style.transform = "translateX(-50%) translateY(0) scale(1)";
      });
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        if (!toastEl) return;
        toastEl.style.opacity = "0";
        toastEl.style.transform = "translateX(-50%) translateY(6px) scale(0.96)";
      }, 1400);
    } catch (e) {}
  }

  function fallbackCopy(str) {
    try {
      var ta = document.createElement("textarea");
      ta.value = str;
      ta.style.cssText = "position:fixed;top:-9999px;left:-9999px;opacity:0;";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  function copyTextToClipboard(str) {
    if (!str) return false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard.writeText(str).catch(function () {
          fallbackCopy(str);
        });
        return true;
      }
    } catch (e) {}
    return fallbackCopy(str);
  }

  function findInlineCodeTarget(target) {
    if (!target || !target.closest) return null;
    var code = target.closest("code");
    if (!code) return null;
    if (code.closest("pre, .monaco-editor, .xterm, textarea, input, [contenteditable='true']")) return null;
    return code;
  }

  function triggerInlineCodeCopy(codeEl) {
    if (!codeEl) return;
    var txt = (codeEl.textContent || "").trim();
    if (!txt) return;
    copyTextToClipboard(txt);
    try {
      var sel = window.getSelection && window.getSelection();
      if (sel && sel.removeAllRanges) sel.removeAllRanges();
    } catch (e) {}
    var prevShadow = codeEl.style.boxShadow;
    var prevBg = codeEl.style.backgroundColor;
    var prevRadius = codeEl.style.borderRadius;
    var prevTransition = codeEl.style.transition;
    codeEl.style.transition = "background-color 0.16s ease, box-shadow 0.16s ease";
    if (!prevRadius) codeEl.style.borderRadius = "5px";
    codeEl.style.boxShadow = "0 0 0 1px color-mix(in srgb, var(--primary, #0b84ff) 55%, transparent)";
    codeEl.style.backgroundColor = "color-mix(in srgb, var(--primary, #0b84ff) 16%, transparent)";
    setTimeout(function () {
      codeEl.style.boxShadow = prevShadow;
      codeEl.style.backgroundColor = prevBg;
      setTimeout(function () {
        codeEl.style.borderRadius = prevRadius;
        codeEl.style.transition = prevTransition;
      }, 170);
    }, 300);
    showCopyToast(txt);
  }

  var lastTouchCopyAt = 0;

  document.addEventListener("dblclick", function (ev) {
    if (Date.now() - lastTouchCopyAt < 650) return;
    var codeEl = findInlineCodeTarget(ev.target);
    if (!codeEl) return;
    ev.preventDefault();
    ev.stopPropagation();
    triggerInlineCodeCopy(codeEl);
  }, true);

  var lastTapCode = null;
  var lastTapTime = 0;
  var activeCodeEl = null;
  var touchStartX = 0;
  var touchStartY = 0;
  var touchMoved = false;

  document.addEventListener("touchstart", function (ev) {
    if (!ev.touches || ev.touches.length !== 1) {
      activeCodeEl = null;
      touchMoved = true;
      return;
    }
    activeCodeEl = findInlineCodeTarget(ev.target);
    if (!activeCodeEl) {
      touchMoved = true;
      return;
    }
    touchMoved = false;
    touchStartX = ev.touches[0].clientX;
    touchStartY = ev.touches[0].clientY;
  }, { passive: true, capture: true });

  document.addEventListener("touchmove", function (ev) {
    if (!activeCodeEl || touchMoved || !ev.touches || ev.touches.length !== 1) return;
    var dx = Math.abs(ev.touches[0].clientX - touchStartX);
    var dy = Math.abs(ev.touches[0].clientY - touchStartY);
    if (dx > 18 || dy > 18) touchMoved = true;
  }, { passive: true, capture: true });

  document.addEventListener("touchend", function () {
    var codeEl = activeCodeEl;
    activeCodeEl = null;
    if (touchMoved || !codeEl) return;
    var now = Date.now();
    if (lastTapCode === codeEl && (now - lastTapTime) < 330) {
      lastTapCode = null;
      lastTapTime = 0;
      lastTouchCopyAt = now;
      triggerInlineCodeCopy(codeEl);
    } else {
      lastTapCode = codeEl;
      lastTapTime = now;
    }
  }, { passive: true, capture: true });

  /* --------------------------------------------------------------------------
   * 3. Translate native alert / confirm via official ui_i18n when in Chinese
   * -------------------------------------------------------------------------- */
  function translateDialogMessage(msg) {
    if (typeof msg !== "string" || !msg || !isChineseMode()) return msg;
    var s = msg.trim();
    try {
      if (typeof window.__agTranslateString === "function") {
        var tr = window.__agTranslateString(s);
        if (tr && tr !== s) return tr;
      }
    } catch (e) {}
    var m = s.match(/^Delete\s+(.+)\?$/i);
    if (m) return "确定要删除 " + m[1] + " 吗？";
    return msg;
  }

  var origAlert = window.alert;
  var origConfirm = window.confirm;
  if (typeof origAlert === "function") {
    window.alert = function (msg) {
      return origAlert.call(window, translateDialogMessage(msg));
    };
  }
  if (typeof origConfirm === "function") {
    window.confirm = function (msg) {
      return origConfirm.call(window, translateDialogMessage(msg));
    };
  }

  /* --------------------------------------------------------------------------
   * 4. Upstream Compatibility Wrappers (Back button, Shade Approve, STT)
   * -------------------------------------------------------------------------- */
  function installUpstreamHooks() {
    if (typeof window.__agyBack === "function" && !window.__agyBack.__zhWrapped && !window.__agyBack.__pulseUnifiedBack) {
      var origBack = window.__agyBack;
      var wrappedBack = function () {
        if (window.__agyBack.__pulseUnifiedBack) {
          return origBack.apply(this, arguments);
        }
        try {
          if (isChineseMode()) {
            var sheets = document.querySelectorAll("[data-testid='bottom-sheet']");
            var sheet = null;
            for (var si = sheets.length - 1; si >= 0; si--) {
              var cand = sheets[si];
              if (!cand.hidden && !cand.hasAttribute("data-closed") && !cand.hasAttribute("data-ending-style") &&
                  !(cand.closest && cand.closest("[hidden],[inert],[aria-hidden='true']"))) {
                sheet = cand;
                break;
              }
            }
            if (sheet) {
              var tx = (sheet.textContent || "").slice(0, 800);
              if (tx.indexOf("常规") >= 0 && tx.indexOf("外观") >= 0) {
                return origBack.apply(this, arguments);
              }
              var bs = sheet.querySelectorAll("button");
              for (var i = 0; i < bs.length; i++) {
                var t = (bs[i].textContent || "").trim();
                var al = (bs[i].getAttribute("aria-label") || "").trim();
                if (/(^|\s|chevron_left|arrow_back)返回$/.test(t) || /^返回$/.test(al)) {
                  bs[i].click();
                  return true;
                }
              }
            }
          }
        } catch (e) {}
        return origBack.apply(this, arguments);
      };
      wrappedBack.__zhWrapped = true;
      window.__agyBack = wrappedBack;
    }

    if (typeof window.__agyOnShadeReply === "function" && !window.__agyOnShadeReply.__zhWrapped) {
      var origShade = window.__agyOnShadeReply;
      var wrappedShade = function (payload) {
        try {
          if (payload && (payload.type === "approve" || payload.text === "__AGY_APPROVE__")) {
            var btns = Array.from(document.querySelectorAll("button"));
            var zhApprove = btns.find(function (b) {
              if (!b.offsetParent) return false;
              var t = (b.textContent || "").trim();
              return /^(允许|仅允许本次执行|始终允许|运行|运行命令|执行|继续|接受|批准|提交)$/.test(t);
            });
            if (zhApprove) {
              zhApprove.click();
              return;
            }
          }
        } catch (e) {}
        return origShade.apply(this, arguments);
      };
      wrappedShade.__zhWrapped = true;
      window.__agyOnShadeReply = wrappedShade;
    }

    if (window.AgySTT && typeof window.AgySTT.start === "function" && !window.AgySTT.start.__zhWrapped) {
      var origSttStart = window.AgySTT.start;
      var wrappedSttStart = function (engine, lang) {
        try {
          var dcRaw = localStorage.getItem("agy_dictation") || localStorage.getItem("agyDictation");
          var dcCfg = dcRaw ? JSON.parse(dcRaw) : null;
          var prefLang = (dcCfg && dcCfg.lang) || "auto";
          if (prefLang === "auto" && isChineseMode()) {
            lang = "zh-CN";
          }
        } catch (e) {}
        return origSttStart.call(this, engine, lang);
      };
      wrappedSttStart.__zhWrapped = true;
      window.AgySTT.start = wrappedSttStart;
    }
  }

  /* --------------------------------------------------------------------------
   * 5. Main UI Expanded Thinking Block Online Auto-Translation (/__agy_translate)
   * -------------------------------------------------------------------------- */
  var THINKING_PHRASES = {
    "Initial hypothesis:": "初步假设：",
    "Hypothesis:": "分析假设：",
    "Thinking Process:": "思考推理过程：",
    "Thought Process:": "思考推理过程：",
    "User intent:": "用户意图：",
    "The user is asking for": "用户希望实现：",
    "The user wants to": "用户想要：",
    "Let's check": "我们先检查",
    "Let's analyze": "分析如下：",
    "First step:": "第一步：",
    "Next step:": "下一步：",
    "Key constraints:": "核心约束：",
    "Plan:": "执行方案："
  };

  function translateThinkingText(txt) {
    if (!txt) return txt;
    var res = txt;
    for (var k in THINKING_PHRASES) {
      if (res.indexOf(k) >= 0) {
        res = res.split(k).join(THINKING_PHRASES[k]);
      }
    }
    return res;
  }

  var THINK_BLOCK_SEL = "p, li, h1, h2, h3, h4, blockquote";
  var THINK_TRIGGER_SEL = "[data-testid='thinking-collapsible-trigger']";
  var THINK_LABEL_RE = /^(?:Thought\s+(?:for\s+\d+|Process)|Thinking(?:\s+for\s+\d+|\.{3}|…)?|已思考\s*\d+|思考了\s*\d+|思考过程|思考中)/i;
  var GT_CACHE_MAX = 300;
  var gtCache = Object.create(null);
  var gtCacheKeys = [];
  var gtBackoffUntil = 0;
  var thBlockState = typeof WeakMap === "function" ? new WeakMap() : null;

  function isThinkingTrigger(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.getAttribute("data-testid") === "thinking-collapsible-trigger") return true;
    if (el.tagName !== "BUTTON" || !el.hasAttribute("aria-expanded")) return false;
    var aria = (el.getAttribute("aria-label") || "").trim();
    if (aria && THINK_LABEL_RE.test(aria)) return true;
    var txt = (el.textContent || "").trim();
    if (txt && txt.length <= 48 && THINK_LABEL_RE.test(txt)) return true;
    return false;
  }

  function getThinkingBox(trig) {
    if (!trig) return null;
    var p = trig.parentElement;
    if (!p) return null;
    if (p.parentElement && p.classList && p.classList.contains("flex") &&
        !p.querySelector(".cursor-edit, [data-testid='thinking-content'], .border-l.border-border, .bleed-contain")) {
      return p.parentElement;
    }
    return p;
  }

  function getThinkingContentRoot(trig, box) {
    if (!box) return null;
    var r = box.querySelector(".cursor-edit, [data-testid='thinking-content']");
    if (r && (!trig || !r.contains(trig))) return r;
    r = box.querySelector(".border-l.border-border");
    if (r && (!trig || !r.contains(trig))) return r;
    var panel = box.querySelector(".bleed-contain, .overflow-y-auto");
    if (panel && (!trig || !panel.contains(trig))) return panel;
    return null;
  }

  function findExpandedThinkingTriggers() {
    var btns = document.querySelectorAll("button[aria-expanded='true'], " + THINK_TRIGGER_SEL + "[aria-expanded='true']");
    var out = [];
    for (var i = 0; i < btns.length; i++) {
      if (isThinkingTrigger(btns[i])) out.push(btns[i]);
    }
    return out;
  }

  function gtCacheGet(key) {
    return Object.prototype.hasOwnProperty.call(gtCache, key) ? gtCache[key] : null;
  }
  function gtCacheSet(key, val) {
    if (!Object.prototype.hasOwnProperty.call(gtCache, key)) {
      gtCacheKeys.push(key);
      if (gtCacheKeys.length > GT_CACHE_MAX) {
        var oldest = gtCacheKeys.shift();
        if (oldest !== undefined) delete gtCache[oldest];
      }
    }
    gtCache[key] = val;
  }

  function cloneAtomOrInline(node, atoms, plainParts) {
    if (!node) return "";
    if (node.nodeType === 3) {
      var txt = node.nodeValue || "";
      plainParts.push(txt);
      return txt;
    }
    if (node.nodeType !== 1) return "";
    var tag = node.tagName;
    if (tag === "CODE" || tag === "PRE" || tag === "KBD" || tag === "SVG" ||
        (tag === "A" && node.querySelector && node.querySelector("code, svg")) ||
        (node.classList && node.classList.contains("katex"))) {
      var idx = atoms.length;
      atoms.push(node.cloneNode(true));
      return " [[A" + idx + "]] ";
    }
    if (tag === "BR") return "\n";
    var out = "";
    var kids = node.childNodes;
    for (var i = 0; i < kids.length; i++) {
      out += cloneAtomOrInline(kids[i], atoms, plainParts);
    }
    return out;
  }

  function extractBlockWithAtoms(el) {
    var atoms = [];
    var plainParts = [];
    var raw = cloneAtomOrInline(el, atoms, plainParts);
    var text = raw.replace(/[ \t\r\n]+/g, " ").trim();
    var plain = plainParts.join(" ").replace(/[ \t\r\n]+/g, " ").trim();
    return { text: text, plain: plain, atoms: atoms };
  }

  function snapshotChildNodes(el) {
    var list = [];
    if (!el || !el.childNodes) return list;
    for (var i = 0; i < el.childNodes.length; i++) {
      list.push(el.childNodes[i].cloneNode(true));
    }
    return list;
  }

  function needsEnglishTranslate(plain) {
    if (!plain) return false;
    var enWords = plain.match(/[A-Za-z]{2,}/g);
    if (!enWords || enWords.length < 2) return false;
    var enLen = 0;
    for (var i = 0; i < enWords.length; i++) enLen += enWords[i].length;
    var zhChars = plain.match(/[\u4e00-\u9fff]/g);
    var zhLen = zhChars ? zhChars.length : 0;
    return enLen >= 6 && (zhLen === 0 || enLen >= zhLen * 1.1);
  }

  function applyTranslatedNodes(el, translated, atoms) {
    while (el.firstChild) el.removeChild(el.firstChild);
    var re = /\[\[\s*A\s*(\d+)\s*\]\]/gi;
    var lastIdx = 0;
    var m;
    while ((m = re.exec(translated)) !== null) {
      if (m.index > lastIdx) {
        var seg = translated.slice(lastIdx, m.index);
        if (seg) el.appendChild(document.createTextNode(seg));
      }
      var atomIdx = parseInt(m[1], 10);
      if (!isNaN(atomIdx) && atoms[atomIdx]) {
        el.appendChild(atoms[atomIdx].cloneNode(true));
      }
      lastIdx = re.lastIndex;
    }
    if (lastIdx < translated.length) {
      el.appendChild(document.createTextNode(translated.slice(lastIdx)));
    }
  }

  function renderBlockWithAtoms(el, translated, atoms, origNodes) {
    if (!el || !el.isConnected) return;
    if (thBlockState && !thBlockState.has(el)) {
      thBlockState.set(el, {
        origNodes: origNodes || snapshotChildNodes(el),
        translated: translated,
        atoms: atoms
      });
    } else if (thBlockState && thBlockState.has(el)) {
      var prev = thBlockState.get(el);
      prev.translated = translated;
      prev.atoms = atoms;
    }
    applyTranslatedNodes(el, translated, atoms);
    el.setAttribute("data-agy-gt-done", "1");
    el.setAttribute("data-agy-gt-translated", "1");
    el.setAttribute("data-agy-th-translated", "1");
  }

  function ensureThinkingToggle(trig, container) {
    if (!container || !container.isConnected) return;
    var root = getThinkingContentRoot(trig, container);
    if (!root) return;
    if (root.querySelector("[data-agy-th-toggle='1']")) return;
    var bar = document.createElement("div");
    bar.setAttribute("data-agy-no-translate", "1");
    bar.setAttribute("data-no-i18n", "1");
    bar.setAttribute("data-agy-th-toggle-wrap", "1");
    bar.style.cssText = "display:flex;justify-content:flex-end;margin:0 0 4px 0;";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.setAttribute("data-agy-th-toggle", "1");
    btn.setAttribute("data-agy-no-translate", "1");
    btn.setAttribute("data-no-i18n", "1");
    btn.textContent = "查看原文";
    btn.style.cssText =
      "font-size:11px;line-height:1.2;padding:2px 8px;border-radius:999px;" +
      "border:1px solid var(--border, rgba(127,127,127,0.28));" +
      "background:transparent;color:var(--muted-foreground, #8e8e93);cursor:pointer;";
    btn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      ev.preventDefault();
      var mode = container.getAttribute("data-agy-th-mode") === "orig" ? "zh" : "orig";
      container.setAttribute("data-agy-th-mode", mode);
      btn.textContent = mode === "orig" ? "恢复中文" : "查看原文";
      var els = root.querySelectorAll("[data-agy-gt-translated='1']");
      for (var i = 0; i < els.length; i++) {
        var st = thBlockState && thBlockState.get(els[i]);
        if (!st) continue;
        if (mode === "orig") {
          while (els[i].firstChild) els[i].removeChild(els[i].firstChild);
          for (var k = 0; k < st.origNodes.length; k++) {
            els[i].appendChild(st.origNodes[k].cloneNode(true));
          }
        } else {
          applyTranslatedNodes(els[i], st.translated, st.atoms);
        }
      }
    });
    bar.appendChild(btn);
    root.insertBefore(bar, root.firstChild);
  }

  function parseGoogleTranslateResponse(data) {
    if (data && typeof data === "object" && !Array.isArray(data)) {
      if (data.ok && typeof data.text === "string" && data.text) return data.text;
      return null;
    }
    if (Array.isArray(data)) {
      if (typeof data[0] === "string") return data[0];
      if (Array.isArray(data[0])) {
        if (typeof data[0][0] === "string") return data[0][0];
        var joined = "";
        for (var i = 0; i < data[0].length; i++) {
          var part = data[0][i];
          if (Array.isArray(part) && typeof part[0] === "string") joined += part[0];
        }
        if (joined) return joined;
      }
    }
    return null;
  }

  function fetchGoogleTranslateChunk(texts) {
    if (!texts.length || Date.now() < gtBackoffUntil || typeof fetch !== "function") {
      return Promise.resolve(null);
    }
    var payload = "";
    if (texts.length === 1) {
      payload = texts[0];
    } else {
      var parts = [];
      for (var i = 0; i < texts.length; i++) {
        if (i > 0) parts.push("\n<<<P" + i + ">>>\n");
        parts.push(texts[i]);
      }
      payload = parts.join("");
    }

    var ac = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ac ? setTimeout(function () { try { ac.abort(); } catch (_) {} }, 8000) : null;
    var url = "/__agy_translate?sl=en&tl=zh-CN&q=" + encodeURIComponent(payload);

    return fetch(url, {
      method: "GET",
      cache: "no-store",
      signal: ac ? ac.signal : undefined
    }).then(function (resp) {
      if (timer) clearTimeout(timer);
      if (!resp || !resp.ok) {
        if (resp && resp.status === 429) gtBackoffUntil = Date.now() + 15000;
        return null;
      }
      return resp.json();
    }).then(function (json) {
      var combined = parseGoogleTranslateResponse(json);
      if (!combined) return null;
      if (texts.length === 1) return [combined.trim()];
      var segs = new Array(texts.length);
      var markerRe = /\s*<<<P(\d+)>>>\s*/g;
      var last = 0;
      var curIdx = 0;
      var m;
      while ((m = markerRe.exec(combined)) !== null) {
        if (curIdx < texts.length) {
          segs[curIdx] = combined.slice(last, m.index).trim();
        }
        curIdx = parseInt(m[1], 10);
        last = markerRe.lastIndex;
      }
      if (curIdx < texts.length) {
        segs[curIdx] = combined.slice(last).trim();
      }
      return segs;
    }).catch(function () {
      if (timer) clearTimeout(timer);
      return null;
    });
  }

  function collectPendingBlocks(trig, container) {
    var root = getThinkingContentRoot(trig, container);
    if (!root) return [];
    var nodes = root.querySelectorAll(THINK_BLOCK_SEL);
    var pending = [];
    var translatedAny = false;
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.closest && el.closest("[data-agy-th-toggle-wrap='1'], pre, code")) continue;
      if (el.getAttribute("data-agy-gt-done") === "1") continue;
      if (el.tagName === "LI" && el.querySelector("p, li")) continue;
      var origNodes = snapshotChildNodes(el);
      var ext = extractBlockWithAtoms(el);
      if (!needsEnglishTranslate(ext.plain)) {
        el.setAttribute("data-agy-gt-done", "1");
        el.setAttribute("data-agy-th-translated", "1");
        continue;
      }
      var cached = gtCacheGet(ext.text);
      if (cached) {
        renderBlockWithAtoms(el, cached, ext.atoms, origNodes);
        translatedAny = true;
        continue;
      }
      pending.push({ el: el, text: ext.text, atoms: ext.atoms, origNodes: origNodes });
    }
    if (translatedAny) ensureThinkingToggle(trig, container);
    return pending;
  }

  function translateExpandedThinking(trig, container) {
    if (!container || !container.isConnected || container.__agyGtBusy) return;
    if (container.getAttribute("data-agy-th-mode") === "orig") return;
    if (!isChineseMode()) return;
    var pending = collectPendingBlocks(trig, container);
    if (!pending.length) return;

    container.__agyGtBusy = true;
    var chunks = [];
    var cur = [];
    var curLen = 0;
    for (var i = 0; i < pending.length; i++) {
      var item = pending[i];
      if (cur.length && (cur.length >= 8 || curLen + item.text.length > 1050)) {
        chunks.push(cur);
        cur = [];
        curLen = 0;
      }
      cur.push(item);
      curLen += item.text.length;
    }
    if (cur.length) chunks.push(cur);

    var chain = Promise.resolve();
    var didTranslate = false;
    chunks.forEach(function (batch) {
      chain = chain.then(function () {
        if (!container.isConnected || container.getAttribute("data-agy-th-mode") === "orig") return;
        var texts = [];
        for (var j = 0; j < batch.length; j++) texts.push(batch[j].text);
        return fetchGoogleTranslateChunk(texts).then(function (outs) {
          if (container.getAttribute("data-agy-th-mode") === "orig") return;
          if (!outs) {
            for (var f = 0; f < batch.length; f++) {
              var b = batch[f];
              if (!b.atoms.length && b.el && b.el.isConnected) {
                var quick = translateThinkingText(b.text);
                if (quick !== b.text) b.el.textContent = quick;
              }
            }
            return;
          }
          for (var j = 0; j < batch.length; j++) {
            var tr = outs[j];
            if (tr && typeof tr === "string") {
              gtCacheSet(batch[j].text, tr);
              renderBlockWithAtoms(batch[j].el, tr, batch[j].atoms, batch[j].origNodes);
              didTranslate = true;
            }
          }
          if (didTranslate) ensureThinkingToggle(trig, container);
        });
      });
    });

    chain.finally(function () {
      container.__agyGtBusy = false;
    });
  }

  function scheduleExpandedThinkingTranslate(trig, container, delayMs) {
    if (!container) return;
    if (container.__agyGtTimer) clearTimeout(container.__agyGtTimer);
    container.__agyGtTimer = setTimeout(function () {
      container.__agyGtTimer = null;
      if (trig && trig.isConnected && trig.getAttribute("aria-expanded") === "true") {
        translateExpandedThinking(trig, container);
      }
    }, delayMs || 80);
  }

  document.addEventListener("click", function (e) {
    var t = e && e.target;
    if (!t || !t.closest) return;
    var trig = t.closest("button[aria-expanded], " + THINK_TRIGGER_SEL);
    if (!trig || !isThinkingTrigger(trig)) return;
    if (!isChineseMode()) return;
    var box = getThinkingBox(trig);
    if (!box) return;
    setTimeout(function () {
      if (!trig.isConnected || trig.getAttribute("aria-expanded") !== "true") return;
      box.setAttribute("data-agy-gt-user-open", "1");
      translateExpandedThinking(trig, box);
    }, 90);
  }, true);

  function monitorThinkingBlocks() {
    try {
      var triggers = findExpandedThinkingTriggers();
      for (var i = 0; i < triggers.length; i++) {
        var trig = triggers[i];
        var box = getThinkingBox(trig);
        if (!box || box.__agyGtBusy) continue;
        if (box.getAttribute("data-agy-th-mode") === "orig") continue;
        var root = getThinkingContentRoot(trig, box);
        if (!root) continue;
        var hasNew = false;
        var kids = root.querySelectorAll(THINK_BLOCK_SEL);
        for (var j = 0; j < kids.length; j++) {
          if (kids[j].closest && kids[j].closest("[data-agy-th-toggle-wrap='1'], pre, code")) continue;
          if (kids[j].getAttribute("data-agy-gt-done") !== "1" && !(kids[j].tagName === "LI" && kids[j].querySelector("p, li"))) {
            hasNew = true;
            break;
          }
        }
        if (hasNew) scheduleExpandedThinkingTranslate(trig, box, 260);
      }
    } catch (e) {}
  }

  var enhDirty = true;
  var enhTimer = 0;
  var enhObsInstalled = false;

  function scheduleEnhance(delayMs) {
    if (document.hidden || enhTimer) return;
    enhTimer = setTimeout(function () {
      enhTimer = 0;
      pollEnhancements();
    }, delayMs || 320);
  }

  function installEnhanceObserver() {
    if (enhObsInstalled || !document.body || typeof MutationObserver !== "function") return;
    enhObsInstalled = true;
    try {
      new MutationObserver(function (list) {
        if (document.hidden) return;
        for (var i = 0; i < list.length; i++) {
          var m = list[i];
          var t = m.target;
          if (t && t.nodeType === 1 && (t.isContentEditable || t.tagName === "TEXTAREA" || t.tagName === "INPUT")) {
            continue;
          }
          if (m.type === "attributes") {
            if (m.attributeName === "aria-expanded") {
              enhDirty = true;
              if (!window.__agyTypingActive && !window.__agyScrollingActive) scheduleEnhance(200);
              return;
            }
            if (t && t.nodeType === 1 && t.classList && t.classList.contains("agy-compact-sheet")) {
              enhDirty = true;
              if (!window.__agyTypingActive && !window.__agyScrollingActive) scheduleEnhance(120);
              return;
            }
            continue;
          }
          if (!m.addedNodes || !m.addedNodes.length) continue;
          if (t && t.nodeType === 1 && t.closest && t.closest("[data-testid='agent-input-box'] [contenteditable='true']")) {
            continue;
          }
          enhDirty = true;
          if (!window.__agyTypingActive && !window.__agyScrollingActive) scheduleEnhance(320);
          return;
        }
      }).observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "aria-expanded"]
      });
    } catch (e) {}
  }

  function pollEnhancements() {
    installEnhanceObserver();
    if (!window.__agyDashboardUiInstalled && typeof window.__agyLoadDashboardUi === "function") {
      window.__agyLoadDashboardUi();
    }
    if (!window.__agyErrorHintsInstalled && typeof window.__agyLoadErrorHints === "function") {
      window.__agyLoadErrorHints();
    }
    if (document.hidden || window.__agyScrollingActive || window.__agyTypingActive) return;
    installUpstreamHooks();
    try {
      if (!isChineseMode()) return;
      if (enhDirty) {
        enhDirty = false;
        var sheets = document.querySelectorAll("[data-testid='bottom-sheet'].agy-compact-sheet");
        for (var i = 0; i < sheets.length; i++) {
          var st = (sheets[i].textContent || "").slice(0, 300).trim();
          if (sheets[i].querySelector(".agy-brand-host, .agy-customizations-host, select, input[type='range']") ||
              /^(?:(?:返回|Back)\s*)?(设置|外观|子智能体|子代理|文件|终端|历史|产物|已修改)/.test(st)) {
            sheets[i].classList.remove("agy-compact-sheet");
          }
        }
        monitorThinkingBlocks();
      }
    } catch (e) {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", pollEnhancements);
  } else {
    pollEnhancements();
  }

  window.addEventListener("agy:host-resume", function () {
    enhDirty = true;
    scheduleEnhance(180);
  });
  window.addEventListener("agy:scroll-end", function () {
    if (enhDirty && !document.hidden && !window.__agyTypingActive) {
      scheduleEnhance(120);
    }
  });
  window.addEventListener("agy:lang-changed", function () {
    enhDirty = true;
    scheduleEnhance(120);
  });

  var typingEndIdleId = 0;
  var typingEndTimer = 0;
  window.addEventListener("agy:typing-end", function () {
    if (typingEndIdleId && typeof window.cancelIdleCallback === "function") {
      try { window.cancelIdleCallback(typingEndIdleId); } catch (_) {}
      typingEndIdleId = 0;
    }
    if (typingEndTimer) { clearTimeout(typingEndTimer); typingEndTimer = 0; }
    if (!enhDirty || document.hidden) return;
    var run = function () {
      typingEndIdleId = 0;
      typingEndTimer = 0;
      if (window.__agyTypingActive || window.__agyScrollingActive || document.hidden || !enhDirty) return;
      scheduleEnhance(60);
    };
    if (typeof window.requestIdleCallback === "function") {
      typingEndIdleId = window.requestIdleCallback(run, { timeout: 300 });
    } else {
      typingEndTimer = setTimeout(run, 240);
    }
  });
})();
