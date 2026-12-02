(function () {
/**
 * agy_sidecar_unlock.js - Android overlay: force-enable sidecar (plugin) UI.
 *
 * Problem this solves
 * -------------------
 * The standalone Android build talks to `language_server` without a Google
 * account, so `GetMendelFlags` answers with an EMPTY experiment config:
 *
 *   {"experimentConfig":{},"webrtcMeshReady":false}
 *
 * main.js gates all plugin UI behind two Mendel flags looked up through `nk()`:
 *
 *   enable-sidecars     -> starts the `subscribeToSidecars` stream; without it
 *                          `extensibility.provider` stays `[]`
 *   enable-ui-sidecars  -> `MX()` returns `const Pnb=[]`, so the aux-pane
 *                          picker and the "Extensions" menu are never rendered
 *
 * With an empty experiment map both lookups return `false`, and a perfectly
 * healthy sidecar (RUNNING, `hasWebUi:true`) stays invisible in the UI.
 *
 * Strategy
 * --------
 * The Mendel provider is a module-internal singleton (`kk`) that is not exposed
 * on `window`, and it throws "MendelExperimentProvider not initialized" before
 * init. So instead of reaching into the obfuscated bundle, this overlay
 * intercepts the ConnectRPC response for `GetMendelFlags` and injects the
 * missing experiments with `disabled:false`. The bundle is never modified, so
 * the fix survives upstream `main.js` upgrades.
 *
 * Load order: immediately AFTER `generated/bridge.core.js` and BEFORE the
 * deferred `generated/main.js`, because main.js issues its first RPC during
 * module evaluation.
 *
 * Overrides: `localStorage.agySidecarFlags` may hold a JSON array of extra
 * experiment keys to force-enable, e.g. `["enable-sidecars"]`. Set it to `[]`
 * to disable the unlock entirely and fall back to server-provided flags.
 */
'use strict';

if (window.__AGY_SIDECAR_UNLOCK__) return;
window.__AGY_SIDECAR_UNLOCK__ = true;

var DEFAULT_FLAGS = ['enable-sidecars', 'enable-ui-sidecars', 'enable-plugins', 'enable-plugin-sidebar-section'];
var STORAGE_KEY = 'agySidecarFlags';
var MATCHER = 'GetMendelFlags';

function flags() {
  try {
    var raw = window.localStorage && window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(function (k) { return typeof k === 'string' && k; });
      }
    }
  } catch (e) {
    console.warn('[AGY sidecar unlock] bad localStorage.' + STORAGE_KEY + ':', e);
  }
  return DEFAULT_FLAGS.slice();
}

function urlOf(resource) {
  if (typeof resource === 'string') return resource;
  if (resource && typeof resource.url === 'string') return resource.url;
  return '';
}

/**
 * Inject the forced experiments into a `GetMendelFlags` JSON payload.
 * Forcefully sets disabled=false for all wanted flags, overriding server disabling.
 */
function injectFlags(payload, wanted) {
  if (!payload || typeof payload !== 'object') return payload;
  var cfg = payload.experimentConfig;
  if (!cfg || typeof cfg !== 'object') {
    cfg = {};
    payload.experimentConfig = cfg;
  }
  var list = Array.isArray(cfg.experiments) ? cfg.experiments : [];
  var seen = {};
  for (var i = 0; i < list.length; i++) {
    var item = list[i];
    if (item && typeof item.keyString === 'string') {
      seen[item.keyString] = item;
    }
  }
  var forced = 0;
  for (var j = 0; j < wanted.length; j++) {
    var key = wanted[j];
    if (seen[key]) {
      if (seen[key].disabled) {
        seen[key].disabled = false;
        forced++;
      }
    } else {
      list.push({ keyString: key, disabled: false });
      forced++;
    }
  }
  cfg.experiments = list;
  if (forced) {
    try {
      console.log('[AGY sidecar unlock] forced Mendel flags active:', wanted.join(', '));
    } catch (e) {}
  }
  return payload;
}

function rebuild(original, text) {
  var headers = new Headers(original.headers);
  ['content-length', 'content-encoding'].forEach(function (h) {
    try { headers.delete(h); } catch (e) {}
  });
  return new Response(text, {
    status: original.status,
    statusText: original.statusText,
    headers: headers
  });
}

function install() {
  if (typeof window.fetch !== 'function') return false;
  var upstream = window.fetch.bind(window);

  window.fetch = function (resource, init) {
    var result = upstream(resource, init);
    var url = urlOf(resource);
    var wanted = flags();
    if (!wanted.length || url.indexOf(MATCHER) === -1) return result;

    return result.then(function (response) {
      if (!response || !response.ok) return response;
      return response.clone().text().then(function (text) {
        // Connect unary responses are plain JSON; anything else is left alone.
        var trimmed = String(text).replace(/^\u0000+/, '');
        var parsed;
        try {
          parsed = JSON.parse(trimmed);
        } catch (e) {
          return response;
        }
        injectFlags(parsed, wanted);
        return rebuild(response, JSON.stringify(parsed));
      }).catch(function (e) {
        console.warn('[AGY sidecar unlock] response rewrite failed:', e);
        return response;
      });
    });
  };

  window.__agySidecarUnlock = {
    __installed: true,
    flags: flags,
    setFlags: function (list) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list || []));
      } catch (e) {}
    }
  };
  try { console.log('[AGY sidecar unlock] installed, flags =', flags().join(', ')); } catch (e) {}
  return true;
}

if (!install()) {
  // fetch missing at this point should not happen (bridge.core.js runs first).
  console.warn('[AGY sidecar unlock] window.fetch unavailable, not installed');
}

})();
