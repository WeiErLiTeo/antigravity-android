/**
 * patches/provider_model_groups.js
 * - Group third-party provider models by connection name (preserving original casing).
 * - Hide internal __agyr__<connId>__ routing prefixes in the model selector & composer trigger.
 * - Display an inline clickable thinking-effort badge on the right side of each third-party model row.
 */
'use strict';

if (window.__agyProviderModelGroupsPatch) return;
window.__agyProviderModelGroupsPatch = true;

function decodeRouteModel(label) {
  var s = String(label || '');
  if (s.indexOf('__agyr__') !== 0) return null;
  var sep = s.indexOf('__', 8);
  if (sep <= 8) return null;
  return { connId: s.slice(8, sep), model: s.slice(sep + 2) };
}

function displayModelName(label) {
  var dec = decodeRouteModel(label);
  return dec ? dec.model : String(label == null ? '' : label);
}

function isZhUI() {
  try {
    if (window.__agyI18n && typeof window.__agyI18n.getLanguage === 'function') {
      return window.__agyI18n.getLanguage() === 'zh';
    }
    var attr = document.documentElement && document.documentElement.getAttribute('data-agy-language');
    if (attr) return attr !== 'en';
  } catch (_) {}
  return true;
}

function effortLabel(lv) {
  var zh = isZhUI();
  var k = String(lv || '').trim().toLowerCase();
  if (!k) return zh ? '默认' : 'Default';
  if (k === 'none' || k === 'off' || k === 'disabled') return zh ? '关闭' : 'Off';
  if (k === 'minimal') return zh ? '极低' : 'Min';
  if (k === 'low') return zh ? '低' : 'Low';
  if (k === 'medium') return zh ? '中' : 'Med';
  if (k === 'high') return zh ? '高' : 'High';
  if (k === 'xhigh') return zh ? '超高' : 'XHigh';
  if (k === 'max') return zh ? '最大' : 'Max';
  return k;
}

function effortPalette(lv) {
  var k = String(lv || '').trim().toLowerCase();
  if (!k) return { bg: 'rgba(127, 127, 127, 0.14)', fg: 'var(--muted-foreground, #9aa0a6)', bd: 'rgba(127, 127, 127, 0.25)' };
  if (k === 'none' || k === 'off' || k === 'disabled') return { bg: 'rgba(127, 127, 127, 0.12)', fg: 'var(--muted-foreground, #8e8e93)', bd: 'rgba(127, 127, 127, 0.22)' };
  if (k === 'minimal' || k === 'low') return { bg: 'rgba(56, 189, 248, 0.14)', fg: '#38bdf8', bd: 'rgba(56, 189, 248, 0.32)' };
  if (k === 'medium') return { bg: 'rgba(52, 211, 153, 0.14)', fg: '#34d399', bd: 'rgba(52, 211, 153, 0.32)' };
  if (k === 'high') return { bg: 'rgba(251, 191, 36, 0.16)', fg: '#fbbf24', bd: 'rgba(251, 191, 36, 0.36)' };
  if (k === 'xhigh' || k === 'max') return { bg: 'rgba(249, 115, 22, 0.18)', fg: '#fb923c', bd: 'rgba(249, 115, 22, 0.40)' };
  return { bg: 'rgba(127, 127, 127, 0.14)', fg: 'var(--foreground, inherit)', bd: 'rgba(127, 127, 127, 0.28)' };
}

function loadRawConfig() {
  try {
    var raw = window.AgyProviders && typeof window.AgyProviders.load === 'function'
      ? window.AgyProviders.load()
      : localStorage.getItem('agyProviders') || '';
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return null;
}

function findProviderSpec(label) {
  if (!label) return null;
  try {
    var specs = typeof window.__agyProviderSpecs === 'function' ? window.__agyProviderSpecs() : [];
    for (var i = 0; i < specs.length; i++) {
      if (specs[i].label === label || specs[i].modelName === label) return specs[i];
    }
  } catch (_) {}

  var cfg = loadRawConfig();
  if (!cfg || !Array.isArray(cfg.connections)) return null;
  var dec = decodeRouteModel(label);
  var targetModel = dec ? dec.model : label;
  for (var ci = 0; ci < cfg.connections.length; ci++) {
    var conn = cfg.connections[ci];
    if (!conn || conn.id === '__agy_relay__') continue;
    if (dec && conn.id !== dec.connId) continue;
    if (conn.selected && conn.selected.indexOf(targetModel) >= 0) {
      var t = conn.type || 'openai';
      var md = (conn.modelMeta && conn.modelMeta[targetModel]) || {};
      return {
        label: label,
        displayLabel: targetModel,
        connId: conn.id,
        provider: conn.name || (t === 'openai' ? 'OpenAI-compatible' : t === 'anthropic' ? 'Claude (Anthropic)' : 'Gemini-compatible'),
        providerType: t,
        thinking: md.thinking !== false,
        efforts: Array.isArray(md.efforts) && md.efforts.length ? md.efforts.slice() : null,
        effort: typeof md.effort === 'string' && md.effort ? md.effort : null
      };
    }
  }
  return null;
}

function getProviderMeta(label) {
  var spec = findProviderSpec(label);
  if (spec) {
    return {
      key: spec.connId || spec.provider || spec.providerName || '',
      name: spec.provider || spec.providerName || ''
    };
  }
  try {
    if (typeof window.__agyGetProviderName === 'function') {
      var p = window.__agyGetProviderName(label);
      if (p && p !== 'Custom') {
        var dec = decodeRouteModel(label);
        return { key: (dec && dec.connId) || p, name: p };
      }
    }
  } catch (_) {}
  return null;
}

function buildEffortCycle(spec) {
  if (!spec || spec.thinking === false) return null;
  var base;
  if (Array.isArray(spec.efforts) && spec.efforts.length) {
    base = spec.efforts.slice();
    if (base.length === 1 && (base[0] === 'none' || base[0] === 'off')) {
      return null;
    }
    if (base.indexOf('none') < 0 && base.indexOf('off') < 0 && base.indexOf('disabled') < 0) {
      base.unshift('none');
    }
  } else if (spec.providerType === 'gemini') {
    base = ['none', 'low', 'high'];
  } else {
    base = ['none', 'low', 'medium', 'high', 'max'];
  }
  var cycle = [''];
  var seen = { '': 1 };
  for (var i = 0; i < base.length; i++) {
    var lv = String(base[i] || '').trim().toLowerCase();
    if (!lv || seen[lv]) continue;
    seen[lv] = 1;
    cycle.push(lv);
  }
  if (spec.effort) {
    var cur = String(spec.effort).trim().toLowerCase();
    if (cur && !seen[cur]) cycle.push(cur);
  }
  return cycle.length > 1 ? cycle : null;
}

function styleEffortPill(pill, effortVal) {
  var pal = effortPalette(effortVal);
  pill.setAttribute('data-level', effortVal || 'default');
  pill.setAttribute('data-agy-no-translate', '1');
  pill.textContent = effortLabel(effortVal);
  pill.style.cssText =
    'margin-left:auto;margin-right:6px;flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;' +
    'min-height:26px;min-width:40px;padding:2px 9px;border-radius:999px;font-size:11.5px;font-weight:600;line-height:1.1;' +
    'letter-spacing:0.01em;white-space:nowrap;cursor:pointer;user-select:none;-webkit-tap-highlight-color:transparent;' +
    'background:' + pal.bg + ';color:' + pal.fg + ';border:1px solid ' + pal.bd + ';transition:opacity .12s ease,transform .1s ease;';
}

function attachRowEnhancements(item, rawLabel) {
  var cleanName = displayModelName(rawLabel);
  var tr = item.querySelector('.truncate');
  if (tr && cleanName && tr.textContent !== cleanName) {
    tr.textContent = cleanName;
  }
  // Ensure the left label container shrinks cleanly so the right effort badge never wraps/overlaps
  var leftWrap = tr && tr.parentElement;
  if (leftWrap && leftWrap !== item) {
    leftWrap.style.flex = '1 1 auto';
    leftWrap.style.minWidth = '0';
  }

  var spec = findProviderSpec(rawLabel);
  var cycle = buildEffortCycle(spec);
  var existing = item.querySelector('[data-agy-effort-pill="1"]');
  if (!cycle) {
    if (existing) existing.remove();
    return;
  }

  var currentEffort = (spec && typeof spec.effort === 'string') ? spec.effort.trim().toLowerCase() : '';
  var pill = existing;
  if (!pill) {
    pill = document.createElement('span');
    pill.setAttribute('role', 'button');
    pill.setAttribute('tabindex', '0');
    pill.setAttribute('data-agy-effort-pill', '1');
    pill.setAttribute('data-model-route', rawLabel);
    pill.setAttribute('aria-label', isZhUI() ? '切换思考强度' : 'Switch thinking effort');

    var stopOnly = function (ev) {
      ev.stopPropagation();
    };
    var onCycle = function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      var routeKey = pill.getAttribute('data-model-route') || rawLabel;
      var latestSpec = findProviderSpec(routeKey);
      var latestCycle = buildEffortCycle(latestSpec);
      if (!latestCycle || !latestCycle.length) return;
      var cur = (latestSpec && typeof latestSpec.effort === 'string') ? latestSpec.effort.trim().toLowerCase() : '';
      var idx = latestCycle.indexOf(cur);
      var next = latestCycle[(idx + 1) % latestCycle.length];
      try {
        if (typeof window.__agySetCustomEffort === 'function') {
          window.__agySetCustomEffort(routeKey, next);
        }
      } catch (_) {}
      styleEffortPill(pill, next);
    };

    pill.addEventListener('pointerdown', stopOnly);
    pill.addEventListener('pointerup', stopOnly);
    pill.addEventListener('mousedown', stopOnly);
    pill.addEventListener('mouseup', stopOnly);
    pill.addEventListener('touchstart', stopOnly, { passive: true });
    pill.addEventListener('touchend', stopOnly, { passive: true });
    pill.addEventListener('click', onCycle);
    pill.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') onCycle(ev);
    });

    // Place pill right before any trailing checkmark icon (svg / google-symbols), or at end of row
    var trailing = null;
    var kids = item.children;
    if (kids && kids.length > 1) {
      var last = kids[kids.length - 1];
      if (last && (last.tagName === 'svg' || last.tagName === 'SVG' || (last.className && String(last.className).indexOf('shrink-0') >= 0))) {
        trailing = last;
      }
    }
    if (trailing && trailing.parentNode === item) {
      item.insertBefore(pill, trailing);
    } else {
      item.appendChild(pill);
    }
  } else {
    pill.setAttribute('data-model-route', rawLabel);
  }
  styleEffortPill(pill, currentEffort);
}

function cleanTriggerButton() {
  try {
    var btn = document.querySelector('[data-testid="model-selector-trigger"]');
    if (!btn) return;
    var walk = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT, null, false);
    var node;
    while ((node = walk.nextNode())) {
      var val = node.nodeValue || '';
      if (val.indexOf('__agyr__') >= 0) {
        node.nodeValue = val.replace(/__agyr__[^_\s]+__/g, '');
      }
    }
  } catch (_) {}
}

function applySeparators(panel) {
  if (!panel) return;
  var items = Array.prototype.slice.call(panel.querySelectorAll('[data-testid="model-selector-item"], [data-testid="model-selector-custom-item"], .group.relative'));
  var seen = {};
  var enhanced = [];
  for (var i = 0; i < items.length; i++) {
    var item = items[i];
    var actionEl = item.getAttribute('data-model-label') ? item : (item.querySelector('[data-model-label]') || item);
    var label = actionEl.getAttribute('data-model-label');
    if (!label) {
      var tr = actionEl.querySelector('.truncate');
      if (tr) label = (tr.textContent || '').trim();
    }
    if (!label) continue;

    var isCustom = actionEl.getAttribute('data-testid') === 'model-selector-custom-item' || label.indexOf('__agyr__') === 0;
    if (isCustom && enhanced.indexOf(actionEl) < 0) {
      enhanced.push(actionEl);
      try { attachRowEnhancements(actionEl, label); } catch (_) {}
    }

    var meta = getProviderMeta(label);
    if (!meta || !meta.name || seen[meta.key]) continue;
    seen[meta.key] = true;

    var targetRow = item.classList && item.classList.contains('relative') ? item : (item.closest('.group.relative') || item);
    if (!targetRow || !targetRow.parentNode) continue;

    var sep = document.createElement('div');
    sep.setAttribute('data-agy-provider-sep', '1');
    sep.className = 'agy-provider-separator';
    sep.style.cssText = 'padding: 8px 12px 4px; font-size: 11px; font-weight: 700; color: var(--muted-foreground, #8e8e93); letter-spacing: 0.03em; border-top: 1px solid rgba(127, 127, 127, 0.18); margin-top: 6px; margin-bottom: 2px; user-select: none; pointer-events: none;';
    sep.textContent = meta.name;
    targetRow.parentNode.insertBefore(sep, targetRow);
  }
}

function panelSignature(panel) {
  var items = panel.querySelectorAll('[data-testid="model-selector-item"], [data-testid="model-selector-custom-item"], .group.relative');
  var parts = [];
  for (var i = 0; i < items.length; i++) {
    var l = items[i].getAttribute('data-model-label');
    if (!l) {
      var tr = items[i].querySelector('.truncate');
      if (tr) l = (tr.textContent || '').trim();
    }
    if (l) parts.push(l);
  }
  return parts.join('|');
}

var lastSig = null;
var panelPollTimer = 0;
function stopPanelPoll() {
  if (panelPollTimer) {
    clearInterval(panelPollTimer);
    panelPollTimer = 0;
  }
}
function ensurePanelPoll() {
  if (!panelPollTimer) {
    panelPollTimer = setInterval(tick, 1800);
  }
}
function tick(force) {
  if (document.hidden || window.__agyScrollingActive || window.__agyTypingActive) return;
  cleanTriggerButton();
  var panel = document.querySelector('[data-testid="model-selector-panel"]');
  if (!panel || (panel.closest && panel.closest('[hidden],[inert],[data-closed],[data-ending-style]'))) {
    lastSig = null;
    stopPanelPoll();
    return;
  }
  ensurePanelPoll();
  var sig = panelSignature(panel);
  if (!force && sig === lastSig && panel.querySelector('[data-agy-provider-sep="1"]')) {
    // Still keep clean names & effort pills fresh if React re-rendered a row text node
    var customItems = panel.querySelectorAll('[data-testid="model-selector-custom-item"]');
    for (var ci = 0; ci < customItems.length; ci++) {
      var rawL = customItems[ci].getAttribute('data-model-label');
      if (rawL) {
        try { attachRowEnhancements(customItems[ci], rawL); } catch (_) {}
      }
    }
    return;
  }
  lastSig = sig;

  var olds = panel.querySelectorAll('[data-agy-provider-sep="1"]');
  for (var i = 0; i < olds.length; i++) olds[i].remove();
  try { applySeparators(panel); } catch (e) {}
}

var scheduled = false;
function hasRelevantMutation(list) {
  for (var i = 0; i < list.length; i++) {
    var tgt = list[i].target;
    if (tgt && tgt.nodeType === 1) {
      if (tgt.isContentEditable || tgt.tagName === 'TEXTAREA' || tgt.tagName === 'INPUT') continue;
      if (tgt.closest && tgt.closest('[data-testid="agent-turn"],[data-testid="agent-input-box"]')) continue;
    }
    var ad = list[i].addedNodes;
    for (var j = 0; j < ad.length; j++) if (ad[j].nodeType === 1) return true;
  }
  return false;
}
function schedule(list) {
  if (scheduled || document.hidden || window.__agyScrollingActive || window.__agyTypingActive) return;
  if (list && !hasRelevantMutation(list)) return;
  scheduled = true;
  requestAnimationFrame(function () { scheduled = false; tick(false); });
}

try {
  var observer = new MutationObserver(function (list) { schedule(list); });
  observer.observe(document.body || document.documentElement, {
    childList: true,
    subtree: true
  });
} catch (e) {}

window.addEventListener('agy-providers-updated', function () {
  lastSig = null;
  tick(true);
});

document.addEventListener('click', function (ev) {
  var tgt = ev.target;
  if (tgt && tgt.closest && tgt.closest('[data-testid="model-selector-custom-item"]')) {
    setTimeout(cleanTriggerButton, 40);
    setTimeout(cleanTriggerButton, 180);
  }
}, true);

document.addEventListener('visibilitychange', function () {
  if (document.hidden) stopPanelPoll();
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function () { tick(true); });
} else {
  tick(true);
}

window.__agyAddSeparators = applySeparators;
