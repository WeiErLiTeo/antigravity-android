/* Antigravity Android — Extension Plugins Host SDK & Settings › Extensions UI.
 * Exposes window.AgyExtensions (v1.0) for built-in and user-installed WebView extensions,
 * and window.__agyExtensionsMount(el) for Settings -> Extensions.
 */
(function () {
  "use strict";
  if (window.__agyExtensionsInstalled) return;
  window.__agyExtensionsInstalled = true;

  var STATE_KEY = "agyExtensionsStateV1";
  var CONFIG_KEY = "agyExtensionsConfigV1";
  var STYLE_ID = "agy-extensions-ui-css";

  var registry = Object.create(null);
  var order = [];
  var externalLoaded = Object.create(null);
  var externalMeta = [];
  var eventBus = Object.create(null);
  var mountedSettingsEl = null;
  var cachedGuideText = "";
  var uiState = {
    showCreate: false,
    showGuide: false,
    statusMsg: "",
    statusErr: false,
    confirmDeleteFolder: "",
    draftId: "my-custom-ext",
    draftName: "自定义拓展",
    draftVersion: "1.0.0",
    draftDesc: "在界面中添加自定义小功能",
    draftJs: "",
    draftCss: ""
  };

  function getLang() {
    try {
      if (window.__agyI18n && typeof window.__agyI18n.getLanguage === "function") {
        return window.__agyI18n.getLanguage() || "zh";
      }
    } catch (_) {}
    return "zh";
  }

  function T3(zh, _ru, en) {
    return getLang() === "zh" ? zh : en;
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function nativeBridge() {
    return window.AgyExtensionsNative && typeof window.AgyExtensionsNative.listExternal === "function"
      ? window.AgyExtensionsNative
      : null;
  }

  function readJsonStore(key) {
    try {
      var raw = localStorage.getItem(key);
      if (raw) {
        var obj = JSON.parse(raw);
        if (obj && typeof obj === "object") return obj;
      }
    } catch (_) {}
    return {};
  }

  function writeJsonStore(key, obj) {
    try {
      localStorage.setItem(key, JSON.stringify(obj || {}));
    } catch (_) {}
  }

  var enabledMap = readJsonStore(STATE_KEY);
  var configMap = readJsonStore(CONFIG_KEY);

  function saveEnabledMap() {
    writeJsonStore(STATE_KEY, enabledMap);
  }

  function saveConfigMap() {
    writeJsonStore(CONFIG_KEY, configMap);
  }

  function isDarkTheme() {
    try {
      var html = document.documentElement;
      if (html.classList.contains("light")) return false;
      if (html.classList.contains("dark")) return true;
      var bg = getComputedStyle(document.body).backgroundColor || "";
      var m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (m) {
        var lum = (0.299 * Number(m[1]) + 0.587 * Number(m[2]) + 0.114 * Number(m[3])) / 255;
        return lum < 0.5;
      }
    } catch (_) {}
    return true;
  }

  /* ============================== Event Bus ============================== */
  function on(eventName, handler) {
    if (!eventName || typeof handler !== "function") return function () {};
    if (!eventBus[eventName]) eventBus[eventName] = [];
    eventBus[eventName].push(handler);
    return function off() {
      var arr = eventBus[eventName];
      if (!arr) return;
      var idx = arr.indexOf(handler);
      if (idx >= 0) arr.splice(idx, 1);
    };
  }

  function emit(eventName, payload) {
    var arr = eventBus[eventName];
    if (arr && arr.length) {
      var copy = arr.slice();
      for (var i = 0; i < copy.length; i++) {
        try { copy[i](payload); } catch (e) { console.error("[AgyExtensions] event error:", eventName, e); }
      }
    }
    try {
      window.dispatchEvent(new CustomEvent(eventName, { detail: payload }));
    } catch (_) {}
  }

  /* ============================== Plugin Context ============================== */
  function buildPluginContext(entry) {
    var styleDomId = "agy-ext-style-" + entry.id.replace(/[^a-z0-9._-]/gi, "_");
    return {
      id: entry.id,
      builtin: !!entry.builtin,
      getConfig: function () {
        var c = configMap[entry.id];
        return c && typeof c === "object" ? Object.assign({}, c) : {};
      },
      setConfig: function (patch) {
        if (!patch || typeof patch !== "object") return this.getConfig();
        var next = Object.assign({}, configMap[entry.id] || {}, patch);
        configMap[entry.id] = next;
        saveConfigMap();
        if (entry.mounted && typeof entry.def.onConfigChange === "function") {
          try { entry.def.onConfigChange(Object.assign({}, next), entry.ctx); }
          catch (e) { console.error("[AgyExtensions] onConfigChange error:", entry.id, e); }
        }
        emit("agy:extensions-changed", { id: entry.id, enabled: entry.enabled, configChanged: true });
        return Object.assign({}, next);
      },
      addStyle: function (cssText) {
        var el = document.getElementById(styleDomId);
        if (!el) {
          el = document.createElement("style");
          el.id = styleDomId;
          (document.head || document.documentElement).appendChild(el);
        }
        el.textContent = String(cssText || "");
        return el;
      },
      removeStyle: function () {
        var el = document.getElementById(styleDomId);
        if (el && el.parentNode) el.parentNode.removeChild(el);
      },
      assetUrl: function (relPath) {
        var clean = String(relPath || "").replace(/^\/+/, "");
        if (!entry.builtin && entry.folder) {
          return "/user-extensions/" + encodeURIComponent(entry.folder) + "/" + clean;
        }
        return "/" + clean;
      },
      on: on,
      emit: emit,
      getLanguage: getLang,
      isDarkTheme: isDarkTheme,
      host: {
        openDashboard: function () {
          if (typeof window.__agyOpenDashboard === "function") window.__agyOpenDashboard();
        }
      }
    };
  }

  function attachExternalCss(entry) {
    if (!entry || !entry.styleUrl) return;
    var linkId = "agy-ext-link-" + entry.id.replace(/[^a-z0-9._-]/gi, "_");
    if (document.getElementById(linkId)) return;
    var link = document.createElement("link");
    link.id = linkId;
    link.rel = "stylesheet";
    link.href = entry.styleUrl + "?t=" + Date.now();
    (document.head || document.documentElement).appendChild(link);
  }

  function detachExternalCss(entry) {
    if (!entry) return;
    var linkId = "agy-ext-link-" + entry.id.replace(/[^a-z0-9._-]/gi, "_");
    var el = document.getElementById(linkId);
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  function mountEntry(entry) {
    if (!entry || entry.mounted) return;
    entry.lastError = "";
    attachExternalCss(entry);
    if (typeof entry.def.mount === "function") {
      try {
        entry.def.mount(entry.ctx);
        entry.mounted = true;
      } catch (e) {
        entry.lastError = (e && e.message) ? String(e.message) : String(e);
        entry.mounted = false;
        console.error("[AgyExtensions] mount failed:", entry.id, e);
      }
    } else {
      entry.mounted = true;
    }
  }

  function unmountEntry(entry) {
    if (!entry) return;
    if (entry.mounted && typeof entry.def.unmount === "function") {
      try {
        entry.def.unmount(entry.ctx);
      } catch (e) {
        entry.lastError = (e && e.message) ? String(e.message) : String(e);
        console.error("[AgyExtensions] unmount failed:", entry.id, e);
      }
    }
    try { entry.ctx.removeStyle(); } catch (_) {}
    detachExternalCss(entry);
    entry.mounted = false;
  }

  /* ============================== Public SDK ============================== */
  function register(def) {
    if (!def || !def.id) return null;
    var id = String(def.id).trim();
    if (!id) return null;

    var prev = registry[id];
    if (prev && prev.mounted) {
      unmountEntry(prev);
    }

    var hasSaved = Object.prototype.hasOwnProperty.call(enabledMap, id);
    var enabled = hasSaved ? !!enabledMap[id] : (def.defaultEnabled !== false);
    if (!hasSaved) {
      enabledMap[id] = enabled;
      saveEnabledMap();
    }

    var metaMatch = externalMeta.filter(function (m) { return m.id === id; })[0] || null;
    var entry = {
      id: id,
      name: def.name || (metaMatch && metaMatch.name) || id,
      nameRu: def.nameRu || "",
      nameEn: def.nameEn || "",
      version: def.version || (metaMatch && metaMatch.version) || "1.0.0",
      author: def.author || (metaMatch && metaMatch.author) || (def.builtin ? "Built-in" : "External"),
      description: def.description || (metaMatch && metaMatch.description) || "",
      descriptionRu: def.descriptionRu || "",
      descriptionEn: def.descriptionEn || "",
      icon: def.icon || (def.builtin ? "🧩" : "📦"),
      builtin: !!def.builtin,
      folder: def.folder || (metaMatch && metaMatch.folder) || "",
      styleUrl: def.styleUrl || (metaMatch && metaMatch.styleUrl) || "",
      capabilities: Array.isArray(def.capabilities) ? def.capabilities : (metaMatch && Array.isArray(metaMatch.capabilities) ? metaMatch.capabilities : []),
      actions: Array.isArray(def.actions) ? def.actions : [],
      def: def,
      enabled: enabled,
      mounted: false,
      lastError: ""
    };
    entry.ctx = buildPluginContext(entry);

    registry[id] = entry;
    if (order.indexOf(id) < 0) order.push(id);

    if (entry.enabled) {
      mountEntry(entry);
    }

    emit("agy:extensions-changed", { id: id, enabled: entry.enabled, registered: true });
    rerenderSettingsIfOpen();
    return entry.ctx;
  }

  function isEnabled(id) {
    if (registry[id]) return !!registry[id].enabled;
    if (Object.prototype.hasOwnProperty.call(enabledMap, id)) return !!enabledMap[id];
    return true;
  }

  function setEnabled(id, nextVal) {
    var flag = !!nextVal;
    enabledMap[id] = flag;
    saveEnabledMap();

    var entry = registry[id];
    if (entry) {
      entry.enabled = flag;
      if (flag) {
        mountEntry(entry);
      } else {
        unmountEntry(entry);
      }
    } else if (flag) {
      // External plugin discovered on disk but not yet script-loaded
      var meta = externalMeta.filter(function (m) { return m.id === id; })[0];
      if (meta) loadExternalScript(meta, true);
    }

    emit("agy:extensions-changed", { id: id, enabled: flag });
    rerenderSettingsIfOpen();
    return flag;
  }

  function getConfig(id) {
    var c = configMap[id];
    return c && typeof c === "object" ? Object.assign({}, c) : {};
  }

  function setConfig(id, patch) {
    var entry = registry[id];
    if (entry) return entry.ctx.setConfig(patch);
    var next = Object.assign({}, configMap[id] || {}, patch || {});
    configMap[id] = next;
    saveConfigMap();
    emit("agy:extensions-changed", { id: id, enabled: isEnabled(id), configChanged: true });
    return Object.assign({}, next);
  }

  function list() {
    var result = [];
    var seen = Object.create(null);
    for (var i = 0; i < order.length; i++) {
      var e = registry[order[i]];
      if (!e) continue;
      seen[e.id] = true;
      result.push({
        id: e.id,
        name: e.name,
        nameRu: e.nameRu,
        nameEn: e.nameEn,
        version: e.version,
        author: e.author,
        description: e.description,
        descriptionRu: e.descriptionRu,
        descriptionEn: e.descriptionEn,
        icon: e.icon,
        builtin: e.builtin,
        folder: e.folder,
        capabilities: e.capabilities.slice(),
        actions: e.actions.slice(),
        enabled: e.enabled,
        mounted: e.mounted,
        lastError: e.lastError
      });
    }
    // Include external plugins present on disk even if disabled before first script load
    for (var j = 0; j < externalMeta.length; j++) {
      var m = externalMeta[j];
      if (seen[m.id]) continue;
      var en = Object.prototype.hasOwnProperty.call(enabledMap, m.id) ? !!enabledMap[m.id] : (m.defaultEnabled !== false);
      result.push({
        id: m.id,
        name: m.name || m.id,
        version: m.version || "1.0.0",
        author: m.author || "External",
        description: m.description || "",
        icon: "📦",
        builtin: false,
        folder: m.folder || m.id,
        capabilities: Array.isArray(m.capabilities) ? m.capabilities : [],
        actions: [],
        enabled: en,
        mounted: false,
        lastError: ""
      });
    }
    return result;
  }

  function get(id) {
    return list().filter(function (x) { return x.id === id; })[0] || null;
  }

  /* ============================== External Loader ============================== */
  function loadExternalScript(meta, forceReload) {
    if (!meta || !meta.entryUrl) return;
    if (externalLoaded[meta.id] && !forceReload) return;
    externalLoaded[meta.id] = true;

    var scriptId = "agy-ext-script-" + meta.id.replace(/[^a-z0-9._-]/gi, "_");
    var old = document.getElementById(scriptId);
    if (old && old.parentNode) old.parentNode.removeChild(old);

    var s = document.createElement("script");
    s.id = scriptId;
    s.src = meta.entryUrl + "?t=" + Date.now();
    s.async = false;
    s.onerror = function () {
      if (registry[meta.id]) {
        registry[meta.id].lastError = "脚本加载失败: " + meta.entry;
      }
      rerenderSettingsIfOpen();
    };
    (document.head || document.documentElement || document.body).appendChild(s);
  }

  function reloadExternal(forceReloadScripts) {
    var b = nativeBridge();
    if (!b) return [];
    var parsed = [];
    try {
      var raw = b.listExternal();
      var arr = JSON.parse(raw || "[]");
      if (Array.isArray(arr)) parsed = arr;
    } catch (e) {
      console.error("[AgyExtensions] listExternal parse error:", e);
    }
    externalMeta = parsed;

    // Unmount removed external plugins
    var aliveFolders = Object.create(null);
    for (var i = 0; i < parsed.length; i++) aliveFolders[parsed[i].id] = true;
    Object.keys(registry).forEach(function (id) {
      var ent = registry[id];
      if (ent && !ent.builtin && !aliveFolders[id]) {
        unmountEntry(ent);
        delete registry[id];
        var idx = order.indexOf(id);
        if (idx >= 0) order.splice(idx, 1);
      }
    });

    for (var k = 0; k < parsed.length; k++) {
      var meta = parsed[k];
      var hasSaved = Object.prototype.hasOwnProperty.call(enabledMap, meta.id);
      var en = hasSaved ? !!enabledMap[meta.id] : (meta.defaultEnabled !== false);
      if (!hasSaved) {
        enabledMap[meta.id] = en;
        saveEnabledMap();
      }
      if (en) {
        loadExternalScript(meta, !!forceReloadScripts);
      }
    }
    rerenderSettingsIfOpen();
    return parsed;
  }

  /* ============================== Guide Loader ============================== */
  function loadGuideText(cb) {
    if (cachedGuideText) {
      if (cb) cb(cachedGuideText);
      return;
    }
    var b = nativeBridge();
    if (b && typeof b.readGuide === "function") {
      try {
        var txt = b.readGuide();
        if (txt) {
          cachedGuideText = txt;
          if (cb) cb(txt);
          return;
        }
      } catch (_) {}
    }
    fetch("/extensions/PLUGIN_DEV_GUIDE.md")
      .then(function (r) { return r.ok ? r.text() : ""; })
      .then(function (txt) {
        if (txt) cachedGuideText = txt;
        if (cb) cb(cachedGuideText || "Guide unavailable.");
      })
      .catch(function () {
        if (cb) cb(cachedGuideText || "Guide unavailable.");
      });
  }

  function defaultStarterJs(id, name, desc) {
    return [
      "(function () {",
      '  "use strict";',
      "  var plugin = {",
      '    id: "' + (id || "my-custom-ext") + '",',
      '    name: "' + (name || "自定义拓展") + '",',
      '    version: "1.0.0",',
      '    description: "' + (desc || "示例前端拓展") + '",',
      '    capabilities: ["overlay"],',
      "    mount: function (ctx) {",
      '      ctx.addStyle("#agy-ext-demo-badge{position:fixed;right:14px;bottom:92px;z-index:2147483400;padding:5px 10px;border-radius:999px;background:var(--card,#1b1d24);color:var(--foreground,#eee);border:1px solid var(--border,rgba(127,127,127,.28));font-size:11px;}");',
      '      var el = document.createElement("button");',
      '      el.id = "agy-ext-demo-badge";',
      '      el.type = "button";',
      '      el.setAttribute("data-agy-no-translate", "");',
      '      el.textContent = "✦ " + plugin.name;',
      "      el.onclick = function () {",
      "        var n = (ctx.getConfig().clicks || 0) + 1;",
      "        ctx.setConfig({ clicks: n });",
      '        el.textContent = "✦ " + n;',
      "      };",
      "      document.body.appendChild(el);",
      "      this._el = el;",
      "    },",
      "    unmount: function (ctx) {",
      "      if (this._el && this._el.parentNode) this._el.parentNode.removeChild(this._el);",
      "      this._el = null;",
      "      ctx.removeStyle();",
      "    }",
      "  };",
      "  if (window.AgyExtensions) window.AgyExtensions.register(plugin);",
      '  else window.addEventListener("agy:extensions-ready", function () { window.AgyExtensions.register(plugin); }, { once: true });',
      "})();"
    ].join("\n");
  }

  /* ============================== Settings UI ============================== */
  function injectUiCss() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = [
      ".agext-wrap{padding:4px 4px 28px;max-width:640px;box-sizing:border-box;color:var(--foreground,#eceff4);font-family:var(--font-sans,system-ui,-apple-system,sans-serif);}",
      ".agext-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px;}",
      ".agext-sub{font-size:12.5px;color:var(--muted-foreground,#9aa0aa);line-height:1.45;}",
      ".agext-section-title{font-size:13px;font-weight:700;color:var(--muted-foreground,#9aa0aa);letter-spacing:.2px;margin:14px 2px 8px;display:flex;align-items:center;justify-content:space-between;}",
      ".agext-card{background:color-mix(in srgb,var(--card,#181920) 72%,transparent);border:1px solid var(--border,rgba(127,127,127,.22));border-radius:14px;padding:13px 14px;margin-bottom:10px;}",
      ".agext-row{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;}",
      ".agext-meta{min-width:0;flex:1;}",
      ".agext-title-line{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}",
      ".agext-name{font-size:14px;font-weight:700;color:var(--foreground,#f4f4f6);}",
      ".agext-ver{font-size:10.5px;padding:1px 6px;border-radius:6px;background:color-mix(in srgb,var(--foreground,#fff) 8%,transparent);color:var(--muted-foreground,#9aa0aa);font-family:ui-monospace,monospace;}",
      ".agext-badge{font-size:10.5px;padding:1px 7px;border-radius:999px;font-weight:600;}",
      ".agext-badge.on{background:color-mix(in srgb,var(--primary,#38bdf8) 18%,transparent);color:var(--primary,#38bdf8);}",
      ".agext-badge.off{background:color-mix(in srgb,var(--foreground,#fff) 7%,transparent);color:var(--muted-foreground,#9aa0aa);}",
      ".agext-badge.err{background:rgba(239,68,68,.16);color:#f87171;}",
      ".agext-desc{font-size:12px;color:var(--muted-foreground,#9aa0aa);line-height:1.45;margin-top:4px;}",
      ".agext-caps{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px;}",
      ".agext-cap{font-size:10px;padding:2px 7px;border-radius:999px;border:1px solid var(--border,rgba(127,127,127,.22));color:var(--muted-foreground,#9aa0aa);}",
      ".agext-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px;}",
      ".agext-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:6px 11px;border-radius:9px;border:1px solid var(--border,rgba(127,127,127,.26));background:color-mix(in srgb,var(--foreground,#fff) 5%,transparent);color:var(--foreground,#eee);font-size:12px;font-weight:600;cursor:pointer;font-family:inherit;}",
      ".agext-btn.primary{background:var(--primary,#38bdf8);border-color:var(--primary,#38bdf8);color:var(--primary-foreground,#fff);}",
      ".agext-btn.danger{border-color:rgba(239,68,68,.42);color:#f87171;background:rgba(239,68,68,.08);}",
      ".agext-switch{position:relative;display:inline-block;width:44px;height:24px;flex-shrink:0;cursor:pointer;margin-top:2px;}",
      ".agext-switch input{opacity:0;width:0;height:0;position:absolute;}",
      ".agext-slider{position:absolute;inset:0;border-radius:999px;background:color-mix(in srgb,var(--foreground,#fff) 18%,transparent);transition:background .16s ease;}",
      ".agext-slider::before{content:'';position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.35);transition:transform .16s ease;}",
      ".agext-switch input:checked + .agext-slider{background:var(--primary,#38bdf8);}",
      ".agext-switch input:checked + .agext-slider::before{transform:translateX(20px);}",
      ".agext-path{font-family:ui-monospace,monospace;font-size:11px;padding:7px 10px;border-radius:8px;background:color-mix(in srgb,var(--foreground,#fff) 5%,transparent);border:1px solid var(--border,rgba(127,127,127,.2));color:var(--muted-foreground,#9aa0aa);word-break:break-all;margin:6px 0 8px;}",
      ".agext-field{display:flex;flex-direction:column;gap:4px;margin-bottom:9px;}",
      ".agext-field label{font-size:11.5px;color:var(--muted-foreground,#9aa0aa);font-weight:600;}",
      ".agext-input,.agext-textarea{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:9px;border:1px solid var(--border,rgba(127,127,127,.26));background:var(--background,#121318);color:var(--foreground,#eee);font-size:12.5px;font-family:inherit;}",
      ".agext-textarea{font-family:ui-monospace,monospace;font-size:11.5px;line-height:1.45;min-height:130px;resize:vertical;}",
      ".agext-guide-pre{white-space:pre-wrap;word-break:break-word;font-family:ui-monospace,monospace;font-size:11.5px;line-height:1.5;max-height:340px;overflow-y:auto;padding:11px;border-radius:10px;background:var(--background,#101116);border:1px solid var(--border,rgba(127,127,127,.22));color:var(--foreground,#e6e8ee);margin-top:8px;}",
      ".agext-toast{font-size:12px;margin:0 2px 10px;padding:7px 10px;border-radius:9px;background:color-mix(in srgb,var(--primary,#38bdf8) 14%,transparent);color:var(--foreground,#eee);border:1px solid color-mix(in srgb,var(--primary,#38bdf8) 38%,transparent);}",
      ".agext-toast.err{background:rgba(239,68,68,.12);border-color:rgba(239,68,68,.38);color:#fca5a5;}",
      "html[data-agy-has-wallpaper=\"1\"] .agext-card{background:color-mix(in srgb,var(--foreground,#fff) 6%,transparent);border-color:color-mix(in srgb,var(--foreground,#fff) 14%,transparent);}",
      "html[data-agy-has-wallpaper=\"1\"] .agext-input,html[data-agy-has-wallpaper=\"1\"] .agext-textarea,html[data-agy-has-wallpaper=\"1\"] .agext-guide-pre{background:color-mix(in srgb,var(--background,#121318) 46%,transparent);border-color:color-mix(in srgb,var(--foreground,#fff) 16%,transparent);}"
    ].join("\n");
    (document.head || document.documentElement).appendChild(st);
  }

  function setStatus(msg, isErr) {
    uiState.statusMsg = msg || "";
    uiState.statusErr = !!isErr;
    rerenderSettingsIfOpen();
  }

  function copyText(txt, okMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () {
          setStatus(okMsg, false);
        }).catch(function () {
          fallbackCopy(txt, okMsg);
        });
        return;
      }
    } catch (_) {}
    fallbackCopy(txt, okMsg);
  }

  function fallbackCopy(txt, okMsg) {
    try {
      var ta = document.createElement("textarea");
      ta.value = txt;
      ta.style.cssText = "position:fixed;left:-9999px;top:-9999px";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setStatus(okMsg, false);
    } catch (_) {
      setStatus(T3("复制失败，请手动查看文件路径", "Не удалось скопировать", "Copy failed"), true);
    }
  }

  function displayName(p) {
    var l = getLang();
    if (l === "en" && p.nameEn) return p.nameEn;
    return p.name || p.id;
  }

  function displayDesc(p) {
    var l = getLang();
    if (l === "en" && p.descriptionEn) return p.descriptionEn;
    return p.description || "";
  }

  function renderPluginCard(p) {
    var statusCls = p.lastError ? "err" : (p.enabled ? "on" : "off");
    var statusText = p.lastError
      ? T3("运行异常", "", "Error")
      : (p.enabled ? T3("已启用", "", "Enabled") : T3("已关闭", "", "Disabled"));

    var capsHtml = "";
    if (p.capabilities && p.capabilities.length) {
      capsHtml = '<div class="agext-caps">' + p.capabilities.map(function (c) {
        return '<span class="agext-cap">' + esc(c) + "</span>";
      }).join("") + "</div>";
    }

    var actionsHtml = "";
    var btns = [];
    if (p.enabled && p.actions && p.actions.length) {
      for (var i = 0; i < p.actions.length; i++) {
        var act = p.actions[i];
        var lbl = (getLang() === "en" && act.labelEn) ? act.labelEn : act.label;
        btns.push('<button type="button" class="agext-btn" data-ext-action="' + esc(p.id) + '" data-ext-action-idx="' + i + '">' + esc(lbl) + "</button>");
      }
    }
    if (!p.builtin && p.folder) {
      if (uiState.confirmDeleteFolder === p.folder) {
        btns.push('<button type="button" class="agext-btn danger" data-ext-del-confirm="' + esc(p.folder) + '">' + esc(T3("确认删除", "Подтвердить удаление", "Confirm delete")) + "</button>");
        btns.push('<button type="button" class="agext-btn" data-ext-del-cancel="1">' + esc(T3("取消", "Отмена", "Cancel")) + "</button>");
      } else {
        btns.push('<button type="button" class="agext-btn danger" data-ext-del="' + esc(p.folder) + '">' + esc(T3("移除", "Удалить", "Remove")) + "</button>");
      }
    }
    if (btns.length) {
      actionsHtml = '<div class="agext-actions">' + btns.join("") + "</div>";
    }

    var errHtml = p.lastError
      ? '<div class="agext-desc" style="color:#f87171">' + esc(p.lastError) + "</div>"
      : "";

    return (
      '<div class="agext-card" data-ext-card="' + esc(p.id) + '">' +
        '<div class="agext-row">' +
          '<div class="agext-meta">' +
            '<div class="agext-title-line">' +
              '<span>' + esc(p.icon || "🧩") + "</span>" +
              '<span class="agext-name">' + esc(displayName(p)) + "</span>" +
              '<span class="agext-ver">v' + esc(p.version) + "</span>" +
              '<span class="agext-badge ' + statusCls + '">' + esc(statusText) + "</span>" +
            "</div>" +
            '<div class="agext-desc">' + esc(displayDesc(p)) + "</div>" +
            errHtml +
            capsHtml +
          "</div>" +
          '<label class="agext-switch" aria-label="' + esc(displayName(p)) + '">' +
            '<input type="checkbox" data-ext-toggle="' + esc(p.id) + '"' + (p.enabled ? " checked" : "") + " />" +
            '<span class="agext-slider"></span>' +
          "</label>" +
        "</div>" +
        actionsHtml +
      "</div>"
    );
  }

  function renderSettings(el) {
    if (!el) return;
    injectUiCss();
    var all = list();
    var builtins = all.filter(function (x) { return x.builtin; });
    var externals = all.filter(function (x) { return !x.builtin; });
    var activeCount = all.filter(function (x) { return x.enabled; }).length;
    var b = nativeBridge();
    var extDir = b ? b.getExtensionsDir() : "$HOME/extensions";
    var guidePath = b && typeof b.getGuidePath === "function" ? b.getGuidePath() : (extDir + "/PLUGIN_DEV_GUIDE.md");

    if (!uiState.draftJs) {
      uiState.draftJs = defaultStarterJs(uiState.draftId, uiState.draftName, uiState.draftDesc);
    }

    var html = '<div class="agext-wrap" data-agy-no-translate="">';
    html += '<div class="agext-head">' +
      '<div class="agext-sub">' + esc(T3(
        "管理应用内置与本地前端界面拓展（独立于 AI 技能与 MCP 工具）。关闭后立即卸载 DOM 与定时任务，不占后台资源。",
        "Управление встроенными и пользовательскими расширениями интерфейса (отдельно от навыков и MCP).",
        "Manage built-in and local UI extensions (separate from Skills & MCP). Disabling cleanly unmounts DOM and timers."
      )) + "</div>" +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        '<button type="button" class="agext-btn" data-ext-rescan="1">' + esc(T3("刷新扫描", "Обновить", "Rescan")) + "</button>" +
        '<button type="button" class="agext-btn primary" data-ext-toggle-create="1">' + esc(uiState.showCreate ? T3("收起表单", "Скрыть", "Hide form") : T3("+ 新建 / 导入拓展", "+ Создать / Импорт", "+ New / Import")) + "</button>" +
      "</div>" +
    "</div>";

    if (uiState.statusMsg) {
      html += '<div class="agext-toast' + (uiState.statusErr ? " err" : "") + '">' + esc(uiState.statusMsg) + "</div>";
    }

    if (uiState.showCreate) {
      html += '<div class="agext-card">' +
        '<div class="agext-name" style="margin-bottom:8px">' + esc(T3("新建或导入本地前端拓展", "Создать или импортировать расширение", "Create or import local UI extension")) + "</div>" +
        '<div class="agext-actions" style="margin-top:0;margin-bottom:10px">' +
          '<label class="agext-btn" style="cursor:pointer">' + esc(T3("从手机导入 .js 文件", "Импорт .js файла", "Import .js file")) +
            '<input type="file" accept=".js,.mjs,.txt" data-ext-file-import="1" style="display:none" />' +
          "</label>" +
          '<button type="button" class="agext-btn" data-ext-fill-tpl="1">' + esc(T3("重置为示例模板", "Сбросить шаблон", "Reset template")) + "</button>" +
        "</div>" +
        '<div class="agext-field"><label>ID (a-z0-9-_)</label><input class="agext-input" data-ext-f="draftId" value="' + esc(uiState.draftId) + '" /></div>' +
        '<div class="agext-field"><label>' + esc(T3("名称", "Название", "Name")) + '</label><input class="agext-input" data-ext-f="draftName" value="' + esc(uiState.draftName) + '" /></div>' +
        '<div class="agext-field"><label>' + esc(T3("简介", "Описание", "Description")) + '</label><input class="agext-input" data-ext-f="draftDesc" value="' + esc(uiState.draftDesc) + '" /></div>' +
        '<div class="agext-field"><label>index.js</label><textarea class="agext-textarea" data-ext-f="draftJs">' + esc(uiState.draftJs) + "</textarea></div>" +
        '<div class="agext-field"><label>style.css (' + esc(T3("可选", "опционально", "optional")) + ')</label><textarea class="agext-textarea" style="min-height:64px" data-ext-f="draftCss">' + esc(uiState.draftCss) + "</textarea></div>" +
        '<div class="agext-actions">' +
          '<button type="button" class="agext-btn primary" data-ext-install="1">' + esc(T3("安装并启用", "Установить и включить", "Install & enable")) + "</button>" +
        "</div>" +
      "</div>";
    }

    html += '<div class="agext-section-title"><span>' + esc(T3("内置拓展插件", "Встроенные расширения", "Built-in Extensions")) + " (" + builtins.length + ")</span>" +
      '<span>' + esc(T3("运行中 ", "Активно: ", "Active: ")) + activeCount + "/" + all.length + "</span></div>";
    for (var i = 0; i < builtins.length; i++) {
      html += renderPluginCard(builtins[i]);
    }

    html += '<div class="agext-section-title"><span>' + esc(T3("第三方本地拓展", "Сторонние расширения", "Local User Extensions")) + " (" + externals.length + ")</span></div>";
    if (!externals.length) {
      html += '<div class="agext-card">' +
        '<div class="agext-desc" style="margin-top:0">' + esc(T3(
          "还没有安装第三方前端拓展。你可以点击上方「+ 新建 / 导入拓展」，或将符合 manifest.json 规范的插件目录放入下方路径后点「刷新扫描」。",
          "Сторонних расширений пока нет. Добавьте папку с manifest.json в каталог ниже и нажмите «Обновить».",
          "No third-party UI extensions yet. Use '+ New / Import' above or place a folder with manifest.json in the directory below and tap Rescan."
        )) + "</div>" +
        '<div class="agext-path">' + esc(extDir) + "</div>" +
        '<div class="agext-actions">' +
          '<button type="button" class="agext-btn" data-ext-copy-dir="' + esc(extDir) + '">' + esc(T3("复制拓展目录路径", "Копировать путь", "Copy directory path")) + "</button>" +
        "</div>" +
      "</div>";
    } else {
      for (var j = 0; j < externals.length; j++) {
        html += renderPluginCard(externals[j]);
      }
      html += '<div class="agext-path">' + esc(extDir) + "</div>";
    }

    /* Pre-made Developer & Adaptation Guide Card */
    html += '<div class="agext-section-title"><span>' + esc(T3("预制开发与适配指南", "Руководство разработчика", "Developer & Adaptation Guide")) + "</span></div>";
    html += '<div class="agext-card">' +
      '<div class="agext-name">' + esc(T3("拓展开发流程与 Android 适配规范", "Разработка и адаптация расширений", "Extension Development & Android Adaptation Guide")) + "</div>" +
      '<div class="agext-desc">' + esc(T3(
        "内置预制文档，包含目录规范、manifest.json、window.AgyExtensions 生命周期接口、事件总线、宿主主题变量以及桌面插件移植 Android 的避坑清单。也可以直接让 AI 读取下面路径帮你开发新拓展。",
        "Готовая инструкция по созданию и адаптации расширений: manifest.json, SDK window.AgyExtensions, шина событий и чек-лист для Android.",
        "Pre-bundled guide covering folder layout, manifest.json, window.AgyExtensions lifecycle API, event bus, theme variables, and desktop-to-Android porting checklist."
      )) + "</div>" +
      '<div class="agext-path">' + esc(guidePath) + "</div>" +
      '<div class="agext-actions">' +
        '<button type="button" class="agext-btn primary" data-ext-toggle-guide="1">' + esc(uiState.showGuide ? T3("收起文档预览", "Скрыть", "Hide guide") : T3("展开阅读指南", "Открыть руководство", "Read guide")) + "</button>" +
        '<button type="button" class="agext-btn" data-ext-copy-guide="1">' + esc(T3("复制指南全文", "Копировать всё", "Copy full guide")) + "</button>" +
        '<button type="button" class="agext-btn" data-ext-copy-dir="' + esc(guidePath) + '">' + esc(T3("复制文档路径", "Копировать путь", "Copy path")) + "</button>" +
      "</div>" +
      (uiState.showGuide ? '<pre class="agext-guide-pre" id="agext-guide-preview">' + esc(cachedGuideText || T3("正在加载指南…", "Загрузка…", "Loading guide…")) + "</pre>" : "") +
    "</div>";

    html += "</div>";
    el.innerHTML = html;

    if (uiState.showGuide && !cachedGuideText) {
      loadGuideText(function (txt) {
        var pre = el.querySelector("#agext-guide-preview");
        if (pre) pre.textContent = txt;
      });
    }

    bindSettingsEvents(el);
  }

  function bindSettingsEvents(el) {
    el.querySelectorAll("[data-ext-toggle]").forEach(function (inp) {
      inp.addEventListener("change", function () {
        var id = inp.getAttribute("data-ext-toggle");
        setEnabled(id, inp.checked);
      });
    });

    el.querySelectorAll("[data-ext-action]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-ext-action");
        var idx = Number(btn.getAttribute("data-ext-action-idx"));
        var entry = registry[id];
        if (entry && entry.actions && entry.actions[idx] && typeof entry.actions[idx].run === "function") {
          try { entry.actions[idx].run(entry.ctx); } catch (e) { setStatus(String(e), true); }
        }
      });
    });

    var rescanBtn = el.querySelector("[data-ext-rescan]");
    if (rescanBtn) {
      rescanBtn.addEventListener("click", function () {
        var items = reloadExternal(true);
        setStatus(T3("扫描完成，发现 " + items.length + " 个本地第三方拓展", "Найдено расширений: " + items.length, "Scan complete: " + items.length + " local extension(s)"), false);
      });
    }

    var toggleCreate = el.querySelector("[data-ext-toggle-create]");
    if (toggleCreate) {
      toggleCreate.addEventListener("click", function () {
        uiState.showCreate = !uiState.showCreate;
        renderSettings(el);
      });
    }

    el.querySelectorAll("[data-ext-f]").forEach(function (field) {
      field.addEventListener("input", function () {
        var k = field.getAttribute("data-ext-f");
        uiState[k] = field.value;
      });
    });

    var fileInp = el.querySelector("[data-ext-file-import]");
    if (fileInp) {
      fileInp.addEventListener("change", function () {
        var f = fileInp.files && fileInp.files[0];
        if (!f) return;
        var reader = new FileReader();
        reader.onload = function () {
          uiState.draftJs = String(reader.result || "");
          var stem = String(f.name || "ext").replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
          if (stem.length >= 2) {
            uiState.draftId = stem.slice(0, 48);
            uiState.draftName = stem;
          }
          setStatus(T3("已读取文件：" + f.name + "，确认信息后点击「安装并启用」", "Файл загружен: " + f.name, "Loaded file: " + f.name), false);
        };
        reader.readAsText(f);
      });
    }

    var fillTpl = el.querySelector("[data-ext-fill-tpl]");
    if (fillTpl) {
      fillTpl.addEventListener("click", function () {
        uiState.draftJs = defaultStarterJs(uiState.draftId, uiState.draftName, uiState.draftDesc);
        renderSettings(el);
      });
    }

    var installBtn = el.querySelector("[data-ext-install]");
    if (installBtn) {
      installBtn.addEventListener("click", function () {
        var b = nativeBridge();
        if (!b || typeof b.installInline !== "function") {
          setStatus(T3("当前环境未挂载原生文件桥，无法写入本地目录", "Нативный мост недоступен", "Native bridge unavailable"), true);
          return;
        }
        try {
          var raw = b.installInline(uiState.draftId, uiState.draftName, uiState.draftVersion || "1.0.0", uiState.draftDesc, uiState.draftJs, uiState.draftCss);
          var res = JSON.parse(raw || "{}");
          if (res.ok) {
            enabledMap[res.id] = true;
            saveEnabledMap();
            uiState.showCreate = false;
            reloadExternal(true);
            setStatus(T3("已安装并启用拓展：" + res.id, "Установлено расширение: " + res.id, "Installed & enabled: " + res.id), false);
          } else {
            setStatus(res.error || T3("安装失败", "Ошибка установки", "Install failed"), true);
          }
        } catch (e) {
          setStatus(String(e), true);
        }
      });
    }

    el.querySelectorAll("[data-ext-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        uiState.confirmDeleteFolder = btn.getAttribute("data-ext-del") || "";
        renderSettings(el);
      });
    });

    var delCancel = el.querySelector("[data-ext-del-cancel]");
    if (delCancel) {
      delCancel.addEventListener("click", function () {
        uiState.confirmDeleteFolder = "";
        renderSettings(el);
      });
    }

    el.querySelectorAll("[data-ext-del-confirm]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var folder = btn.getAttribute("data-ext-del-confirm") || "";
        var b = nativeBridge();
        uiState.confirmDeleteFolder = "";
        if (b && typeof b.removeExternal === "function" && b.removeExternal(folder)) {
          reloadExternal(false);
          setStatus(T3("已移除拓展：" + folder, "Удалено: " + folder, "Removed: " + folder), false);
        } else {
          setStatus(T3("移除失败：" + folder, "Не удалось удалить: " + folder, "Failed to remove: " + folder), true);
        }
      });
    });

    var toggleGuide = el.querySelector("[data-ext-toggle-guide]");
    if (toggleGuide) {
      toggleGuide.addEventListener("click", function () {
        uiState.showGuide = !uiState.showGuide;
        renderSettings(el);
      });
    }

    var copyGuideBtn = el.querySelector("[data-ext-copy-guide]");
    if (copyGuideBtn) {
      copyGuideBtn.addEventListener("click", function () {
        loadGuideText(function (txt) {
          copyText(txt, T3("已复制开发与适配指南全文到剪贴板", "Руководство скопировано", "Copied developer guide"));
        });
      });
    }

    el.querySelectorAll("[data-ext-copy-dir]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var path = btn.getAttribute("data-ext-copy-dir") || "";
        copyText(path, T3("已复制路径：" + path, "Путь скопирован", "Copied path"));
      });
    });
  }

  function rerenderSettingsIfOpen() {
    if (mountedSettingsEl && mountedSettingsEl.isConnected) {
      renderSettings(mountedSettingsEl);
    }
  }

  /* ============================== Export & Boot ============================== */
  window.AgyExtensions = {
    version: "1.0.0",
    register: register,
    isEnabled: isEnabled,
    setEnabled: setEnabled,
    getConfig: getConfig,
    setConfig: setConfig,
    list: list,
    get: get,
    on: on,
    emit: emit,
    reloadExternal: reloadExternal
  };

  window.__agyExtensionsMount = function (el) {
    if (!el) return;
    mountedSettingsEl = el;
    reloadExternal(false);
    renderSettings(el);
  };

  window.addEventListener("agy-language-changed", rerenderSettingsIfOpen);

  function boot() {
    emit("agy:extensions-ready", { version: "1.0.0" });
    setTimeout(function () {
      reloadExternal(false);
    }, 120);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
