(function () {
  "use strict";

  var ID = "gemini-mirror";
  var VERSION = "5.2.1";
  var BASE = "http://127.0.0.1:7676/local-mirror";
  var HEALTH_URL = "http://127.0.0.1:7676/healthz";
  var STREAM_URL = BASE + "/stream";

  var sse = null;
  var reconnectTimer = null;
  var reconnectDelay = 3000;
  var mounted = false;
  var agentBusy = false;
  var forceArmUntil = 0;
  var pendingReload = null;
  var unsubs = [];

  function showToast(msg, isErr) {
    try {
      var old = document.getElementById("agy-gm-toast");
      if (old && old.parentNode) old.parentNode.removeChild(old);
      var el = document.createElement("div");
      el.id = "agy-gm-toast";
      el.setAttribute("data-agy-no-translate", "");
      el.style.cssText =
        "position:fixed;left:50%;bottom:164px;transform:translateX(-50%);z-index:2147483502;" +
        "max-width:88vw;padding:8px 14px;border-radius:999px;font-size:12.5px;line-height:1.4;" +
        "background:var(--card,#1e242a);color:" + (isErr ? "#f87171" : "var(--foreground,#e2e8f0)") + ";" +
        "border:1px solid var(--border,rgba(148,163,184,0.32));box-shadow:0 4px 16px rgba(0,0,0,0.35);";
      el.textContent = msg;
      document.body.appendChild(el);
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 3200);
    } catch (_) {}
  }

  function copyText(text) {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard.writeText(text).catch(function () {});
        return true;
      }
    } catch (_) {}
    return false;
  }

  function removeReloadPill() {
    pendingReload = null;
    forceArmUntil = 0;
    var el = document.getElementById("agy-gm-reload-pill");
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  function triggerCoreHotRestart(force) {
    var hasSoftNative = Boolean(window.AgyProviders && typeof window.AgyProviders.softRestartCore === "function");
    var hasFullNative = Boolean(window.AgyProviders && typeof window.AgyProviders.restartCore === "function");
    if (!hasSoftNative && !hasFullNative) {
      showToast("当前环境未暴露热重启内核接口，请手动重开应用", true);
      return false;
    }
    var now = Date.now();
    if (agentBusy && !force && now > forceArmUntil) {
      forceArmUntil = now + 4500;
      showToast("当前有原生任务正在运行，建议等回复完再点（4 秒内再点可强制热重载）");
      return false;
    }
    removeReloadPill();
    if (hasSoftNative) {
      showToast("正在无黑屏静默重载内核...");
      try {
        window.AgyProviders.softRestartCore();
        return true;
      } catch (e) {
        if (!hasFullNative) {
          showToast("静默重载内核调用失败：" + String(e), true);
          return false;
        }
      }
    }
    showToast("正在热重载内核（服务与隧道保持在线）...");
    try {
      window.AgyProviders.restartCore();
      return true;
    } catch (e) {
      showToast("热重启内核调用失败：" + String(e), true);
      return false;
    }
  }

  function renderReloadPill(notice) {
    if (!mounted) return;
    var delta = Math.max(1, Number(notice.appendedSteps || 1));
    if (pendingReload && pendingReload.cascadeId === notice.cascadeId) {
      pendingReload.added = delta;
      pendingReload.title = notice.title || pendingReload.title;
    } else {
      pendingReload = {
        cascadeId: notice.cascadeId || "",
        title: (notice.title || "当前对话").trim(),
        added: delta
      };
    }

    var shortTitle = pendingReload.title.length > 14
      ? pendingReload.title.slice(0, 14) + "…"
      : pendingReload.title;

    var el = document.getElementById("agy-gm-reload-pill");
    if (!el) {
      el = document.createElement("div");
      el.id = "agy-gm-reload-pill";
      el.setAttribute("data-agy-no-translate", "");
      el.innerHTML =
        '<span class="agy-gm-rp-dot"></span>' +
        '<span class="agy-gm-rp-text"></span>' +
        '<button type="button" class="agy-gm-rp-btn">热重载</button>' +
        '<button type="button" class="agy-gm-rp-close" aria-label="关闭">×</button>';
      el.querySelector(".agy-gm-rp-btn").onclick = function (ev) {
        ev.stopPropagation();
        triggerCoreHotRestart(false);
      };
      el.querySelector(".agy-gm-rp-close").onclick = function (ev) {
        ev.stopPropagation();
        removeReloadPill();
      };
      document.body.appendChild(el);
    }

    var txt = el.querySelector(".agy-gm-rp-text");
    if (txt) {
      txt.textContent = "「" + shortTitle + "」代理已完成 (+" + pendingReload.added + ")";
    }
  }

  function stopSse() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (sse) {
      try { sse.close(); } catch (_) {}
      sse = null;
    }
  }

  function onVisibilityChange() {
    if (!mounted) return;
    if (document.hidden) {
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
    } else if (!sse) {
      reconnectDelay = 3000;
      connectSse();
    }
  }

  function scheduleSseReconnect() {
    if (!mounted || reconnectTimer || document.hidden) return;
    var delay = reconnectDelay;
    reconnectDelay = Math.min(reconnectDelay * 2, 30000);
    reconnectTimer = setTimeout(function () {
      reconnectTimer = null;
      connectSse();
    }, delay);
  }

  function connectSse() {
    if (!mounted || typeof EventSource !== "function") return;
    stopSse();
    try {
      var es = new EventSource(STREAM_URL);
      sse = es;
      es.onopen = function () {
        reconnectDelay = 3000;
      };
      es.onmessage = function (ev) {
        if (!ev || !ev.data) return;
        try {
          var msg = JSON.parse(ev.data);
          if (msg && msg.type === "native_reload_needed") {
            renderReloadPill(msg);
          }
        } catch (_) {}
      };
      es.onerror = function () {
        if (sse === es) {
          try { es.close(); } catch (_) {}
          sse = null;
        }
        scheduleSseReconnect();
      };
    } catch (_) {
      scheduleSseReconnect();
    }
  }

  function pollHealthUntilReady(label, maxTries, intervalMs) {
    var left = maxTries;
    var timer = setInterval(function () {
      left -= 1;
      fetch(HEALTH_URL, { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status)); })
        .then(function () {
          clearInterval(timer);
          showToast(label + "成功，本地服务已重新上线");
          if (mounted) connectSse();
        })
        .catch(function () {
          if (left <= 0) {
            clearInterval(timer);
            showToast(label + "仍在拉起中，请稍后点「检查状态」确认");
          }
        });
    }, intervalMs);
  }

  function runPhoneScript(actionName, scriptName, label) {
    showToast("正在" + label + "，请稍候...");
    fetch(BASE + "/control/" + encodeURIComponent(actionName), {
      method: "POST",
      cache: "no-store"
    })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status)); })
      .then(function () {
        var isTunnel = actionName === "start-mcp";
        setTimeout(function () {
          pollHealthUntilReady(label, isTunnel ? 15 : 8, isTunnel ? 1500 : 800);
        }, isTunnel ? 4000 : 1800);
      })
      .catch(function () {
        var cmdHint = "~/" + scriptName;
        var copied = copyText(cmdHint);
        showToast(
          "本地服务当前未在线，无法通过网页拉起；请在终端运行 " + cmdHint + (copied ? "（已复制）" : ""),
          true
        );
      });
  }

  function cleanupLegacyDom() {
    var staleIds = ["agy-gm-live-tail", "agy-gm-standalone-viewer", "agy-gm-reload-pill"];
    for (var i = 0; i < staleIds.length; i++) {
      var el = document.getElementById(staleIds[i]);
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }
    var staleCls = document.querySelectorAll(".agy-gm-standalone-row,.agy-gm-proxy-badge");
    for (var j = 0; j < staleCls.length; j++) {
      if (staleCls[j].parentNode) staleCls[j].parentNode.removeChild(staleCls[j]);
    }
    if (window.__agyMirrorStateHook) {
      var h = window.__agyMirrorStateHook;
      if (h.ext) Array.from(h.ext.keys()).forEach(function (id) { h.setMerger(id, null); });
      if (h.pageMappers && typeof h.setPageMapper === "function") {
        Array.from(h.pageMappers.keys()).forEach(function (id) { h.setPageMapper(id, null); });
      }
    }
    try { localStorage.removeItem("agyGmMirrorCacheV1"); } catch (_) {}
  }

  var PILL_CSS =
    "#agy-gm-reload-pill{" +
      "position:fixed;left:50%;bottom:112px;transform:translateX(-50%);z-index:2147483501;" +
      "display:flex;align-items:center;gap:8px;max-width:92vw;padding:6px 8px 6px 12px;" +
      "border-radius:999px;background:var(--card,#252c32);color:var(--foreground,#e2e8f0);" +
      "border:1px solid var(--border,rgba(148,163,184,0.34));box-shadow:0 6px 20px rgba(0,0,0,0.38);" +
      "font-size:12.5px;line-height:1.3;touch-action:manipulation;" +
    "}" +
    "#agy-gm-reload-pill .agy-gm-rp-dot{" +
      "width:7px;height:7px;border-radius:999px;flex-shrink:0;background:var(--primary,#a7c080);" +
    "}" +
    "#agy-gm-reload-pill .agy-gm-rp-text{" +
      "white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:46vw;" +
    "}" +
    "#agy-gm-reload-pill .agy-gm-rp-btn{" +
      "flex-shrink:0;padding:4px 10px;border:none;border-radius:999px;cursor:pointer;" +
      "font-size:12px;font-weight:600;background:var(--primary,#a7c080);" +
      "color:var(--primary-foreground,#1e2326);touch-action:manipulation;" +
    "}" +
    "#agy-gm-reload-pill .agy-gm-rp-close{" +
      "flex-shrink:0;width:22px;height:22px;border:none;border-radius:999px;cursor:pointer;" +
      "background:transparent;color:var(--muted-foreground,#94a3b8);font-size:16px;line-height:1;" +
      "display:flex;align-items:center;justify-content:center;touch-action:manipulation;" +
    "}";

  var pluginDef = {
    id: ID,
    name: "Gemini 网页端镜像",
    version: VERSION,
    author: "Local",
    description: "100% 纯原生 .db 版：支持侧边栏实时推送、7 秒静默防抖提示、一键热重载内核（不断服务与隧道）。",
    defaultEnabled: true,
    capabilities: ["overlay", "events"],
    actions: [
      {
        label: "热重启内核（不断隧道）",
        labelEn: "Hot Reload Core",
        run: function () { triggerCoreHotRestart(false); }
      },
      {
        label: "同步到原生 DB",
        labelEn: "Sync Native DB",
        run: function () {
          showToast("正在同步镜像记录到原生对话数据库...");
          fetch(BASE + "/sync-native", { method: "POST", cache: "no-store" })
            .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status)); })
            .then(function (d) {
              var arr = Array.isArray(d.results) ? d.results : [];
              var added = 0;
              for (var i = 0; i < arr.length; i++) added += Number(arr[i].appendedSteps || 0);
              showToast("同步完成（共检查 " + arr.length + " 个对话，新增 " + added + " 步）");
            })
            .catch(function () {
              showToast("本地服务未运行，历史记录已安全存在原生 DB 中", true);
            });
        }
      },
      {
        label: "重启服务",
        labelEn: "Restart Server",
        run: function () { runPhoneScript("restart", "restart-space", "重启本地服务"); }
      },
      {
        label: "重连隧道",
        labelEn: "Reconnect Tunnel",
        run: function () { runPhoneScript("start-mcp", "start-mcp", "重连隧道与服务"); }
      },
      {
        label: "检查状态",
        labelEn: "Check Health",
        run: function () {
          fetch(HEALTH_URL, { cache: "no-store" })
            .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status)); })
            .then(function (d) { showToast("本地服务在线（活跃会话: " + (d.activeSessions || 0) + "，插件 v" + VERSION + "）"); })
            .catch(function () { showToast("本地服务未运行（原生 DB 历史完全离线可用，插件 v" + VERSION + "）", true); });
        }
      }
    ],

    mount: function (ctx) {
      mounted = true;
      cleanupLegacyDom();
      if (ctx && typeof ctx.addStyle === "function") {
        ctx.addStyle(PILL_CSS);
      }
      if (ctx && typeof ctx.on === "function") {
        unsubs.push(ctx.on("agent:busy", function () { agentBusy = true; }));
        unsubs.push(ctx.on("agent:idle", function () { agentBusy = false; }));
        unsubs.push(ctx.on("agent:turn-end", function () { agentBusy = false; }));
      }
      document.addEventListener("visibilitychange", onVisibilityChange);
      connectSse();
    },

    unmount: function (ctx) {
      mounted = false;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      stopSse();
      for (var i = 0; i < unsubs.length; i++) {
        try { if (typeof unsubs[i] === "function") unsubs[i](); } catch (_) {}
      }
      unsubs = [];
      cleanupLegacyDom();
      if (ctx && typeof ctx.removeStyle === "function") {
        ctx.removeStyle();
      }
    }
  };

  function registerNow() {
    if (window.AgyExtensions && typeof window.AgyExtensions.register === "function") {
      window.AgyExtensions.register(pluginDef);
      return true;
    }
    return false;
  }

  if (!registerNow()) {
    var tries = 0;
    var wait = setInterval(function () {
      tries += 1;
      if (registerNow() || tries > 80) clearInterval(wait);
    }, 150);
  }
})();
