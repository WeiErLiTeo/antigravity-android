/* Antigravity RU — Settings › Providers.
 * Lets the user add third-party model connections (Claude-, OpenAI- or
 * Gemini-compatible), paste a base URL + API key, and load the provider's
 * model list. Configs are stored by the native AgyProviders bridge (the core's
 * LLM-gateway launcher reads them). Model listing is done natively so provider
 * CORS never blocks it. Wiring selected models into the core runs as the next
 * step; this page configures and validates connections. */
(function () {
  "use strict";
  if (window.__agyProvidersReady) return;
  window.__agyProvidersReady = true;

  function lang() { try { return window.__agyI18n ? window.__agyI18n.getLanguage() : "en"; } catch (e) { return "en"; } }
  function T(r, e) {
    var l = lang();
    if (l === "ru") return r;
    if (l === "zh" && window.__agyZhTranslate) return window.__agyZhTranslate(r) || window.__agyZhTranslate(e) || e;
    return e;
  }
  function T3(zh, ru, en) {
    var l = lang();
    if (l === "zh") return zh;
    if (l === "ru") return ru;
    return en;
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  // A capability toggle chip for a selected model (images / tools / reasoning).
  function capChip(kind, m, on, label, title) {
    return '<label class="agy-pv-cap' + (on ? " on" : "") + '" title="' + esc(title) + '">' +
      '<input type="checkbox" data-cap="' + kind + '" data-capm="' + esc(m) + '"' + (on ? " checked" : "") + "> " + esc(label) + "</label>";
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  var TYPES = [
    { id: "openai", ru: "OpenAI-совместимый", en: "OpenAI-compatible", base: "https://api.openai.com/v1", hru: "OpenAI, DeepSeek, Groq, xAI, Mistral, OpenRouter, локальные серверы.", hen: "OpenAI, DeepSeek, Groq, xAI, Mistral, OpenRouter, local servers." },
    { id: "anthropic", ru: "Claude-совместимый (Anthropic)", en: "Claude-compatible (Anthropic)", base: "https://api.anthropic.com", hru: "Anthropic и прокси с форматом Messages API.", hen: "Anthropic and proxies speaking the Messages API." },
    { id: "gemini", ru: "Gemini-совместимый", en: "Gemini-compatible", base: "https://generativelanguage.googleapis.com/v1beta", hru: "Google AI Studio и прокси с generateContent.", hen: "Google AI Studio and generateContent proxies." }
  ];
  function typeOf(id) { return TYPES.filter(function (t) { return t.id === id; })[0] || TYPES[0]; }

  var bridge = window.AgyProviders && typeof window.AgyProviders.save === "function" ? window.AgyProviders : null;

  var RELAY_ID = "__agy_relay__", RELAY_PREFIX = "__agyr__", RELAY_URL = "http://127.0.0.1:48159/v1";
  function isRelayConn(c) { return !!(c && c.id === RELAY_ID); }
  function encodeRouteKey(connId, modelId) { return RELAY_PREFIX + String(connId || "default") + "__" + String(modelId || ""); }
  function decodeRouteKey(key) {
    var s = String(key || "");
    if (s.indexOf(RELAY_PREFIX) !== 0) return null;
    var sep = s.indexOf("__", RELAY_PREFIX.length);
    if (sep <= RELAY_PREFIX.length) return null;
    return { connId: s.slice(RELAY_PREFIX.length, sep), model: s.slice(sep + 2) };
  }
  window.__agyDisplayModelName = function (label) {
    var d = decodeRouteKey(label);
    return d ? d.model : String(label == null ? "" : label);
  };
  function withRelaySynced(cfg) {
    var copy = JSON.parse(JSON.stringify(cfg || { connections: [] }));
    var userConns = (copy.connections || []).filter(function (c) { return !isRelayConn(c); });
    var seenRk = {}, relaySel = [];
    userConns.forEach(function (c) {
      (c.selected || []).forEach(function (m) {
        if (!m) return;
        var rk = encodeRouteKey(c.id, m);
        if (!seenRk[rk]) {
          seenRk[rk] = 1;
          relaySel.push(rk);
        }
      });
    });
    if (relaySel.length) {
      userConns.unshift({
        id: RELAY_ID,
        name: "AGY Relay (Internal)",
        type: "openai",
        baseUrl: RELAY_URL,
        apiKey: "agy-relay",
        selected: relaySel,
        models: [],
        modelMeta: {}
      });
    }
    copy.connections = userConns;
    return copy;
  }
  function persistConfig(cfg) {
    var json = JSON.stringify(withRelaySynced(cfg));
    try { if (bridge) bridge.save(json); else localStorage.setItem("agyProviders", json); } catch (e) {}
  }

  var state = { connections: [] };
  function load() {
    var raw = "";
    try { raw = bridge ? bridge.load() : (localStorage.getItem("agyProviders") || ""); } catch (e) {}
    if (raw) { try { state = JSON.parse(raw); } catch (e) { state = { connections: [] }; } }
    if (!state.connections) state.connections = [];
    state.connections = state.connections.filter(function (c) { return !isRelayConn(c); });
  }
  function save() {
    state.connections = (state.connections || []).filter(function (c) { return !isRelayConn(c); });
    persistConfig(state);
  }

  /* Restart the core so it re-reads the provider env (switch standard<->providers
     mode, or pick up a changed connection) — no manual Force Stop needed. */
  var restarting = false, restartTimer = 0;
  function applyRestart() {
    if (restarting) return;
    try { if (bridge && typeof bridge.restartCore === "function") bridge.restartCore(); } catch (e) {}
    restarting = true;
    clearTimeout(restartTimer);
    restartTimer = setTimeout(function () { restarting = false; if (root && root.isConnected) render(); }, 15000);
  }

  /* ---- global reader used by the model selector (main.js / cCb) ----
     Builds the provider-model map straight from storage, so it works no matter
     whether this settings page has been mounted yet. Each selected model turns
     into a BYOM custom-model entry {modelId, modelName}; cKa in main.js maps
     that into a selectable option, and the request resolves "gemini-api:/models/<id>"
     through the local gateway. Cached; the page calls __agyRefreshProviderModels
     on any change to invalidate the cache and re-render the selector. */
  function readPersisted() {
    var raw = "";
    try { raw = bridge ? bridge.load() : (localStorage.getItem("agyProviders") || ""); } catch (e) {}
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  }
  // Specs for the selector: one per selected model, carrying the per-connection
  // capabilities and token budget set on the Providers page. main.js turns each
  // into a full BYOM ModelInfo. Capabilities live here, NOT in the selector.
  var __agySpecCache = null;
  function buildSpecs() {
    var cfg = readPersisted(), out = [], seen = {};
    if (!(cfg && cfg.useProviders && cfg.connections)) return out;
    cfg.connections.forEach(function (c) {
      if (isRelayConn(c)) return;
      var meta = c.modelMeta || {};
      var pType = c.type || "openai";
      var pName = c.name || (pType === "openai" ? "OpenAI-compatible" : pType === "anthropic" ? "Claude (Anthropic)" : "Gemini-compatible");
      (c.selected || []).forEach(function (m) {
        if (!m) return;
        var rk = encodeRouteKey(c.id, m);
        if (seen[rk]) return;
        seen[rk] = 1;
        var md = effectiveInfo(c, m, meta[m]);
        out.push({
          label: rk, modelName: rk, displayLabel: m,
          connId: c.id,
          provider: pName,
          providerName: pName,
          providerType: pType,
          maxTokens: md.ctx && md.ctx > 0 ? md.ctx : 200000,
          images: md.images !== false, tools: md.tools !== false, thinking: md.thinking !== false,
          efforts: Array.isArray(md.efforts) && md.efforts.length ? md.efforts.slice() : null,
          effort: typeof md.effort === "string" && md.effort ? md.effort : null,
          ctxOut: Number(md.reportedMaxOutput) > 0 ? Number(md.reportedMaxOutput) : null
        });
      });
    });
    return out;
  }
  window.__agyProviderSpecs = function () {
    if (__agySpecCache !== null) return __agySpecCache;
    var s = buildSpecs();
    // Cache only a non-empty result, so the selector self-heals on its next
    // render once a provider is configured.
    if (s.length) __agySpecCache = s;
    return s;
  };
  window.__agyGetProviderName = function (label) {
    if (!label) return "";
    var specs = window.__agyProviderSpecs ? window.__agyProviderSpecs() : [];
    for (var i = 0; i < specs.length; i++) {
      if (specs[i].label === label || specs[i].displayLabel === label) return specs[i].provider || specs[i].providerName || "";
    }
    var dec = decodeRouteKey(label);
    var targetConnId = dec ? dec.connId : null;
    var targetModel = dec ? dec.model : label;
    var cfg = readPersisted();
    if (cfg && cfg.connections) {
      for (var ci = 0; ci < cfg.connections.length; ci++) {
        var conn = cfg.connections[ci];
        if (isRelayConn(conn)) continue;
        if (targetConnId && conn.id !== targetConnId) continue;
        if (conn.selected && conn.selected.indexOf(targetModel) >= 0) {
          var t = conn.type || "openai";
          return conn.name || (t === "openai" ? "OpenAI-compatible" : t === "anthropic" ? "Claude (Anthropic)" : "Gemini-compatible");
        }
      }
    }
    return "Custom";
  };
  // The core's gateway discovery returns the same provider models as native
  // options. Suppress exact duplicates only in this selector; keep all other
  // server-provided models and the original model/usage UI untouched.
  window.__agyFilterProviderDuplicates = function (status) {
    if (!status || !status.cascadeModelConfigData) return status;
    var specs = window.__agyProviderSpecs ? window.__agyProviderSpecs() : [];
    if (!specs.length) return status;
    var ids = new Set();
    specs.forEach(function (it) {
      if (it.label) ids.add(it.label);
      if (it.displayLabel) ids.add(it.displayLabel);
    });
    var data = status.cascadeModelConfigData;
    return Object.assign({}, status, { cascadeModelConfigData: Object.assign({}, data, {
      clientModelConfigs: (data.clientModelConfigs || []).filter(function (m) {
        if (!m) return false;
        if (ids.has(m.label) || ids.has(m.modelId)) return false;
        var disp = window.__agyDisplayModelName ? window.__agyDisplayModelName(m.label) : m.label;
        return !ids.has(disp) && !decodeRouteKey(m.label);
      })
    }) });
  };
  window.__agySetCustomEffort = function (modelId, effort) {
    var cfg = readPersisted();
    if (!cfg || !cfg.connections) return;
    var dec = decodeRouteKey(modelId);
    var targetConnId = dec ? dec.connId : null;
    var targetModel = dec ? dec.model : modelId;
    var changed = false;
    cfg.connections.forEach(function (c) {
      if (isRelayConn(c)) return;
      if (targetConnId && c.id !== targetConnId) return;
      if ((c.selected || []).indexOf(targetModel) < 0) return;
      c.modelMeta = c.modelMeta || {};
      c.modelMeta[targetModel] = c.modelMeta[targetModel] || {};
      if (effort) c.modelMeta[targetModel].effort = effort;
      else delete c.modelMeta[targetModel].effort;
      changed = true;
    });
    if (!changed) return;
    persistConfig(cfg);
    window.__agyRefreshProviderModels();
  };
  window.__agyRefreshProviderModels = function () {
    __agySpecCache = null;
    try { if (window.__agyBump) window.__agyBump(function (x) { return (x || 0) + 1; }); } catch (e) {}
  };

  var root = null, editing = null, fetchTimer = 0, fetchJob = null, fetchMsg = "", typeOpen = false;
  var fetchListType = null, fetchFallbackTried = false;

  /* ---- sync selected provider models into the model selector (BYOM) ---- */
  function desiredModels() {
    var out = [], seen = {};
    if (!state.useProviders) return out;
    state.connections.forEach(function (c) {
      if (isRelayConn(c)) return;
      (c.selected || []).forEach(function (m) {
        if (!m) return;
        var rk = encodeRouteKey(c.id, m);
        if (seen[rk]) return;
        seen[rk] = 1;
        out.push({ label: rk, modelName: rk, displayLabel: m });
      });
    });
    return out;
  }
  function syncModels() {
    if (window.__agyRefreshProviderModels) window.__agyRefreshProviderModels();
  }

  /* ---------------------------------------------------------- model listing
   * Returns {ids, meta}. meta[id] = {ctx, images, tools, thinking} inferred from
   * whatever the provider's /models endpoint reports (context window, modalities,
   * supported parameters). The user never types any of this; unknown fields fall
   * back to generous defaults so the model still works. */
  function arrHas(a, k) { return Array.isArray(a) && a.indexOf(k) >= 0; }
  // Documented capability snapshot: applies only to official Xiaomi endpoints
  // and exact model IDs. /v1/models currently does not return these fields.
  function officialModelInfo(base, id) {
    var host = "";
    try { host = new URL(base).hostname.toLowerCase(); } catch (e) { return null; }
    if (!(host === "xiaomimimo.com" || host.endsWith(".xiaomimimo.com"))) return null;
    if (["mimo-v2.6-pro", "mimo-v2.6-flash", "mimo-v2.6-pro-ultraspeed"].indexOf(id) < 0) return null;
    return { ctx: 1048576, maxOutput: 131072, inputModes: ["text", "image", "audio", "video"],
      reasoning: true, tools: true, source: "xiaomi-docs", verified: "2026-10-29" };
  }
  function effectiveInfo(connection, id, stored) {
    var md = Object.assign({}, stored || {});
    var official = officialModelInfo(connection.baseUrl || typeOf(connection.type).base, id);
    if (!official) return md;
    // Upgrade old saved entries in memory without overwriting the user's choices.
    if (!Array.isArray(md.inputModes)) md.inputModes = official.inputModes.slice();
    if (!(Number(md.reportedCtx) > 0)) md.reportedCtx = official.ctx;
    if (md.reasoningReported == null) md.reasoningReported = official.reasoning;
    if (md.toolsReported == null) md.toolsReported = official.tools;
    if (!(Number(md.ctx) > 0)) md.ctx = official.ctx;
    if (!md.factsSource) { md.factsSource = official.source; md.factsVerified = official.verified; }
    return md;
  }
  function parseModels(type, body, baseUrl) {
    try {
      var o = JSON.parse(body), ids = [], meta = {};
      function normList(v) {
        if (!Array.isArray(v)) return null;
        var seen = {}, res = [];
        v.forEach(function (x) {
          var s = String(x == null ? "" : x).trim().toLowerCase();
          if (!s || seen[s]) return;
          seen[s] = 1;
          res.push(s);
        });
        return res.length ? res : null;
      }
      function extractEfforts(m) {
        if (!m || typeof m !== "object") return null;
        var raw = m.efforts || m.supported_efforts || m.reasoning_efforts ||
          m.reasoning_effort_levels || m.supported_reasoning_levels || m.reasoning_levels ||
          m.thinking_levels || m.effort_levels || m.supported_effort_levels ||
          m.thinking_efforts || m.supported_thinking_levels;
        if (!raw && Array.isArray(m.reasoning_effort)) raw = m.reasoning_effort;
        if (!raw && m.reasoning_effort && typeof m.reasoning_effort === "object") {
          raw = m.reasoning_effort.enum || m.reasoning_effort.options || m.reasoning_effort.values || m.reasoning_effort.supported;
        }
        if (!raw && m.capabilities && typeof m.capabilities === "object") {
          raw = m.capabilities.efforts || m.capabilities.reasoning_efforts || m.capabilities.supported_efforts ||
            m.capabilities.reasoning_levels || m.capabilities.supported_reasoning_levels ||
            m.capabilities.thinking_levels || m.capabilities.effort_levels;
        }
        if (!raw && m.thinking && typeof m.thinking === "object") {
          raw = m.thinking.efforts || m.thinking.levels || m.thinking.supported_levels;
        }
        if (!raw && m.reasoning && typeof m.reasoning === "object") {
          raw = m.reasoning.efforts || m.reasoning.levels || m.reasoning.supported_levels;
        }
        if (!raw && m.parameters && m.parameters.reasoning_effort && typeof m.parameters.reasoning_effort === "object") {
          raw = m.parameters.reasoning_effort.enum || m.parameters.reasoning_effort.options || m.parameters.reasoning_effort.values || m.parameters.reasoning_effort;
        }
        return normList(raw);
      }
      function put(id, ctx, images, tools, thinking, inputModes, knownReasoning, knownTools, efforts, maxOutput, supportsEffortParam) {
        id = id && String(id); if (!id) return;
        var official = officialModelInfo(baseUrl, id);
        var modes = Array.isArray(inputModes) && inputModes.length ? inputModes.slice() : null;
        var apiCtx = Number(ctx) > 0 ? Number(ctx) : 0;
        if (!modes && official) modes = official.inputModes.slice();
        var reportedCtx = apiCtx || (official ? official.ctx : 0);
        var reason = typeof knownReasoning === "boolean" ? knownReasoning : (official ? official.reasoning : null);
        var functions = typeof knownTools === "boolean" ? knownTools : (official ? official.tools : null);
        var outMax = Number(maxOutput) > 0 ? Number(maxOutput) : (official ? official.maxOutput : null);
        ids.push(id);
        meta[id] = { ctx: reportedCtx, images: modes ? modes.indexOf("image") >= 0 : images !== false,
          tools: functions === null ? tools !== false : functions, thinking: reason === null ? thinking !== false : reason,
          inputModes: modes, reportedCtx: reportedCtx || null, reasoningReported: reason, toolsReported: functions,
          reportedMaxOutput: outMax,
          efforts: Array.isArray(efforts) && efforts.length ? efforts.slice() : null,
          supportsEffortParam: !!supportsEffortParam,
          factsSource: official ? "xiaomi-docs" : (modes || apiCtx || reason !== null || functions !== null || (efforts && efforts.length) ? "provider-api" : null),
          factsVerified: official ? official.verified : null };
      }
      if (type === "gemini") {
        (o.models || []).forEach(function (m) {
          var id = String(m.name || "").replace(/^models\//, "");
          var caps = extractEfforts(m);
          put(id, m.inputTokenLimit || 0, true, true, true, null, null, null, caps, m.outputTokenLimit || 0, !!(caps && caps.length));
        });
      } else {
        (o.data || o.models || []).forEach(function (m) {
          if (typeof m === "string") { put(m, 0, true, true, true); return; }
          var arch = m.architecture || {};
          var rawMod = arch.input_modalities || m.input_modalities || arch.modality || [];
          var inMod = Array.isArray(rawMod) ? rawMod.slice() : (typeof rawMod === "string" && rawMod ? rawMod.split(/[+,>\s]+/).filter(Boolean) : null);
          var provList = Array.isArray(m.providers) ? m.providers : [];
          var hasVision = inMod ? inMod.indexOf("image") >= 0 : null;
          if (hasVision === null && provList.length) {
            hasVision = provList.some(function (p) { return p && p.vision === true; });
            if (hasVision) inMod = ["text", "image"];
          }
          var sp = Array.isArray(m.supported_parameters) ? m.supported_parameters : null;
          var knownTools = sp ? arrHas(sp, "tools") : null;
          if (knownTools === null && provList.some(function (p) { return p && typeof p.tools === "boolean"; })) {
            knownTools = provList.some(function (p) { return p && p.tools === true; });
          } else if (knownTools === null && m.capabilities && typeof m.capabilities.tools === "boolean") {
            knownTools = m.capabilities.tools;
          }
          var supportsEffortParam = sp ? (arrHas(sp, "reasoning_effort") || arrHas(sp, "reasoning") || arrHas(sp, "thinking")) : false;
          var knownReasoning = sp ? (arrHas(sp, "reasoning") || arrHas(sp, "include_reasoning") || arrHas(sp, "reasoning_effort") || arrHas(sp, "thinking")) : null;
          if (knownReasoning === null && provList.some(function (p) { return p && typeof p.reasoning === "boolean"; })) {
            knownReasoning = provList.some(function (p) { return p && p.reasoning === true; });
          } else if (knownReasoning === null && m.capabilities && typeof m.capabilities.reasoning === "boolean") {
            knownReasoning = m.capabilities.reasoning;
          }
          var ctx = m.context_length || m.context_window || m.max_context_length || (m.top_provider && m.top_provider.context_length) || 0;
          var maxOut = m.max_output_tokens || (m.top_provider && m.top_provider.max_completion_tokens) || 0;
          var efforts = extractEfforts(m);
          var images = hasVision === null ? true : hasVision;
          var tools = knownTools === null ? true : knownTools;
          var thinking = knownReasoning === null ? true : knownReasoning;
          put(m.id, ctx, images, tools, thinking, inMod && inMod.length ? inMod : null, knownReasoning, knownTools, efforts, maxOut, supportsEffortParam || !!(efforts && efforts.length));
        });
      }
      return { ids: ids, meta: meta };
    } catch (e) { return null; }
  }
  function normBase(base, type) {
    base = String(base || "").trim().replace(/\/+$/, "");
    // Anthropic-style bases are the API root (native/direct code appends /v1/…),
    // so a pasted trailing "/v1" would double up — strip it.
    if (type === "anthropic") base = base.replace(/\/v1$/, "");
    return base;
  }
  function cleanBody(b) {
    return String(b || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 200);
  }
  // Fallback for providers that implement the chat API but no model list
  // (e.g. MiMo's Anthropic-compatible endpoint returns 404 for /v1/models).
  // Try the OpenAI-style catalog on the same host (/v1/models), which such
  // providers usually do expose; manual model entry covers the rest.
  function tryFallback(conn) {
    if (fetchFallbackTried) return false;
    fetchFallbackTried = true;
    var base = normBase(conn.baseUrl || "", conn.type), fb;
    try {
      var u = new URL(base);
      if (!u.pathname || u.pathname === "/") return false;
      fb = u.origin + "/v1";
    } catch (e) { return false; }
    if (fb === base) return false;
    fetchMsg = T("Список моделей для этого API недоступен — пробую каталог того же сервера…",
                 "No model list for this API — trying the same server's catalog…");
    render();
    startFetch(conn, "openai", fb);
    return true;
  }
  function loadModels(conn) {
    fetchMsg = T("Загрузка списка моделей…", "Loading models…");
    render();
    fetchFallbackTried = false;
    startFetch(conn, conn.type, normBase(conn.baseUrl || typeOf(conn.type).base, conn.type));
  }
  function startFetch(conn, listType, base) {
    fetchListType = listType;
    if (bridge && typeof bridge.fetchModels === "function") {
      var id;
      try { id = bridge.fetchModels(listType, base, conn.apiKey || "", JSON.stringify(conn.headers || {})); } catch (e) { fetchMsg = "ERR:" + e; render(); return; }
      fetchJob = id;
      pollFetch(conn);
    } else {
      // No native bridge: try a direct fetch (may be blocked by provider CORS).
      directFetch(conn, listType, base);
    }
  }
  function pollFetch(conn) {
    clearTimeout(fetchTimer);
    if (!fetchJob) return;
    var r = {};
    try { r = JSON.parse(bridge.readFetch(fetchJob) || "{}"); } catch (e) {}
    if (!r.done) { fetchTimer = setTimeout(function () { pollFetch(conn); }, 500); return; }
    fetchJob = null;
    applyModels(conn, parseInt(r.status, 10) || 0, r.body || "");
  }
  function directFetch(conn, listType, base) {
    var url, headers = { "Accept": "application/json" };
    if (listType === "gemini") url = base + "/models?key=" + encodeURIComponent(conn.apiKey || "");
    else if (listType === "anthropic") { url = base + "/v1/models"; headers["x-api-key"] = conn.apiKey || ""; headers["anthropic-version"] = "2023-06-01"; headers["anthropic-dangerous-direct-browser-access"] = "true"; }
    else { url = base + "/models"; headers["Authorization"] = "Bearer " + (conn.apiKey || ""); }
    Object.keys(conn.headers || {}).forEach(function (k) { headers[k] = conn.headers[k]; });
    fetch(url, { headers: headers }).then(function (res) {
      return res.text().then(function (b) { applyModels(conn, res.status, b); });
    }).catch(function (e) {
      if (tryFallback(conn)) return;
      applyModels(conn, 0, "ERR:" + e + T(" (возможно, провайдер блокирует запрос из приложения — нужен нативный мост)", " (the provider may block in-app requests — native bridge needed)"));
    });
  }
  function applyModels(conn, status, body) {
    if (status < 200 || status >= 400) {
      if (tryFallback(conn)) return;
      fetchMsg = T("Ошибка ", "Error ") + (status || "") + ": " + cleanBody(body) +
        T(". Если список моделей недоступен — добавьте модели вручную в поле ниже.",
          ". If the model list is unavailable, add models manually below.");
      render(); return;
    }
    var parsed = parseModels(fetchListType || conn.type, body, conn.baseUrl || typeOf(conn.type).base);
    if (!parsed || !parsed.ids.length) {
      if (tryFallback(conn)) return;
      fetchMsg = T("Список моделей пуст или не распознан.", "No models returned or response not recognized."); render(); return;
    }
    conn.models = parsed.ids;
    // Keep explicit user overrides when the provider catalog is refreshed.
    Object.keys(parsed.meta).forEach(function (id) {
      var old = conn.modelMeta && conn.modelMeta[id];
      if (!old) return;
      // Older versions did not distinguish defaults from manual edits. Preserve
      // their existing toggles as-is instead of silently changing user settings.
      var overrides = old.overrides || {};
      ["images", "tools", "thinking"].forEach(function (k) {
        if (typeof overrides[k] === "boolean") parsed.meta[id][k] = overrides[k];
        else if (!old.overrides && typeof old[k] === "boolean") parsed.meta[id][k] = old[k];
      });
      if (old.overrides) parsed.meta[id].overrides = overrides;
      if (typeof old.effort === "string" && old.effort) parsed.meta[id].effort = old.effort;
      if (!(Array.isArray(parsed.meta[id].efforts) && parsed.meta[id].efforts.length) && Array.isArray(old.efforts) && old.efforts.length) {
        parsed.meta[id].efforts = old.efforts.slice();
      }
    });
    conn.modelMeta = parsed.meta;
    var idSet = {};
    parsed.ids.forEach(function (id) { idSet[id] = 1; });
    conn.selected = (conn.selected || []).filter(function (id) { return !!idSet[id]; });
    save();
    fetchMsg = T("Загружено моделей: ", "Loaded models: ") + parsed.ids.length +
      (fetchListType && fetchListType !== conn.type ?
        T(" (через OpenAI-совместимый каталог того же сервера)", " (via the same server's OpenAI-compatible catalog)") : "");
    render();
    var needProbe = (conn.selected || []).filter(function (id) {
      var m = conn.modelMeta && conn.modelMeta[id];
      return m && m.supportsEffortParam && !(Array.isArray(m.efforts) && m.efforts.length);
    });
    if (needProbe.length) {
      probeEffortsForConn(conn, needProbe, { quiet: true });
    }
  }

  var RELAY_ORIGIN = "http://127.0.0.1:48159";
  var openDetails = {};
  var probingConns = {};

  function applyEffortsMapToConn(connObj, results) {
    if (!connObj || !results) return 0;
    var updated = 0;
    connObj.modelMeta = connObj.modelMeta || {};
    Object.keys(results).forEach(function (mid) {
      var r = results[mid];
      if (r && Array.isArray(r.efforts) && r.efforts.length) {
        connObj.modelMeta[mid] = connObj.modelMeta[mid] || {};
        connObj.modelMeta[mid].efforts = r.efforts.slice();
        updated += 1;
      }
    });
    return updated;
  }

  function syncLearnedFromRelay() {
    try {
      fetch(RELAY_ORIGIN + "/__agy_relay_learned_efforts").then(function (res) {
        if (!res.ok) return null;
        return res.json();
      }).then(function (data) {
        if (!data || !data.learned) return;
        var changed = false;
        (state.connections || []).forEach(function (c) {
          if (!c || !data.learned[c.id]) return;
          var map = data.learned[c.id];
          c.modelMeta = c.modelMeta || {};
          Object.keys(map).forEach(function (mid) {
            var arr = map[mid];
            if (!Array.isArray(arr) || !arr.length) return;
            c.modelMeta[mid] = c.modelMeta[mid] || {};
            var prev = c.modelMeta[mid].efforts;
            if (!Array.isArray(prev) || prev.join(",") !== arr.join(",")) {
              c.modelMeta[mid].efforts = arr.slice();
              changed = true;
            }
          });
        });
        if (changed) {
          syncModels();
          if (root && root.isConnected && !editing) render();
        }
      }).catch(function () {});
    } catch (e) {}
  }

  function probeEffortsForConn(conn, targetModels, opts) {
    opts = opts || {};
    if (!conn || !Array.isArray(targetModels) || !targetModels.length) return;
    if (conn.type === "gemini") {
      if (!opts.quiet) {
        fetchMsg = T3("Gemini 渠道固定使用 low / high 思考强度，无需探测", "Gemini использует фиксированные уровни low / high", "Gemini uses fixed low / high thinking levels");
        render();
      }
      return;
    }
    var cid = conn.id || "_tmp";
    if (probingConns[cid]) return;
    probingConns[cid] = true;
    if (!opts.quiet) {
      fetchMsg = T3("正在向服务商探测支持档位…", "Определение поддерживаемых уровней…", "Probing supported reasoning levels…");
      render();
    }
    var payloadConn = Object.assign({}, conn, { baseUrl: normBase(conn.baseUrl || typeOf(conn.type).base, conn.type) });
    fetch(RELAY_ORIGIN + "/__agy_relay_probe_efforts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conn: payloadConn, models: targetModels.slice(0, 12) })
    }).then(function (res) {
      return res.json();
    }).then(function (data) {
      delete probingConns[cid];
      if (!data || !data.results) {
        if (!opts.quiet) {
          fetchMsg = T3("未能探测到档位（可点击编辑手动填写）", "Не удалось определить уровни", "Could not detect levels");
          render();
        }
        return;
      }
      var resMap = data.results;
      var found = 0, limited = 0;
      Object.keys(resMap).forEach(function (k) {
        if (resMap[k] && Array.isArray(resMap[k].efforts) && resMap[k].efforts.length) found += 1;
        else if (resMap[k] && resMap[k].rateLimited) limited += 1;
      });
      if (editing && editing.id === conn.id) applyEffortsMapToConn(editing, resMap);
      applyEffortsMapToConn(conn, resMap);
      var idx = state.connections.map(function (cc) { return cc.id; }).indexOf(conn.id);
      if (idx >= 0) applyEffortsMapToConn(state.connections[idx], resMap);
      save();
      syncModels();
      if (!opts.quiet || found > 0) {
        if (found > 0) {
          fetchMsg = T3("已识别 ", "Определено моделей: ", "Detected levels for ") + found + T3(" 个模型的支持档位", "", " model(s)") +
            (limited ? T3("（另有 " + limited + " 个因限流跳过）", " (пропущено из-за лимита: " + limited + ")", " (" + limited + " skipped due to rate limit)") : "");
        } else if (limited > 0) {
          fetchMsg = T3("服务商当前限流 (429)，暂时跳过探测（后续对话会自动学习）", "Сервер перегружен (429), пропуск (определится позже в чате)", "Provider rate-limited (429); will auto-learn during chat");
        } else if (!opts.quiet) {
          fetchMsg = T3("服务商未在错误中返回限定档位（使用通用档位即可）", "Провайдер не ограничивает конкретный список уровней", "Provider did not report a restricted effort list");
        }
      }
      render();
    }).catch(function () {
      delete probingConns[cid];
      if (!opts.quiet) {
        fetchMsg = T3("本地中继 (48159) 未响应，请确认中继运行中", "Локальный релей (48159) не отвечает", "Local relay (48159) unavailable");
        render();
      }
    });
  }

  /* ---------------------------------------------------------- render */
  function render() {
    if (!root || !root.isConnected) return;
    var h = '<div class="agy-pv-head"><div class="agy-pv-title">' + esc(T("Провайдеры", "Providers")) + "</div>" +
      '<div class="agy-pv-sub">' + esc(T("Подключение сторонних моделей по API: Claude-, OpenAI- и Gemini-совместимые. Работает как режим: включите — работают ваши провайдеры, выключите — стандартные модели Google (ограничение ядра: одновременно нельзя).", "Connect third-party models by API: Claude-, OpenAI- and Gemini-compatible. Works as a mode: on = your providers, off = the standard Google models (the core can't do both at once).")) + "</div></div>";
    if (!bridge) h += '<div class="agy-pv-warn">' + esc(T("Нативный мост недоступен — ключи хранятся только в этой сессии, загрузка моделей может блокироваться провайдером.", "Native bridge unavailable — keys are kept only in this session and model loading may be blocked by the provider.")) + "</div>";

    if (restarting) h += '<div class="agy-pv-status">' + esc(T("Ядро перезапускается, чтобы применить изменения… (несколько секунд)", "Restarting the core to apply changes… (a few seconds)")) + "</div>";

    if (editing) { h += form(editing); root.innerHTML = h; return; }

    var anySelected = state.connections.some(function (c) { return (c.selected || []).length; });
    h += '<label class="agy-pv-switch"><span>' + esc(T("Режим провайдеров", "Providers mode")) +
      '<small>' + esc(T("Вкл — работают ваши провайдеры (стандартные модели Google при этом скрываются). Выкл — стандартные модели. При переключении ядро перезапускается само.", "On — your providers work (standard Google models are hidden). Off — the standard models. The core restarts automatically on switch.")) + "</small></span>" +
      '<input type="checkbox" data-master="1"' + (state.useProviders ? " checked" : "") + (anySelected ? "" : " disabled") + "></label>";

    if (state.useProviders && anySelected) {
      h += '<div class="agy-pv-note">' + esc(T("Выбранные модели — в селекторе чата, раздел «Пользовательский» (вместе с режимом рассуждения). Если изменили провайдера или модели — нажмите «Применить», чтобы ядро перечитало настройки.", "The selected models are in the chat model selector, \"Custom\" section (with the reasoning mode). If you changed a provider or models, tap \"Apply\" so the core re-reads the settings.")) + "</div>";
      h += '<div class="agy-pv-row"><button type="button" class="agy-pv-btn sec" data-act="restart">' + esc(T("Применить (перезапустить ядро)", "Apply (restart core)")) + "</button></div>";
    }
    if (fetchMsg) h += '<div class="agy-pv-status">' + esc(fetchMsg) + "</div>";

    if (!state.connections.length) h += '<div class="agy-pv-empty">' + esc(T("Подключений пока нет.", "No connections yet.")) + "</div>";
    state.connections.forEach(function (c) {
      if (isRelayConn(c)) return;
      var ty = typeOf(c.type);
      var sel = (c.selected || []).length, tot = (c.models || []).length;
      h += '<div class="agy-pv-card"><div class="agy-pv-main">' +
        '<div class="agy-pv-name">' + esc(c.name || ty.ru) + ' <span class="agy-pv-tag">' + esc(T(ty.ru, ty.en)) + "</span></div>" +
        '<div class="agy-pv-meta">' + esc(c.baseUrl || ty.base) + "</div>" +
        '<div class="agy-pv-meta">' + esc(c.apiKey ? T("Ключ: ••••", "Key: ••••") + String(c.apiKey).slice(-4) : T("Ключ не задан", "No key")) +
        (tot ? " · " + esc(T("моделей: ", "models: ") + sel + "/" + tot) : "") + "</div></div>" +
        '<div class="agy-pv-btns"><button type="button" class="agy-pv-btn sec" data-edit="' + c.id + '">' + esc(T("Изменить", "Edit")) + "</button></div></div>";
      if (sel) {
        h += '<details class="agy-pv-model-info" data-conn-details="' + esc(c.id) + '"' + (openDetails[c.id] ? " open" : "") + '><summary>' + esc(T("Добавленные модели", "Added models")) + ' (' + sel + ')</summary>';
        (c.selected || []).forEach(function (id) {
          var md = effectiveInfo(c, id, c.modelMeta && c.modelMeta[id]), modes = Array.isArray(md.inputModes) ? md.inputModes : null;
          function value(x) { return x === null || x === undefined ? T("неизвестно", "unknown") : x ? T("да", "yes") : T("нет", "no"); }
          function mode(x) { return value(modes ? modes.indexOf(x) >= 0 : null); }
          var context = Number(md.reportedCtx) > 0 ? Number(md.reportedCtx).toLocaleString() + ' ' + T("токенов", "tokens") : T("неизвестно", "unknown");
          var source = md.factsSource === "xiaomi-docs" ? T("официальная документация Xiaomi", "official Xiaomi documentation") : md.factsSource === "provider-api" ? T("ответ API провайдера", "provider API response") : T("нет данных", "not provided");
          var effText = typeof md.effort === "string" && md.effort ? md.effort : T("не задан", "not set");
          var levelsText = Array.isArray(md.efforts) && md.efforts.length ? md.efforts.join(", ") : T3("未探测", "не определены", "not probed");
          h += '<div class="agy-pv-model-info-row"><div class="agy-pv-name">' + esc(id) + '</div>' +
            '<div class="agy-pv-meta">' + esc(T("Контекст: ", "Context: ") + context) + '</div>' +
            '<div class="agy-pv-meta">' + esc(T("Изображения: ", "Images: ") + mode("image") + ' · ' + T("Аудио: ", "Audio: ") + mode("audio") + ' · ' + T("Видео: ", "Video: ") + mode("video")) + '</div>' +
            '<div class="agy-pv-meta">' + esc(T("Reasoning: ", "Reasoning: ") + value(md.reasoningReported) + ' · ' + T("Инструменты: ", "Tools: ") + value(md.toolsReported)) + '</div>' +
            '<div class="agy-pv-meta">' + esc(T("В настройках: изображения ", "Configured: images ") + value(md.images !== false) + ' · ' + T("reasoning ", "reasoning ") + value(md.thinking !== false)) + '</div>' +
            '<div class="agy-pv-meta">' + esc(T("Источник: ", "Source: ") + source + (md.factsVerified ? ' · ' + md.factsVerified : '')) + '</div>' +
            '<div class="agy-pv-meta">' + esc(T3("思考强度：", "Режим мышления: ", "Effort: ") + effText) + '</div>' +
            '<div class="agy-pv-meta">' + esc(T3("可用档位：", "Доступные уровни: ", "Supported levels: ") + levelsText) + '</div></div>';
        });
        if (c.type !== "gemini") {
          h += '<div class="agy-pv-row" style="margin-top:8px"><button type="button" class="agy-pv-btn sec" data-probe-conn="' + esc(c.id) + '"' + (probingConns[c.id] ? " disabled" : "") + '>' +
            esc(probingConns[c.id] ? T3("探测中…", "Проверка…", "Probing…") : T3("探测支持档位", "Определить уровни", "Probe effort levels")) + "</button></div>";
        }
        h += '<div class="agy-pv-meta">' + esc(T("Это возможности модели. Поддержка каждого типа вложений приложением проверяется отдельно.", "These are model capabilities. App support for each attachment type is separate.")) + '</div></details>';
      }

    });
    h += '<div class="agy-pv-bar"><button type="button" class="agy-pv-btn" data-add="1">' + esc(T("Добавить подключение", "Add connection")) + "</button></div>";
    root.innerHTML = h;
  }

  function form(c) {
    var ty = typeOf(c.type);
    // Custom styled dropdown for the API type (the native <select> popup renders
    // as an unstyled black system menu on this WebView).
    var opts = TYPES.map(function (t) {
      return '<div class="agy-pv-opt' + (c.type === t.id ? " sel" : "") + '" data-typepick="' + t.id + '">' +
        esc(T(t.ru, t.en)) + (c.type === t.id ? '<span class="agy-pv-ok">✓</span>' : "") + "</div>";
    }).join("");
    var h = '<div class="agy-pv-form">' +
      '<label class="agy-pv-field"><span>' + esc(T("Тип API", "API type")) + "</span>" +
      '<div class="agy-pv-dd' + (typeOpen ? " open" : "") + '">' +
        '<button type="button" class="agy-pv-ddbtn" data-typetoggle="1">' +
          '<span>' + esc(T(ty.ru, ty.en)) + '</span><span class="agy-pv-ddcar">▾</span></button>' +
        (typeOpen ? '<div class="agy-pv-ddlist">' + opts + "</div>" : "") +
      "</div></label>" +
      '<div class="agy-pv-hint">' + esc(T(ty.hru, ty.hen)) + "</div>" +
      '<label class="agy-pv-field"><span>' + esc(T("Название", "Name")) + '</span><input data-f="name" value="' + esc(c.name || "") + '" placeholder="' + esc(T("Например, Мой Claude", "e.g. My Claude")) + '"></label>' +
      '<label class="agy-pv-field"><span>Base URL</span><input data-f="baseUrl" value="' + esc(c.baseUrl || "") + '" placeholder="' + esc(ty.base) + '" autocapitalize="off" autocorrect="off" spellcheck="false"></label>' +
      '<label class="agy-pv-field"><span>' + esc(T("API-ключ", "API key")) + '</span><input data-f="apiKey" type="password" value="' + esc(c.apiKey || "") + '" placeholder="sk-…" autocapitalize="off" autocorrect="off" spellcheck="false"></label>' +
      '<div class="agy-pv-row"><button type="button" class="agy-pv-btn" data-act="loadmodels">' + esc(T("Загрузить модели", "Load models")) + "</button>" +
      ((c.selected || []).length && c.type !== "gemini" ? '<button type="button" class="agy-pv-btn sec" data-act="probeefforts"' + (probingConns[c.id || "_tmp"] ? " disabled" : "") + '>' + esc(probingConns[c.id || "_tmp"] ? T3("探测中…", "Проверка…", "Probing…") : T3("探测档位", "Уровни", "Probe levels")) + "</button>" : "") +
      '<button type="button" class="agy-pv-btn sec" data-act="save">' + esc(T("Сохранить", "Save")) + "</button>" +
      '<button type="button" class="agy-pv-btn sec" data-act="cancel">' + esc(T("Отмена", "Cancel")) + "</button></div>";
    if (fetchMsg) h += '<div class="agy-pv-status">' + esc(fetchMsg) + "</div>";
    var displayModels = [], seenDisp = {};
    (c.models || []).concat(c.selected || []).forEach(function (m) {
      if (!m || seenDisp[m]) return;
      seenDisp[m] = 1;
      displayModels.push(m);
    });
    if (displayModels.length) {
      h += '<div class="agy-pv-models">';
      displayModels.forEach(function (m) {
        var on = (c.selected || []).indexOf(m) >= 0;
        var md = (c.modelMeta && c.modelMeta[m]) || {};
        var imgOn = md.images !== false, toolsOn = md.tools !== false, thinkOn = md.thinking !== false;
        var ctx = md.ctx && md.ctx > 0 ? md.ctx : 0;
        var ctxLbl = ctx ? (ctx >= 1000 ? Math.round(ctx / 1000) + "k" : "" + ctx) : "";
        // Context badge comes from the provider's /models response (official source).
        h += '<div class="agy-pv-model">' +
             '<label class="agy-pv-sel"><input type="checkbox" data-model="' + esc(m) + '"' + (on ? " checked" : "") + "> <span>" + esc(m) + "</span></label>" +
             (ctxLbl ? '<span class="agy-pv-badge" title="' + esc(T("Контекст (из /models провайдера)", "Context (from provider /models)")) + '">' + esc(ctxLbl) + "</span>" : "") +
             '<button type="button" class="agy-pv-btn sec" data-delmodel="' + esc(m) + '" title="' + esc(T("Убрать модель", "Remove model")) + '">✕</button>' +
             "</div>";
        // Per-model capability toggles (detected from /models, overridable by hand).
        if (on) {
          var effCur = typeof md.effort === "string" ? md.effort : "";
          var effList = Array.isArray(md.efforts) ? md.efforts.join(", ") : "";
          h += '<div class="agy-pv-caps">' +
            capChip("img", m, imgOn, T("картинки", "images"), T("Модель видит изображения", "Model sees images")) +
            capChip("tools", m, toolsOn, T("инструменты", "tools"), T("Вызовы инструментов / функций", "Tool / function calls")) +
            capChip("think", m, thinkOn, "reasoning", T("Режим рассуждений", "Reasoning mode")) +
            "</div>" +
            '<label class="agy-pv-field"><span>' + esc(T("Режим мышления (ручная настройка)", "Effort (manual setting)")) + '</span>' +
            '<select data-effort="' + esc(m) + '">' +
            '<option value=""' + (effCur === "" ? " selected" : "") + '>' + esc(T("по умолчанию (провайдер)", "default (provider)")) + '</option>' +
            (function () {
              var opts = (Array.isArray(md.efforts) && md.efforts.length ? md.efforts : ["minimal", "low", "medium", "high", "xhigh", "max"]).slice();
              if (opts.indexOf("none") < 0 && opts.indexOf("off") < 0 && opts.indexOf("disabled") < 0) opts.unshift("none");
              if (effCur && opts.indexOf(effCur) < 0) opts.push(effCur);
              return opts.map(function (lv) { return '<option value="' + lv + '"' + (effCur === lv ? " selected" : "") + '>' + (lv === "none" ? esc(T("none (без рассуждения)", "none (off)")) : lv) + '</option>'; }).join("");
            })() +
            '</select></label>' +
            '<label class="agy-pv-field"><span>' + esc(T("Уровни из документации провайдера (через запятую, если известны)", "Documented levels (comma-separated, if known)")) + '</span>' +
            '<input data-efforts="' + esc(m) + '" value="' + esc(effList) + '" placeholder="none, minimal, low, medium, high, xhigh, max" autocapitalize="off" autocorrect="off" spellcheck="false"></label>' +
            '<div class="agy-pv-hint">' + esc(T("Уровни не выдумываются: если провайдер их не заявил, оставьте поле пустым. Выбранный режим подставляется шлюзом только для этой модели.", "Levels are not invented: leave empty if the provider did not document them. The chosen effort is injected by the gateway for this model only.")) + "</div>";
        }
      });
      h += "</div>";
    }
    h += '<div class="agy-pv-hint">' + esc(T("Если провайдер не отдаёт список моделей — добавьте ID вручную (например, mimo-v2.6-pro).", "If the provider has no model list, add model IDs manually (e.g. mimo-v2.6-pro).")) + "</div>" +
      '<div class="agy-pv-row"><input data-manual="1" placeholder="' + esc(T("ID модели", "Model ID")) + '" autocapitalize="off" autocorrect="off" spellcheck="false">' +
      '<button type="button" class="agy-pv-btn sec" data-act="addmodel">' + esc(T("Добавить", "Add")) + "</button></div>";
    if (!c.__new) h += '<div class="agy-pv-row"><button type="button" class="agy-pv-btn danger" data-act="delete">' + esc(T("Удалить подключение", "Delete connection")) + "</button></div>";
    return h + "</div>";
  }

  function readForm() {
    if (!editing) return;
    root.querySelectorAll("[data-f]").forEach(function (el) {
      var k = el.getAttribute("data-f");
      editing[k] = el.value;
    });
  }

  function onInput(e) {
    var el = e.target;
    if (el.matches && el.matches("select[data-f='type']")) { readForm(); render(); }
  }
  function onChange(e) {
    var el = e.target;
    if (el.matches && el.matches("input[data-master]")) {
      state.useProviders = el.checked;
      save(); syncModels(); applyRestart(); render(); return;
    }
    if (el.matches && el.matches("input[data-model]")) {
      if (!editing) return;
      readForm();
      var m = el.getAttribute("data-model");
      editing.selected = editing.selected || [];
      var i = editing.selected.indexOf(m);
      if (el.checked && i < 0) editing.selected.push(m);
      else if (!el.checked && i >= 0) editing.selected.splice(i, 1);
      if ((editing.selected || []).length) state.useProviders = true;
      // Mirror the live edit into the stored connection so the selector picks it
      // up immediately (the Save button also persists it for new connections).
      var j = state.connections.map(function (cc) { return cc.id; }).indexOf(editing.id);
      if (j >= 0) state.connections[j] = JSON.parse(JSON.stringify(editing));
      save(); syncModels(); render(); return;
    }
    if (el.matches && el.matches("select[data-effort]")) {
      if (!editing) return;
      readForm();
      var em = el.getAttribute("data-effort");
      editing.modelMeta = editing.modelMeta || {};
      editing.modelMeta[em] = editing.modelMeta[em] || {};
      if (el.value) editing.modelMeta[em].effort = el.value; else delete editing.modelMeta[em].effort;
      var ej = state.connections.map(function (cc) { return cc.id; }).indexOf(editing.id);
      if (ej >= 0) state.connections[ej] = JSON.parse(JSON.stringify(editing));
      save(); syncModels(); render(); return;
    }
    if (el.matches && el.matches("input[data-efforts]")) {
      if (!editing) return;
      readForm();
      var fm = el.getAttribute("data-efforts");
      editing.modelMeta = editing.modelMeta || {};
      editing.modelMeta[fm] = editing.modelMeta[fm] || {};
      var list = el.value.split(",").map(function (s) { return s.trim().toLowerCase(); }).filter(function (s) { return !!s; });
      if (list.length) editing.modelMeta[fm].efforts = list; else delete editing.modelMeta[fm].efforts;
      var fj = state.connections.map(function (cc) { return cc.id; }).indexOf(editing.id);
      if (fj >= 0) state.connections[fj] = JSON.parse(JSON.stringify(editing));
      save(); syncModels(); render(); return;
    }
    if (el.matches && el.matches("input[data-cap]")) {
      if (!editing) return;
      readForm();
      var im = el.getAttribute("data-capm");
      var kind = el.getAttribute("data-cap");             // img | tools | think
      var field = kind === "img" ? "images" : kind === "tools" ? "tools" : "thinking";
      editing.modelMeta = editing.modelMeta || {};
      editing.modelMeta[im] = editing.modelMeta[im] || {};
      editing.modelMeta[im][field] = el.checked;
      editing.modelMeta[im].overrides = editing.modelMeta[im].overrides || {};
      editing.modelMeta[im].overrides[field] = el.checked;
      var jj = state.connections.map(function (cc) { return cc.id; }).indexOf(editing.id);
      if (jj >= 0) state.connections[jj] = JSON.parse(JSON.stringify(editing));
      save(); syncModels();
      render();                                           // reflect chip highlight
    }
  }
  function onClick(e) {
    // Custom API-type dropdown (option rows are <div>, not buttons).
    var tp = e.target.closest ? e.target.closest("[data-typepick]") : null;
    if (tp && editing) { readForm(); editing.type = tp.getAttribute("data-typepick"); typeOpen = false; render(); return; }
    var b = e.target.closest("button"); if (!b) return;
    if (b.getAttribute("data-typetoggle")) { readForm(); typeOpen = !typeOpen; render(); return; }
    if (b.getAttribute("data-add")) { editing = { id: uid(), type: "openai", __new: true, selected: [] }; fetchMsg = ""; typeOpen = false; render(); return; }
    var pc = b.getAttribute("data-probe-conn");
    if (pc) {
      var targetConn = state.connections.filter(function (c) { return c.id === pc; })[0];
      if (targetConn && (targetConn.selected || []).length) {
        openDetails[pc] = true;
        probeEffortsForConn(targetConn, targetConn.selected.slice(), { quiet: false });
      }
      return;
    }
    var dm = b.getAttribute("data-delmodel");
    if (dm && editing) {
      editing.models = (editing.models || []).filter(function (x) { return x !== dm; });
      editing.selected = (editing.selected || []).filter(function (x) { return x !== dm; });
      render(); return;
    }
    var ed = b.getAttribute("data-edit");
    if (ed) { editing = JSON.parse(JSON.stringify(state.connections.filter(function (c) { return c.id === ed; })[0])); fetchMsg = ""; render(); return; }
    var act = b.getAttribute("data-act");
    if (!act) return;
    readForm();
    if (act === "cancel") { editing = null; fetchMsg = ""; render(); }
    else if (act === "loadmodels") { loadModels(editing); }
    else if (act === "probeefforts" && editing) {
      if ((editing.selected || []).length) {
        probeEffortsForConn(editing, editing.selected.slice(), { quiet: false });
      }
    }
    else if (act === "addmodel") {
      var inp = root.querySelector("[data-manual]");
      var mid = ((inp && inp.value) || "").trim();
      if (mid && editing) {
        editing.models = editing.models || [];
        if (editing.models.indexOf(mid) < 0) {
          editing.models.push(mid);
          editing.modelMeta = editing.modelMeta || {};
          editing.modelMeta[mid] = editing.modelMeta[mid] || {};
          fetchMsg = T("Добавлена модель: ", "Model added: ") + mid;
        }
        if (inp) inp.value = "";
      }
      render();
    }
    else if (act === "save") {
      editing.baseUrl = normBase(editing.baseUrl, editing.type);
      delete editing.__new;
      var i = state.connections.map(function (c) { return c.id; }).indexOf(editing.id);
      if (i >= 0) state.connections[i] = editing; else state.connections.push(editing);
      if ((editing.selected || []).length) state.useProviders = true;
      save(); syncModels(); editing = null; fetchMsg = "";
      if (state.useProviders) applyRestart();
      render();
    } else if (act === "delete") {
      state.connections = state.connections.filter(function (c) { return c.id !== editing.id; });
      save(); syncModels(); editing = null; fetchMsg = "";
      if (state.useProviders) applyRestart();
      render();
    } else if (act === "restart") {
      applyRestart(); render();
    }
  }

  window.__agyProvidersMount = function (el) {
    if (!el) return;
    if (root && root.parentElement === el && el.children.length === 1) {
      syncLearnedFromRelay();
      render();
      return;
    }
    el.innerHTML = "";
    root = document.createElement("div");
    root.className = "agy-providers";
    root.setAttribute("data-agy-no-translate", "");
    root.addEventListener("click", onClick);
    root.addEventListener("input", onInput);
    root.addEventListener("change", onChange);
    root.addEventListener("toggle", function (e) {
      var d = e.target;
      if (d && d.getAttribute) {
        var cid = d.getAttribute("data-conn-details");
        if (cid) openDetails[cid] = !!d.open;
      }
    }, true);
    el.appendChild(root);
    load();
    editing = null; fetchMsg = "";
    setTimeout(function () { syncModels(); syncLearnedFromRelay(); }, 0);
    render();
  };
})();
