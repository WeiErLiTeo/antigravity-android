/* Antigravity Plugin Host Bridge — Open interface for sidecar/frontend plugins */
(function() {
  "use strict";
  if (window.__agyPluginHostInstalled) return;
  window.__agyPluginHostInstalled = true;

  window.__agyPlugins = {
    installed: [],
    register: function(plugin) {
      if (!plugin || !plugin.id) return;
      this.installed.push(plugin);
      if (window.AgyExtensions && typeof window.AgyExtensions.register === "function") {
        window.AgyExtensions.register({
          id: plugin.id,
          name: plugin.name || plugin.id,
          version: plugin.version || "1.0.0",
          description: plugin.description || "",
          builtin: !!plugin.builtin,
          mount: function(ctx) {
            if (typeof plugin.mount === "function") plugin.mount(ctx);
            else if (typeof plugin.onMount === "function") plugin.onMount(ctx);
          },
          unmount: function(ctx) {
            if (typeof plugin.unmount === "function") plugin.unmount(ctx);
            else if (typeof plugin.onUnmount === "function") plugin.onUnmount(ctx);
          }
        });
        return;
      }
      console.log("[AgyPluginHost] registered plugin:", plugin.id);
      if (typeof plugin.onMount === "function") {
        try { plugin.onMount(); } catch(e) { console.error(e); }
      }
    },
    getPlugin: function(id) {
      if (window.AgyExtensions && typeof window.AgyExtensions.get === "function") {
        return window.AgyExtensions.get(id);
      }
      return this.installed.find(function(p) { return p.id === id; });
    }
  };

  function ensureScript(id, src, flag) {
    try {
      if (flag && window[flag]) return;
      if (document.getElementById(id)) return;
      var s = document.createElement("script");
      s.id = id;
      s.src = src;
      s.defer = true;
      (document.head || document.documentElement || document.body).appendChild(s);
    } catch (e) {
      console.error("[AgyPluginHost] Failed to load " + src + ":", e);
    }
  }

  function loadAll() {
    ensureScript("agy-extensions-script", "./agy_extensions.js", "__agyExtensionsInstalled");
    ensureScript("agy-dashboard-ui-script", "./agy_dashboard_ui.js", "__agyDashboardUiInstalled");
    ensureScript("agy-error-hints-script", "./agy_error_hints.js?v=1", "__agyErrorHintsInstalled");
  }
  window.__agyLoadDashboardUi = function() { ensureScript("agy-dashboard-ui-script", "./agy_dashboard_ui.js", "__agyDashboardUiInstalled"); };
  window.__agyLoadErrorHints = function() { ensureScript("agy-error-hints-script", "./agy_error_hints.js?v=1", "__agyErrorHintsInstalled"); };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadAll, { once: true });
  } else {
    loadAll();
  }
})();
