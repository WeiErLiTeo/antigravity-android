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
      console.log("[AgyPluginHost] registered plugin:", plugin.id);
      if (typeof plugin.onMount === "function") {
        try { plugin.onMount(); } catch(e) { console.error(e); }
      }
    },
    getPlugin: function(id) {
      return this.installed.find(function(p) { return p.id === id; });
    }
  };

  function loadDashboardUi() {
    try {
      if (window.__agyDashboardUiInstalled) return;
      if (document.getElementById("agy-dashboard-ui-script")) return;
      var s = document.createElement("script");
      s.id = "agy-dashboard-ui-script";
      s.src = "./agy_dashboard_ui.js";
      s.defer = true;
      (document.head || document.documentElement || document.body).appendChild(s);
    } catch (e) {
      console.error("[AgyPluginHost] Failed to load agy_dashboard_ui.js:", e);
    }
  }
  window.__agyLoadDashboardUi = loadDashboardUi;

  function loadErrorHints() {
    try {
      if (window.__agyErrorHintsInstalled) return;
      if (document.getElementById("agy-error-hints-script")) return;
      var s = document.createElement("script");
      s.id = "agy-error-hints-script";
      s.src = "./agy_error_hints.js?v=1";
      s.defer = true;
      (document.head || document.documentElement || document.body).appendChild(s);
    } catch (e) {
      console.error("[AgyPluginHost] Failed to load agy_error_hints.js:", e);
    }
  }
  window.__agyLoadErrorHints = loadErrorHints;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function() {
      loadDashboardUi();
      loadErrorHints();
    }, { once: true });
  } else {
    loadDashboardUi();
    loadErrorHints();
  }

  // Provide host endpoints & token discovery for inline telemetry/dashboard plugins
  window.addEventListener("DOMContentLoaded", function() {
    console.log("[AgyPluginHost] ready. Host origin:", window.location.origin);
    loadDashboardUi();
    loadErrorHints();
  });
})();
