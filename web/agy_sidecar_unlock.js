(function () {
/**
 * agy_sidecar_unlock.js - Android overlay: force-enable sidecar (plugin) UI.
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
        var trimmed = String(text).replace(/^\u0000+/, '');
        var parsed;
        try {
          parsed = JSON.parse(trimmed);
        } catch (e) {
          return response;
        }
        injectFlags(parsed, wanted);
        return rebuild(response, JSON.stringify(parsed));
      }).catch(function () {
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
  return true;
}

install();
})();
