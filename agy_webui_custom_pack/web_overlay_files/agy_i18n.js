/* Antigravity — Lightweight Chinese / English interface localization engine.
 * Russian dictionary & branches removed to minimize V8 parse time and memory.
 * Only text nodes and UI attributes are translated; chat content, code,
 * terminals and thinking bodies are protected. Observer pauses when hidden
 * or when English mode is active. */
(function () {
  "use strict";
  if (window.__agyI18n) return;

  var PROTECT = [
    "pre", "code", "kbd", "samp", "textarea", "input",
    "[contenteditable='true']", "[contenteditable='plaintext-only']",
    "[data-agy-no-translate]", "#agy-diag",
    "[data-testid='planner-response-text']",
    "[data-testid='user-input-step']",
    "[data-testid='pending-user-messages']",
    "[data-testid='queued-messages-card']",
    "[data-testid='terminal-tab-surface']", "[data-testid='terminal-surface']", ".xterm",
    ".notebook-cell", ".monaco-editor", ".cm-editor", ".katex"
  ].join(",");
  var ATTRS = ["title", "aria-label", "placeholder", "data-placeholder", "data-tooltip-content"];

  function readMode() {
    var m = "";
    try { m = (window.AgyLang && window.AgyLang.getLang()) || ""; } catch (e) {}
    if (!m) {
      try { m = localStorage.getItem("agyLang") || ""; } catch (e) {}
    }
    if (m === "zh" || m === "en") return m;
    return "system";
  }

  function resolve(m) {
    if (m === "zh" || m === "en") return m;
    var loc = (navigator.languages && navigator.languages[0]) || navigator.language || "en";
    return /^zh(?:-|$)/i.test(loc) ? "zh" : "en";
  }

  var mode = readMode();
  var effective = resolve(mode);

  function translateExact(value) {
    if (!value || effective !== "zh") return value;
    if (typeof window.__agyZhTranslate === "function") {
      var zhOut = window.__agyZhTranslate(value);
      if (zhOut) return zhOut;
    }
    return value;
  }

  var origText = new WeakMap();
  var origAttr = new WeakMap();

  function isProtected(el) {
    return !el || (el.closest && !!el.closest(PROTECT));
  }

  function contextual(node, original) {
    if (effective !== "zh") return null;
    var core = original.trim();
    if (core === "Terms of Service" && node.parentElement && node.parentElement.tagName === "A" &&
        /^Google/.test((node.parentElement.textContent || "").trim())) {
      return original.replace("Terms of Service", " — 服务条款");
    }
    if (core !== "Default") return null;
    var el = node.parentElement;
    for (var d = 0; el && d < 4; d++, el = el.parentElement) {
      var tx = el.textContent || "";
      if (tx.length > 60) break;
      if (/Wide|宽|默认/.test(tx) && /Narrow|Fill|窄|铺满/.test(tx)) {
        return original.replace("Default", "默认");
      }
    }
    return null;
  }

  function doText(node) {
    var parent = node.parentElement;
    if (!parent || isProtected(parent)) return;
    var cur = node.nodeValue;
    if (!cur || !/[A-Za-z]/.test(cur)) {
      var existing = origText.get(node);
      if (existing && effective !== "zh" && node.nodeValue !== existing.o) {
        node.nodeValue = existing.o;
      }
      return;
    }
    var st = origText.get(node);
    if (st && cur !== st.o && cur !== st.t) st = null;
    if (!st) { st = { o: cur, t: null, lang: effective }; origText.set(node, st); }
    else if (st.lang !== effective) { st.t = null; st.lang = effective; }
    if (effective === "zh") {
      if (st.t === null) st.t = contextual(node, st.o) || translateExact(st.o);
      if (node.nodeValue !== st.t) node.nodeValue = st.t;
    } else if (node.nodeValue !== st.o) {
      node.nodeValue = st.o;
    }
  }

  function doAttrs(el) {
    if (isProtected(el) && !el.matches("textarea, input, [contenteditable='true']")) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      if (!el.hasAttribute(a)) continue;
      var cur = el.getAttribute(a);
      var map = origAttr.get(el);
      if (!map) { map = new Map(); origAttr.set(el, map); }
      var st = map.get(a);
      if (st && cur !== st.o && cur !== st.t) st = null;
      if (!st) { st = { o: cur, t: null, lang: effective }; map.set(a, st); }
      else if (st.lang !== effective) { st.t = null; st.lang = effective; }
      if (effective === "zh") {
        if (st.t === null) st.t = translateExact(st.o);
        if (cur !== st.t) el.setAttribute(a, st.t);
      } else if (cur !== st.o) {
        el.setAttribute(a, st.o);
      }
    }
  }

  var USER_STEP_SEL = "[data-testid='user-input-step']";
  var USER_CODE_SKIP = "pre,code,kbd,samp,textarea,input,[contenteditable='true'],[contenteditable='plaintext-only'],[data-agy-no-translate]";
  var REL_TIME_RE = /^(?:just now|now|\d+\s*(?:s|m|h|d|w|mo|y)\s+ago)$/i;

  function formatUserRelTime(value) {
    if (effective !== "zh") return value;
    var leading = value.match(/^\s*/)[0];
    var trailing = value.match(/\s*$/)[0];
    var core = value.slice(leading.length, value.length - trailing.length);
    if (!core || !REL_TIME_RE.test(core)) return null;
    if (/^(?:just now|now)$/i.test(core)) {
      return leading + "刚刚" + trailing;
    }
    var m = core.match(/^(\d+)\s*(s|m|h|d|w|mo|y)\s+ago$/i);
    if (!m) return null;
    var zhUnits = { s: "秒", m: "分钟", h: "小时", d: "天", w: "周", mo: "个月", y: "年" };
    return leading + m[1] + " " + (zhUnits[m[2].toLowerCase()] || m[2]) + "前" + trailing;
  }

  function doUserMetaAttrs(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      if (!el.hasAttribute(a)) continue;
      var cur = el.getAttribute(a);
      var map = origAttr.get(el);
      if (!map) { map = new Map(); origAttr.set(el, map); }
      var st = map.get(a);
      if (st && cur !== st.o && cur !== st.t) st = null;
      if (!st) { st = { o: cur, t: null, lang: effective }; map.set(a, st); }
      else if (st.lang !== effective) { st.t = null; st.lang = effective; }
      if (effective === "zh") {
        if (st.t === null) st.t = translateExact(st.o);
        if (cur !== st.t) el.setAttribute(a, st.t);
      } else if (cur !== st.o) {
        el.setAttribute(a, st.o);
      }
    }
  }

  function walkUserStepMeta(stepEl) {
    if (!stepEl || stepEl.nodeType !== 1) return;
    var tw = document.createTreeWalker(stepEl, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: function (n) {
        if (n.nodeType === 1 && n.matches(USER_CODE_SKIP)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var node;
    while ((node = tw.nextNode())) {
      if (node.nodeType === 1) {
        if (node.tagName === "BUTTON" || node.getAttribute("role") === "button") {
          doUserMetaAttrs(node);
        }
        continue;
      }
      var cur = node.nodeValue;
      if (!cur) continue;
      var st = origText.get(node);
      if (st && cur !== st.o && cur !== st.t) st = null;
      var trimmed = cur.trim();
      if (!st) {
        if (!REL_TIME_RE.test(trimmed)) continue;
        st = { o: cur, t: null, lang: effective };
        origText.set(node, st);
      } else if (st.lang !== effective) {
        st.t = null;
        st.lang = effective;
      }
      if (effective === "zh") {
        if (st.t === null) st.t = formatUserRelTime(st.o) || st.o;
        if (node.nodeValue !== st.t) node.nodeValue = st.t;
      } else if (node.nodeValue !== st.o) {
        node.nodeValue = st.o;
      }
    }
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 11) return;
    if (root.nodeType === 1) {
      if (root.matches(USER_STEP_SEL)) { walkUserStepMeta(root); return; }
      if (isProtected(root) && !root.matches("textarea, input, [contenteditable='true']")) return;
      doAttrs(root);
    }
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: function (n) {
        if (n.nodeType === 1 && n.matches(PROTECT)) {
          if (n.matches(USER_STEP_SEL)) walkUserStepMeta(n);
          else if (n.matches("textarea, input, [contenteditable='true']")) doAttrs(n);
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  }

  function mcpSummary(title) {
    var database = /BigQuery|AlloyDB|Bigtable|Cloud SQL|Spanner|Database|Redis|MongoDB|Neon|Supabase|Prisma|ClickHouse|Firestore|Neo4j|Pinecone|Looker|Toolbox/i;
    var search = /Search|Perplexity|Exa|Knowledge Catalog|Developer Knowledge|Airweave/i;
    var finance = /FactSet|Daloopa|Finnhub|S&P Global|LSEG|Fiscal\.ai|PayPal|Stripe/i;
    var legal = /Harvey|LegalZoom|NetDocuments|iManage|Courtroom5|Docusign|Relativity|Guidepoint/i;
    var cloud = /Google Cloud|Cloud Run|Kubernetes|Compute Engine|Vertex AI|Firebase|Genkit|Grafana|Splunk|Wiz|Crowdstrike|Harness|Cloud Audit|Apigee|Managed Service|Service Health|Quotas|Android Management|Resource Manager|Organization Policy|API Keys|App Optimize|Logging|Monitoring|Pub\/Sub|Unified Maintenance/i;
    var dev = /GitHub|GitLab|Figma|Postman|Chrome DevTools|Dart|Flutter|^Go$|Vercel|Netlify|Heroku|Canva|Locofy|Sonar|Sonatype|Stitch|Miro|Atlassian|Linear|mabl|Opsera|Forge|Endor Labs|Arize|PostHog|Antimetal|Lovable|Mobbin|Notion|Salesforce|Windsor|Sequential Thinking|Google Home|Google Maps/i;
    if (database.test(title)) return "通过 MCP 连接 " + title + " 数据服务。";
    if (search.test(title)) return "通过 MCP 使用 " + title + " 检索信息。";
    if (finance.test(title)) return "通过 MCP 处理 " + title + " 金融数据与交易。";
    if (legal.test(title)) return "通过 MCP 处理 " + title + " 法律文档与数据。";
    if (cloud.test(title)) return "通过 MCP 管理 " + title + " 云端资源。";
    if (dev.test(title)) return "通过 MCP 将 " + title + " 集成至 Antigravity。";
    return "通过 MCP 将 " + title + " 服务接入 Antigravity。";
  }

  var mcpOrig = new WeakMap();
  function mcpCatalog() {
    var screen = document.querySelector("[data-testid='add-mcp-screen']");
    if (!screen) return;
    var ds = screen.querySelectorAll(".text-xs.text-muted-foreground.mt-1.line-clamp-2");
    for (var i = 0; i < ds.length; i++) {
      var d = ds[i];
      var card = d.parentElement;
      var t = card && card.querySelector(".text-sm.font-medium");
      var title = t && t.firstChild && t.firstChild.nodeType === 3 ? t.firstChild.nodeValue.trim() : (t ? t.textContent.trim() : "");
      if (!title) continue;
      d.setAttribute("data-agy-no-translate", "");
      var cur = d.textContent;
      var st = mcpOrig.get(d);
      if (!st || (cur !== st.o && cur !== st.t) || st.title !== title || st.lang !== effective) {
        var origTextStr = (st && st.o && (cur === st.t || cur === st.o)) ? st.o : cur;
        st = { o: origTextStr, t: mcpSummary(title), title: title, lang: effective };
        mcpOrig.set(d, st);
      }
      var want = effective === "zh" ? st.t : st.o;
      if (d.textContent !== want) d.textContent = want;
    }
  }

  var pending = new Set();
  var raf = 0;
  var microQueued = false;
  var scrollDefer = 0;
  var applying = false;
  var observing = false;

  function scheduleMicroFlush() {
    if (microQueued || raf) return;
    microQueued = true;
    if (typeof queueMicrotask === "function") {
      queueMicrotask(flush);
    } else {
      Promise.resolve().then(flush);
    }
  }

  function isEditableFast(el) {
    if (!el || el.nodeType !== 1) return false;
    return !!(el.isContentEditable || el.tagName === "TEXTAREA" || el.tagName === "INPUT");
  }

  function flush() {
    raf = 0;
    microQueued = false;
    if (document.hidden || effective !== "zh") {
      pending.clear();
      return;
    }
    if (window.__agyScrollingActive || window.__agyTypingActive) {
      if (!scrollDefer) {
        scrollDefer = setTimeout(function () {
          scrollDefer = 0;
          if (!raf && !microQueued && pending.size > 0 && !document.hidden) raf = requestAnimationFrame(flush);
        }, 100);
      }
      return;
    }
    if (scrollDefer) {
      clearTimeout(scrollDefer);
      scrollDefer = 0;
    }
    applying = true;
    try {
      var checkMcp = false;
      pending.forEach(function (n) {
        if (n.isConnected) {
          if (!checkMcp && n.nodeType === 1 && (n.matches && n.matches("[data-testid='add-mcp-screen']") || (n.closest && n.closest("[data-testid='add-mcp-screen']")))) checkMcp = true;
          walk(n);
        }
      });
      if (checkMcp) mcpCatalog();
    } finally {
      pending.clear();
      applying = false;
    }
  }

  function queue(n) {
    if (!n || document.hidden || effective !== "zh") return;
    pending.add(n);
    if (window.__agyTypingActive || window.__agyScrollingActive) return;
    scheduleMicroFlush();
  }

  var typingEndIdleId = 0;
  var typingEndTimer = 0;
  function cancelTypingEndFlush() {
    if (typingEndIdleId && typeof window.cancelIdleCallback === "function") {
      try { window.cancelIdleCallback(typingEndIdleId); } catch (_) {}
      typingEndIdleId = 0;
    }
    if (typingEndTimer) {
      clearTimeout(typingEndTimer);
      typingEndTimer = 0;
    }
  }
  window.addEventListener("agy:typing-end", function () {
    cancelTypingEndFlush();
    if (raf || pending.size === 0 || document.hidden || effective !== "zh") return;
    var run = function () {
      typingEndIdleId = 0;
      typingEndTimer = 0;
      if (window.__agyTypingActive || window.__agyScrollingActive || document.hidden || effective !== "zh") return;
      if (!raf && pending.size > 0) raf = requestAnimationFrame(flush);
    };
    if (typeof window.requestIdleCallback === "function") {
      typingEndIdleId = window.requestIdleCallback(run, { timeout: 250 });
    } else {
      typingEndTimer = setTimeout(run, 180);
    }
  });

  window.addEventListener("agy:scroll-end", function () {
    if (scrollDefer) {
      clearTimeout(scrollDefer);
      scrollDefer = 0;
    }
    if (pending.size === 0 || document.hidden || effective !== "zh" || window.__agyTypingActive || window.__agyScrollingActive) return;
    scheduleMicroFlush();
  });

  var observer = new MutationObserver(function (list) {
    if (applying || document.hidden || effective !== "zh") return;
    var typing = !!window.__agyTypingActive;
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.type === "childList") {
        var tgt = m.target;
        if (tgt && tgt.nodeType === 1) {
          if (isEditableFast(tgt)) continue;
          if (isProtected(tgt)) {
            if (!typing) {
              var uStep = tgt.closest && tgt.closest(USER_STEP_SEL);
              if (uStep) queue(uStep);
            }
            continue;
          }
        }
        for (var j = 0; j < m.addedNodes.length; j++) queue(m.addedNodes[j]);
      } else if (m.type === "characterData") {
        var p = m.target && m.target.parentElement;
        if (!p || isEditableFast(p)) continue;
        if (isProtected(p)) {
          if (!typing) {
            var uStepC = p.closest && p.closest(USER_STEP_SEL);
            if (uStepC && REL_TIME_RE.test((m.target.nodeValue || "").trim())) queue(uStepC);
          }
          continue;
        }
        // Skip streaming prose paragraphs to avoid per-token DOM work
        var nv = m.target.nodeValue;
        if (nv && nv.length > 260) continue;
        queue(m.target);
      } else if (m.type === "attributes") {
        var at = m.target && (m.target.nodeType === 1 ? m.target : m.target.parentElement);
        if (!at || isEditableFast(at) || isProtected(at)) continue;
        queue(at);
      }
    }
  });

  function syncObserver() {
    var shouldObserve = effective === "zh" && !document.hidden && !!document.body;
    if (shouldObserve && !observing) {
      observing = true;
      observer.observe(document.body, {
        childList: true, subtree: true, characterData: true,
        attributes: true, attributeFilter: ATTRS
      });
    } else if (!shouldObserve && observing) {
      observing = false;
      observer.disconnect();
      pending.clear();
    }
  }

  function markRoot() {
    document.documentElement.setAttribute("data-agy-language", effective);
  }

  function setLanguage(next) {
    if (next === "ru") next = "system";
    if (next !== "zh" && next !== "en" && next !== "system") return;
    try { window.AgyLang && window.AgyLang.setLang(next); } catch (e) {}
    try { localStorage.setItem("agyLang", next); } catch (e) {}
    mode = next;
    var eff = resolve(next);
    if (eff === effective) {
      syncObserver();
      return;
    }
    effective = eff;
    markRoot();
    syncObserver();
    walk(document.body);
    mcpCatalog();
    try { window.dispatchEvent(new CustomEvent("agy-language-changed", { detail: { mode: mode, language: effective } })); } catch (e) {}
  }

  function resumeTranslate() {
    setLanguage(readMode());
    syncObserver();
    if (effective === "zh" && document.body) {
      walk(document.body);
      mcpCatalog();
    }
  }

  function start() {
    markRoot();
    if (effective === "zh") {
      walk(document.body);
      mcpCatalog();
    }
    syncObserver();
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        syncObserver();
      } else {
        resumeTranslate();
      }
    });
    window.addEventListener("agy:host-pause", syncObserver);
    window.addEventListener("agy:host-stop", syncObserver);
    window.addEventListener("agy:host-resume", resumeTranslate);
  }

  window.__agyI18n = {
    setLanguage: setLanguage,
    getMode: function () { return mode; },
    getLanguage: function () { return effective; },
    translate: function (s) { return effective === "zh" ? translateExact(s) : s; },
    retranslate: function () { if (document.body) walk(document.body); }
  };

  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start, { once: true });
})();
