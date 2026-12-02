/**
 * agy_phone_ui.js - Mounts the native "手机操控（无障碍与悬浮窗）" section inside
 * Settings -> Application (#agy-application-settings-anchor), backed by
 * com.agy.phone.* via window.Android.
 */
(function () {
  'use strict';

  var SECTION_ID = 'agy-settings-phone-section';
  var PROTECTED_PRESETS = [
    { pkg: 'com.tencent.mm', label: '微信' },
    { pkg: 'com.eg.android.AlipayGphone', label: '支付宝' },
    { pkg: 'com.unionpay', label: '云闪付' },
    { pkg: 'com.chinamworld.main', label: '建设银行' },
    { pkg: 'com.icbc', label: '工商银行' },
    { pkg: 'com.cmbchina.ccd.pluto.cmbActivity', label: '招商银行' }
  ];

  var CONFIRM_MODES = [
    { id: 'SENSITIVE_ONLY', label: '仅敏感操作确认（推荐）' },
    { id: 'EVERY_WRITE', label: '每次点击/输入前都确认' },
    { id: 'AUTO_HARD_ONLY', label: '仅系统安装/权限页确认' }
  ];

  var lastState = null;
  var rafPending = false;
  var toastTimer = null;

  function readState() {
    try {
      if (window.Android && typeof window.Android.getPhoneControlState === 'function') {
        var raw = window.Android.getPhoneControlState();
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            lastState = parsed;
          }
        }
      }
    } catch (e) {}
    return lastState;
  }

  function updateConfig(patch) {
    try {
      if (window.Android && typeof window.Android.setPhoneControlConfig === 'function') {
        var raw = window.Android.setPhoneControlConfig(JSON.stringify(patch));
        if (raw) {
          lastState = JSON.parse(raw);
        }
      }
    } catch (e) {}
    renderSection();
  }

  function showInlineHint(msg, isWarn) {
    var el = document.getElementById('agy-phone-inline-hint');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    el.style.color = isWarn ? '#f59e0b' : '#60a5fa';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      var cur = document.getElementById('agy-phone-inline-hint');
      if (cur) cur.style.display = 'none';
    }, 3600);
  }

  function makeBadge(id, text) {
    var span = document.createElement('span');
    span.id = id;
    span.className = 'text-[10px] font-semibold leading-none px-2 py-1 rounded-full select-none border border-border';
    span.textContent = text;
    return span;
  }

  function styleBadge(el, ok, okText, offText, warnOnly) {
    if (!el) return;
    el.textContent = ok ? okText : offText;
    if (ok) {
      el.style.background = 'rgba(16, 185, 129, 0.14)';
      el.style.color = '#34d399';
      el.style.borderColor = 'rgba(16, 185, 129, 0.35)';
    } else if (warnOnly) {
      el.style.background = 'rgba(148, 163, 184, 0.12)';
      el.style.color = '#94a3b8';
      el.style.borderColor = 'rgba(148, 163, 184, 0.25)';
    } else {
      el.style.background = 'rgba(245, 158, 11, 0.14)';
      el.style.color = '#fbbf24';
      el.style.borderColor = 'rgba(245, 158, 11, 0.35)';
    }
  }

  function makeBtn(id, text, onClick, primary) {
    var btn = document.createElement('button');
    btn.id = id;
    btn.type = 'button';
    btn.textContent = text;
    btn.className = primary
      ? 'px-3 py-1.5 rounded-full text-xs font-medium bg-primary text-primary-foreground hover:opacity-90 border border-transparent cursor-pointer'
      : 'px-3 py-1.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground hover:opacity-90 border border-border cursor-pointer';
    btn.addEventListener('click', onClick);
    return btn;
  }

  function makeToggleRow(id, title, subtitle, onChange) {
    var row = document.createElement('label');
    row.setAttribute('for', id);
    row.className = 'py-2.5 px-3 w-full flex items-center justify-between gap-3 cursor-pointer select-none';

    var left = document.createElement('div');
    left.className = 'flex-1 min-w-[180px] flex flex-col gap-0.5';
    var t = document.createElement('span');
    t.className = 'text-sm';
    t.textContent = title;
    var d = document.createElement('span');
    d.className = 'text-xs text-muted-foreground';
    d.textContent = subtitle;
    left.appendChild(t);
    left.appendChild(d);

    var inp = document.createElement('input');
    inp.id = id;
    inp.type = 'checkbox';
    inp.style.cssText = 'width:16px;height:16px;accent-color:#3b82f6;cursor:pointer;flex-shrink:0;margin:0;';
    inp.addEventListener('change', function () {
      onChange(!!inp.checked);
    });

    row.appendChild(left);
    row.appendChild(inp);
    return row;
  }

  function buildSection() {
    var sec = document.createElement('div');
    sec.id = SECTION_ID;
    sec.className = 'space-y-2';

    var hdrWrap = document.createElement('div');
    hdrWrap.className = 'flex flex-col gap-1';
    var h3 = document.createElement('h3');
    h3.className = 'm-0 font-medium';
    h3.textContent = '手机操控（无障碍与悬浮窗）';
    hdrWrap.appendChild(h3);

    var card = document.createElement('div');
    card.className = 'agy-card bg-transparent rounded-xl border border-border overflow-hidden divide-y divide-border';

    // Row 1: Live status badges + quick jump buttons
    var statusRow = document.createElement('div');
    statusRow.className = 'py-3 px-3 w-full flex flex-col gap-2.5';

    var badgesWrap = document.createElement('div');
    badgesWrap.className = 'flex items-center gap-2 flex-wrap';
    badgesWrap.appendChild(makeBadge('agy-phone-badge-a11y', '无障碍：检查中'));
    badgesWrap.appendChild(makeBadge('agy-phone-badge-shizuku', 'Shizuku：检查中'));
    badgesWrap.appendChild(makeBadge('agy-phone-badge-overlay', '悬浮窗：检查中'));
    badgesWrap.appendChild(makeBadge('agy-phone-badge-mcp', 'MCP：检查中'));

    var guideBox = document.createElement('div');
    guideBox.id = 'agy-phone-guide-box';
    guideBox.className = 'text-xs text-muted-foreground leading-relaxed';
    guideBox.textContent = '推荐使用「Shizuku 一键开无障碍」自动开启并保活；若未安装 Shizuku，可手动点「1. 应用详情」→ 右上角「⋮」→「允许受限设置」，再点「2. 开启无障碍服务」。';

    var btnRow = document.createElement('div');
    btnRow.className = 'flex items-center gap-2 flex-wrap';
    btnRow.appendChild(makeBtn('agy-phone-btn-shizuku-auth', '授权 Shizuku', function () {
      try {
        if (!window.Android) return;
        var raw = window.Android.getShizukuState ? window.Android.getShizukuState() : '';
        var sh = raw ? JSON.parse(raw) : {};
        if (!sh.installed) {
          showInlineHint('当前手机未安装 Shizuku，请先安装并启动 Shizuku。', true);
          return;
        }
        if (sh.binderAlive && window.Android.requestShizukuPermission) {
          var req = window.Android.requestShizukuPermission();
          if (req) {
            showInlineHint('已弹出 Shizuku 授权提示，请在弹窗中点「始终允许」。', false);
            setTimeout(renderSection, 900);
            return;
          }
        }
        if (window.Android.openShizukuApp && window.Android.openShizukuApp()) {
          showInlineHint('已打开 Shizuku，请在 Shizuku 中确认服务已运行并授权本应用。', false);
        } else {
          showInlineHint('无法打开 Shizuku，请先手动打开 Shizuku 确认服务正在运行。', true);
        }
      } catch (e) {
        showInlineHint('请求 Shizuku 授权失败，请先打开 Shizuku 检查服务状态。', true);
      }
    }, false));
    btnRow.appendChild(makeBtn('agy-phone-btn-shizuku-a11y', 'Shizuku 一键开无障碍', function () {
      try {
        if (window.Android && typeof window.Android.enableA11yViaShizuku === 'function') {
          var resRaw = window.Android.enableA11yViaShizuku();
          var res = resRaw ? JSON.parse(resRaw) : {};
          if (res.ok) {
            showInlineHint(res.message || '已通过 Shizuku 自动开启无障碍服务！', false);
          } else {
            showInlineHint(res.message || 'Shizuku 尚未就绪，请先点「授权 Shizuku」。', true);
          }
          setTimeout(renderSection, 450);
          setTimeout(renderSection, 1400);
        }
      } catch (e) {
        showInlineHint('Shizuku 开启无障碍失败，请检查 Shizuku 是否已授权。', true);
      }
    }, true));
    btnRow.appendChild(makeBtn('agy-phone-btn-appinfo', '1. 应用详情（解除受限）', function () {
      if (window.Android && window.Android.openAppSettings) window.Android.openAppSettings();
    }, false));
    btnRow.appendChild(makeBtn('agy-phone-btn-a11y', '2. 手动开启无障碍', function () {
      if (window.Android && window.Android.openAccessibilitySettings) window.Android.openAccessibilitySettings();
    }, false));
    btnRow.appendChild(makeBtn('agy-phone-btn-overlay', '3. 悬浮窗权限（兼容层）', function () {
      if (window.Android && window.Android.openOverlaySettings) window.Android.openOverlaySettings();
    }, false));
    btnRow.appendChild(makeBtn('agy-phone-btn-preview', '预览悬浮胶囊', function () {
      if (window.Android && window.Android.previewPhoneOverlay) {
        var ok = window.Android.previewPhoneOverlay();
        if (ok) {
          showInlineHint('已弹出深色悬浮胶囊（15 秒后自动收起，长按暂停 1 秒可关闭）。', false);
        } else {
          showInlineHint('请先开启「无障碍服务」或授予「悬浮窗权限」后再预览。', true);
        }
      }
    }, false));
    btnRow.appendChild(makeBtn('agy-phone-btn-stop', '停止任务', function () {
      if (window.Android && window.Android.stopPhoneTask) {
        window.Android.stopPhoneTask();
        showInlineHint('已发送停止指令。', false);
        renderSection();
      }
    }, false));

    var hint = document.createElement('div');
    hint.id = 'agy-phone-inline-hint';
    hint.className = 'text-xs';
    hint.style.display = 'none';

    statusRow.appendChild(badgesWrap);
    statusRow.appendChild(guideBox);
    statusRow.appendChild(btnRow);
    statusRow.appendChild(hint);
    card.appendChild(statusRow);

    // Row 2: Master enable toggle + Shizuku auto-keep-alive toggle
    card.appendChild(makeToggleRow(
      'agy-phone-opt-enabled',
      '允许模型调用手机操控工具',
      '通过本地 MCP (127.0.0.1:48158) 暴露手机操控工具，配合无障碍服务执行点击/滑动/输入。',
      function (v) { updateConfig({ enabled: v }); }
    ));
    card.appendChild(makeToggleRow(
      'agy-phone-opt-shizuku-keepalive',
      '通过 Shizuku 自动开启并保活无障碍',
      '已授权 Shizuku 时，打开应用、执行手机操控前或系统自动关闭无障碍时，自动拉起无障碍服务。',
      function (v) { updateConfig({ shizukuAutoEnableA11y: v }); }
    ));

    // Row 3: Confirm mode selector
    var modeRow = document.createElement('div');
    modeRow.className = 'py-2.5 px-3 w-full flex flex-col gap-2';
    var modeTitle = document.createElement('div');
    modeTitle.className = 'flex flex-col gap-0.5';
    var mt1 = document.createElement('span');
    mt1.className = 'text-sm';
    mt1.textContent = '安全确认策略';
    var mt2 = document.createElement('span');
    mt2.className = 'text-xs text-muted-foreground';
    mt2.textContent = '系统安装器、权限授权、安全设置和密码框始终强制确认。';
    modeTitle.appendChild(mt1);
    modeTitle.appendChild(mt2);

    var modeBtns = document.createElement('div');
    modeBtns.id = 'agy-phone-mode-group';
    modeBtns.className = 'flex items-center gap-2 flex-wrap';
    CONFIRM_MODES.forEach(function (m) {
      var b = document.createElement('button');
      b.type = 'button';
      b.dataset.mode = m.id;
      b.textContent = m.label;
      b.className = 'px-2.5 py-1 rounded-full text-xs border border-border cursor-pointer';
      b.addEventListener('click', function () {
        updateConfig({ confirmMode: m.id });
      });
      modeBtns.appendChild(b);
    });
    modeRow.appendChild(modeTitle);
    modeRow.appendChild(modeBtns);
    card.appendChild(modeRow);

    // Row 4: Edge glow & Compat overlay toggles
    card.appendChild(makeToggleRow(
      'agy-phone-opt-glow',
      '运行中显示屏幕边缘呼吸光',
      '自动操作时在屏幕四周亮起柔和微光，截图前自动隐藏。',
      function (v) { updateConfig({ edgeGlow: v }); }
    ));

    card.appendChild(makeToggleRow(
      'agy-phone-opt-compat',
      '悬浮窗兼容模式（使用系统悬浮窗层）',
      '默认使用无障碍悬浮层（无需额外权限）；若在 ColorOS / realme UI 遇到胶囊无法点击，请开启此项并授予悬浮窗权限。',
      function (v) { updateConfig({ compatOverlay: v }); }
    ));

    // Row 5: Protected apps checklist
    var protRow = document.createElement('div');
    protRow.className = 'py-2.5 px-3 w-full flex flex-col gap-1.5';
    var pt = document.createElement('span');
    pt.className = 'text-sm';
    pt.textContent = '受保护应用（操作前弹窗确认，可单次放行）';
    var checks = document.createElement('div');
    checks.id = 'agy-phone-protected-list';
    checks.className = 'flex items-center gap-3 flex-wrap';

    PROTECTED_PRESETS.forEach(function (item) {
      var lbl = document.createElement('label');
      lbl.className = 'inline-flex items-center gap-1.5 text-xs select-none cursor-pointer py-0.5';
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.dataset.pkg = item.pkg;
      cb.style.cssText = 'width:14px;height:14px;accent-color:#3b82f6;cursor:pointer;margin:0;';
      cb.addEventListener('change', function () {
        var st = lastState || readState() || {};
        var cur = (st.config && Array.isArray(st.config.protectedPackages))
          ? st.config.protectedPackages.slice()
          : PROTECTED_PRESETS.map(function (p) { return p.pkg; });
        var idx = cur.indexOf(item.pkg);
        if (cb.checked && idx < 0) cur.push(item.pkg);
        if (!cb.checked && idx >= 0) cur.splice(idx, 1);
        updateConfig({ protectedPackages: cur });
      });
      var sp = document.createElement('span');
      sp.textContent = item.label;
      lbl.appendChild(cb);
      lbl.appendChild(sp);
      checks.appendChild(lbl);
    });

    protRow.appendChild(pt);
    protRow.appendChild(checks);
    card.appendChild(protRow);

    sec.appendChild(hdrWrap);
    sec.appendChild(card);
    return sec;
  }

  function renderSection() {
    if (typeof document === 'undefined') return;
    if (!window.Android || typeof window.Android.getPhoneControlState !== 'function') return;

    var container = document.getElementById('agy-application-settings-anchor');
    if (!container) return;

    var sec = document.getElementById(SECTION_ID);
    if (!sec) {
      sec = buildSection();
    }

    var backupSec = document.getElementById('agy-settings-backup-section');
    var anchorAfter = (backupSec && backupSec.parentElement === container) ? backupSec : null;
    if (sec.parentElement !== container || (anchorAfter && sec.previousSibling !== anchorAfter)) {
      container.insertBefore(sec, anchorAfter ? anchorAfter.nextSibling : null);
    }

    var st = readState() || {};
    var cfg = st.config || {};

    styleBadge(
      document.getElementById('agy-phone-badge-a11y'),
      !!st.accessibilityConnected,
      '无障碍：已连接',
      '无障碍：未开启',
      false
    );
    var sh = st.shizuku || null;
    if (!sh && window.Android && typeof window.Android.getShizukuState === 'function') {
      try { sh = JSON.parse(window.Android.getShizukuState() || '{}'); } catch (e) {}
    }
    var shOk = !!(sh && sh.binderAlive && sh.permissionGranted);
    var shOffText = !sh || !sh.installed
      ? 'Shizuku：未安装'
      : (!sh.binderAlive ? 'Shizuku：未运行/未连接' : 'Shizuku：待授权');
    styleBadge(
      document.getElementById('agy-phone-badge-shizuku'),
      shOk,
      'Shizuku：已授权',
      shOffText,
      !sh || !sh.installed
    );
    styleBadge(
      document.getElementById('agy-phone-badge-overlay'),
      !!st.overlayPermissionGranted,
      '悬浮窗：已授权',
      '悬浮窗：未授权（兼容层可选）',
      true
    );
    styleBadge(
      document.getElementById('agy-phone-badge-mcp'),
      !!st.mcpRunning,
      'MCP :48158 运行中',
      'MCP 未启动',
      false
    );

    var guide = document.getElementById('agy-phone-guide-box');
    if (guide) {
      guide.style.display = st.accessibilityConnected ? 'none' : 'block';
    }

    var enEl = document.getElementById('agy-phone-opt-enabled');
    if (enEl) enEl.checked = cfg.enabled !== false;

    var shKeepEl = document.getElementById('agy-phone-opt-shizuku-keepalive');
    if (shKeepEl) shKeepEl.checked = cfg.shizukuAutoEnableA11y !== false;

    var glowEl = document.getElementById('agy-phone-opt-glow');
    if (glowEl) glowEl.checked = cfg.edgeGlow !== false;

    var compatEl = document.getElementById('agy-phone-opt-compat');
    if (compatEl) compatEl.checked = !!cfg.compatOverlay;

    var activeMode = cfg.confirmMode || 'SENSITIVE_ONLY';
    var modeGroup = document.getElementById('agy-phone-mode-group');
    if (modeGroup) {
      var btns = modeGroup.querySelectorAll('button[data-mode]');
      for (var i = 0; i < btns.length; i++) {
        var isSel = btns[i].dataset.mode === activeMode;
        btns[i].style.background = isSel ? 'rgba(59, 130, 246, 0.18)' : 'transparent';
        btns[i].style.color = isSel ? '#60a5fa' : '';
        btns[i].style.borderColor = isSel ? 'rgba(59, 130, 246, 0.55)' : '';
        btns[i].style.fontWeight = isSel ? '600' : '400';
      }
    }

    var protSet = {};
    var protArr = Array.isArray(cfg.protectedPackages) ? cfg.protectedPackages : [];
    for (var j = 0; j < protArr.length; j++) protSet[protArr[j]] = true;
    var protWrap = document.getElementById('agy-phone-protected-list');
    if (protWrap) {
      var cbs = protWrap.querySelectorAll('input[data-pkg]');
      for (var k = 0; k < cbs.length; k++) {
        cbs[k].checked = !!protSet[cbs[k].dataset.pkg];
      }
    }
  }

  function scheduleSync() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(function () {
      rafPending = false;
      renderSection();
    });
  }

  if (typeof MutationObserver !== 'undefined') {
    var obs = new MutationObserver(function () {
      if (document.getElementById('agy-application-settings-anchor')
          && !document.getElementById(SECTION_ID)) {
        scheduleSync();
      }
    });
    if (document.body) {
      obs.observe(document.body, { childList: true, subtree: true });
    } else {
      document.addEventListener('DOMContentLoaded', function () {
        obs.observe(document.body, { childList: true, subtree: true });
        scheduleSync();
      });
    }
  }

  window.addEventListener('focus', scheduleSync);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) scheduleSync();
  });

  scheduleSync();
})();
