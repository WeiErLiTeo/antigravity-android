/**
 * patches/web_optimizations/public-api.js - install and expose.
 */
var global = window;

if (global.__AG_WEB_OPTIMIZATIONS__) return;
global.__AG_WEB_OPTIMIZATIONS__ = true;

var doc = global.document;
if (!doc) return;

installTaps(doc);
installViewport(global, doc);
installGpu(doc);

global.__agWebOptimizations = { installed: true };

/**
 * Native notifications bridge via window.Android.postNotification / AgyShade.
 */
try {
  var _shadeClickCbs = [];
  global.nativeNotifications = {
    send: function(opts) {
      try {
        if (!opts) return Promise.resolve();
        if (typeof document !== "undefined" && !document.hidden) return Promise.resolve();
        var cascadeId = (opts.payload && opts.payload.cascadeId) || opts.id || "";
        var title = opts.title || "Antigravity";
        var body = opts.body || "";
        var id = String(opts.id || "");
        var isFinished = id.indexOf("agent-finished-") === 0;
        var needsAction = !isFinished && !!opts.payload &&
          (opts.payload.needsAction === true || opts.payload.type === "request_action");
        if (window.AgyShade && typeof window.AgyShade.notify === "function") {
          window.AgyShade.notify(cascadeId, title, body, !!needsAction);
        } else if (window.Android && typeof window.Android.postNotification === "function") {
          window.Android.postNotification(title, body, cascadeId || id || "agent");
        }
      } catch(e) {}
      return Promise.resolve();
    },
    onClicked: function(cb) {
      if (typeof cb === "function") _shadeClickCbs.push(cb);
    },
    openSystemPreferences: function() {
      try {
        if (window.AgyShade && typeof window.AgyShade.openSystemPreferences === "function") {
          window.AgyShade.openSystemPreferences();
        } else if (window.Android && typeof window.Android.openAppSettings === "function") {
          window.Android.openAppSettings();
        }
      } catch(e) {}
      return Promise.resolve();
    },
    clearNotifications: function() {
      try {
        if (window.AgyShade && typeof window.AgyShade.cancelAll === "function") {
          window.AgyShade.cancelAll();
        }
      } catch(e) {}
      return Promise.resolve();
    }
  };
  global.__agyTriggerNotificationClick = function(cascadeId) {
    for (var i = 0; i < _shadeClickCbs.length; i++) {
      try { _shadeClickCbs[i]({ cascadeId: cascadeId }); } catch(e) {}
    }
  };
} catch(e) {}
