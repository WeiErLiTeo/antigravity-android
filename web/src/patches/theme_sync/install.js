/**
 * patches/theme_sync/install.js - observe theme, overlay DOM, and lifecycle events.
 */
var OVERLAY_NODE_SEL = '[role="dialog"],[data-testid="bottom-sheet"],[data-testid="bottom-sheet-backdrop"],[data-testid*="overlay"],[data-testid*="sidebar"],[data-testid*="popover"],[role="menu"],[role="listbox"],.aux-drawer-popup,.aux-drawer-backdrop,#agy-pulse-sheet,#agy-pulse-backdrop,#agy-shield';
var IGNORED_BODY_IDS = {
  'agy-copy-toast': 1,
  'agy-mobile-update-pill': 1
};
var settledTimer = 0;
var lastSampleAt = 0;
var lastThemeAttrSig = '';

function isUiBusy() {
  return typeof window !== 'undefined' && (window.__agyScrollingActive || window.__agyTypingActive);
}

function computeThemeAttrSig() {
  var h = doc.documentElement;
  var b = doc.body;
  var hdt = h ? (h.getAttribute('data-theme') || '') : '';
  var bdt = b ? ((b.getAttribute('data-theme') || '') + '|' + (b.getAttribute('data-agy-theme') || '')) : '';
  var hbg = (h && h.style) ? (h.style.getPropertyValue('--background') || h.style.backgroundColor || '') : '';
  var bbg = (b && b.style) ? (b.style.getPropertyValue('--background') || b.style.backgroundColor || '') : '';
  var hcls = '';
  if (h && h.className && typeof h.className === 'string') {
    var parts = h.className.split(/\s+/);
    for (var i = 0; i < parts.length; i++) {
      var c = parts[i];
      if (!c) continue;
      if (c === 'dark' || c === 'light' || c.indexOf('theme') >= 0 || c.indexOf('preset') >= 0) {
        hcls += c + ' ';
      }
    }
  }
  return hdt + '|' + bdt + '|' + hbg + '|' + bbg + '|' + hcls;
}

function runBarsCheck() {
  if (doc.hidden) return;
  if (isUiBusy()) {
    scheduleBarsOnly(260);
    return;
  }
  lastSampleAt = Date.now();
  pushVisualBars(resolveTheme());
}

function scheduleBarsOnly(delay) {
  if (settledTimer) clearTimeout(settledTimer);
  settledTimer = setTimeout(function () {
    settledTimer = 0;
    runBarsCheck();
  }, delay == null ? 180 : delay);
}

function scheduleSettledSync() {
  notify();
  scheduleBarsOnly(180);
}

var domRaf = 0;
function queueDomSync() {
  if (isUiBusy()) return;
  if (domRaf) return;
  domRaf = window.requestAnimationFrame ? window.requestAnimationFrame(function () {
    domRaf = 0;
    if (isUiBusy()) {
      scheduleBarsOnly(260);
      return;
    }
    notify();
    if (Date.now() - lastSampleAt >= 220) scheduleBarsOnly(140);
  }) : setTimeout(function () {
    domRaf = 0;
    if (!isUiBusy()) scheduleSettledSync();
  }, 16);
}

function isIgnoredOverlayNode(n) {
  if (!n || n.nodeType !== 1) return true;
  if (n.id && IGNORED_BODY_IDS[n.id]) return true;
  return false;
}

function isOverlayNode(n) {
  if (!n || n.nodeType !== 1 || isIgnoredOverlayNode(n)) return false;
  return !!(n.matches && n.matches(OVERLAY_NODE_SEL));
}

function hasOverlayMutation(list) {
  if (isUiBusy()) return false;
  for (var i = 0; i < list.length; i++) {
    var m = list[i];
    if (m.type === 'attributes') {
      if (isOverlayNode(m.target)) return true;
      continue;
    }
    var ad = m.addedNodes, rm = m.removedNodes;
    for (var a = 0; a < ad.length; a++) {
      var an = ad[a];
      if (an.nodeType !== 1 || isIgnoredOverlayNode(an)) continue;
      if (isOverlayNode(an)) return true;
      if (an.querySelector && !an.closest('[data-testid="agent-turn"],[data-testid="cascade-step"],[data-testid="agent-input-box"]') && an.querySelector(OVERLAY_NODE_SEL)) return true;
    }
    for (var r = 0; r < rm.length; r++) {
      if (rm[r].nodeType === 1 && isOverlayNode(rm[r])) return true;
    }
  }
  return false;
}

function install() {
  if (state.installed) return;
  state.installed = true;
  lastThemeAttrSig = computeThemeAttrSig();

  if (window.MutationObserver && doc.documentElement) {
    try {
      state.observer = new MutationObserver(function () {
        var nextSig = computeThemeAttrSig();
        if (nextSig === lastThemeAttrSig) return;
        lastThemeAttrSig = nextSig;
        state.lastBars = null;
        scheduleSettledSync();
      });
      state.observer.observe(doc.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'style', 'data-theme']
      });
      var bindBody = function () {
        if (!doc.body) return;
        if (state.observer) {
          state.observer.observe(doc.body, {
            attributes: true,
            attributeFilter: ['class', 'style', 'data-theme', 'data-agy-theme']
          });
        }
        if (!state.domObserver) {
          state.domObserver = new MutationObserver(function (list) {
            if (hasOverlayMutation(list)) queueDomSync();
          });
          state.domObserver.observe(doc.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class', 'data-state', 'open', 'aria-hidden', 'hidden']
          });
        }
        lastThemeAttrSig = computeThemeAttrSig();
        scheduleSettledSync();
      };
      if (doc.body) bindBody();
      else if (doc.addEventListener) doc.addEventListener('DOMContentLoaded', bindBody);
    } catch (e) { /* ignore */ }
  }

  try {
    if (!state.storageBound) {
      window.addEventListener('storage', function () { state.lastBars = null; scheduleSettledSync(); }, false);
      window.addEventListener('resize', function () {
        state.lastBars = null;
        pushVisualBars(resolveTheme());
        if (!window.__agyTypingActive) queueDomSync();
      }, { passive: true });
      window.addEventListener('popstate', function () { scheduleSettledSync(); }, { passive: true });
      window.addEventListener('hashchange', function () { scheduleSettledSync(); }, { passive: true });
      window.addEventListener('transitionend', function (ev) {
        if (!isUiBusy() && isOverlayNode(ev && ev.target)) scheduleBarsOnly(60);
      }, { passive: true, capture: true });
      window.addEventListener('animationend', function (ev) {
        if (!isUiBusy() && isOverlayNode(ev && ev.target)) scheduleBarsOnly(60);
      }, { passive: true, capture: true });
      window.addEventListener('agy:brand-changed', function () {
        state.lastBars = null;
        pushVisualBars(resolveTheme());
        scheduleSettledSync();
      });
      doc.addEventListener('click', function (ev) {
        var t = ev && ev.target;
        if (t && t.closest && t.closest('[data-testid="agent-input-box"] [contenteditable="true"], textarea, input')) return;
        scheduleBarsOnly(220);
      }, { passive: true, capture: true });
      doc.addEventListener('visibilitychange', function () {
        if (doc.visibilityState === 'visible') {
          state.lastBars = null;
          scheduleSettledSync();
        }
      });
      window.addEventListener('focus', function () {
        if (window.__agyTypingActive) return;
        state.lastBars = null;
        scheduleSettledSync();
      }, { passive: true });
      window.addEventListener('pageshow', function () { state.lastBars = null; scheduleSettledSync(); }, { passive: true });
      window.addEventListener('agy:host-resume', function () { state.lastBars = null; scheduleSettledSync(); });
      state.storageBound = true;
    }
    if (window.matchMedia) {
      var mql = window.matchMedia('(prefers-color-scheme: dark)');
      var onMqlChange = function () { state.lastBars = null; scheduleSettledSync(); };
      if (mql.addEventListener) mql.addEventListener('change', onMqlChange);
      else if (mql.addListener) mql.addListener(onMqlChange);
    }
  } catch (e) { /* ignore */ }

  scheduleSettledSync();
}
