/**
 * patches/theme_sync/resolve.js - theme resolution and edge-pixel bar sampling.
 */
function fromClassList() {
  try {
    var body = doc && doc.body;
    var root = doc && doc.documentElement;
    if (body && body.classList) {
      if (body.classList.contains('theme-light')) return 'light';
      if (body.classList.contains('theme-dark')) return 'dark';
    }
    if (root && root.classList) {
      if (root.classList.contains('theme-light') || root.classList.contains('light')) return 'light';
      if (root.classList.contains('theme-dark') || root.classList.contains('dark')) return 'dark';
    }
  } catch (e) { /* ignore */ }
  return null;
}

function getStoredThemeMode() {
  try {
    return window.localStorage ? (window.localStorage.getItem('agyThemeMode') || '') : '';
  } catch (e) {
    return '';
  }
}

function resolveTheme() {
  var cl = fromClassList();
  if (cl) return cl;
  var stored = getStoredThemeMode();
  if (stored === 'light' || stored === 'dark') return stored;
  if (stored === 'system' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  if (hostTheme === 'light') return 'light';
  if (hostTheme === 'dark') return 'dark';
  if (typeof window !== 'undefined' && window.Android && typeof window.Android.getTheme === 'function') {
    try {
      var t = window.Android.getTheme();
      if (t === 'dark' || t === 'light') return t;
    } catch (e) {}
  }
  if (typeof window !== 'undefined' && window.__AG_RESOLVED_THEME__) {
    return window.__AG_RESOLVED_THEME__;
  }
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

var _colorCanvasCtx = null;
function parseCssColor(str) {
  if (!str || str === 'transparent' || str === 'none') return null;
  var s = String(str).trim();
  if (s.charAt(0) === '#') {
    var h = s.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (h.length >= 6) {
      var r = parseInt(h.slice(0, 2), 16);
      var g = parseInt(h.slice(2, 4), 16);
      var b = parseInt(h.slice(4, 6), 16);
      var a = h.length === 8 ? (parseInt(h.slice(6, 8), 16) / 255) : 1;
      if (!isNaN(r) && !isNaN(g) && !isNaN(b)) return { r: r, g: g, b: b, a: a };
    }
  }
  var m = s.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\/\s]+([\d.]+))?\s*\)/i);
  if (m) {
    var rr = Math.max(0, Math.min(255, parseFloat(m[1])));
    var gg = Math.max(0, Math.min(255, parseFloat(m[2])));
    var bb = Math.max(0, Math.min(255, parseFloat(m[3])));
    var aa = m[4] !== undefined ? Math.max(0, Math.min(1, parseFloat(m[4]))) : 1;
    if (aa <= 0.005) return null;
    return { r: rr, g: gg, b: bb, a: aa };
  }
  // CSS Color Level 4 (oklch, oklab, hsl, color(srgb ...), color-mix) -> 1x1 canvas pixel
  try {
    if (!_colorCanvasCtx && doc && doc.createElement) {
      var c = doc.createElement('canvas');
      c.width = 1;
      c.height = 1;
      _colorCanvasCtx = c.getContext('2d', { willReadFrequently: true });
    }
    if (_colorCanvasCtx) {
      _colorCanvasCtx.clearRect(0, 0, 1, 1);
      _colorCanvasCtx.fillStyle = 'rgba(0,0,0,0)';
      _colorCanvasCtx.fillStyle = s;
      _colorCanvasCtx.fillRect(0, 0, 1, 1);
      var px = _colorCanvasCtx.getImageData(0, 0, 1, 1).data;
      if (px && px[3] > 1) {
        return { r: px[0], g: px[1], b: px[2], a: px[3] / 255 };
      }
    }
  } catch (e) {}
  return null;
}

function blendOver(fg, bg) {
  var a = fg.a != null ? fg.a : 1;
  if (a >= 0.995) return { r: fg.r, g: fg.g, b: fg.b, a: 1 };
  return {
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
    a: 1
  };
}

function toHex(c) {
  function h(v) {
    var n = Math.max(0, Math.min(255, Math.round(v))).toString(16);
    return n.length === 1 ? '0' + n : n;
  }
  return '#' + h(c.r) + h(c.g) + h(c.b);
}

function isColorDark(c) {
  function lin(v) {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }
  var lum = 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  return lum < 0.45;
}

function getBaseCanvasColor(theme) {
  try {
    var body = doc.body;
    var root = doc.documentElement;
    // Check live --background custom property FIRST (works even when body is transparent for wallpaper)
    if (body) {
      var bv = window.getComputedStyle(body).getPropertyValue('--background').trim();
      var bvc = parseCssColor(bv);
      if (bvc && bvc.a >= 0.95) return { r: bvc.r, g: bvc.g, b: bvc.b, a: 1 };
    }
    if (root) {
      var rv = window.getComputedStyle(root).getPropertyValue('--background').trim();
      var rvc = parseCssColor(rv);
      if (rvc && rvc.a >= 0.95) return { r: rvc.r, g: rvc.g, b: rvc.b, a: 1 };
    }
    var bc = body ? parseCssColor(window.getComputedStyle(body).backgroundColor) : null;
    if (bc && bc.a >= 0.95) return { r: bc.r, g: bc.g, b: bc.b, a: 1 };
    var rc = root ? parseCssColor(window.getComputedStyle(root).backgroundColor) : null;
    if (rc && rc.a >= 0.95) return { r: rc.r, g: rc.g, b: rc.b, a: 1 };
  } catch (e) {}
  return theme === 'dark' ? { r: 16, g: 16, b: 16, a: 1 } : { r: 255, g: 255, b: 255, a: 1 };
}

function extractBgFromStyle(cs) {
  if (!cs) return null;
  var col = parseCssColor(cs.backgroundColor);
  if (col && col.a > 0.01) return col;
  var img = cs.backgroundImage;
  if (img && img !== 'none' && img.indexOf('gradient') >= 0) {
    var m = img.match(/rgba?\([^)]+\)|#[0-9a-fA-F]{3,8}/);
    if (m) return parseCssColor(m[0]);
  }
  return null;
}

function effectiveOpacity(el) {
  var op = 1;
  var cur = el;
  var depth = 0;
  while (cur && cur.nodeType === 1 && depth < 6) {
    try {
      var cs = window.getComputedStyle(cur);
      if (cs.display === 'none' || cs.visibility === 'hidden') return 0;
      var o = parseFloat(cs.opacity);
      if (!isNaN(o)) op *= o;
      if (op <= 0.01) return 0;
    } catch (e) {}
    cur = cur.parentElement;
    depth++;
  }
  return op;
}

function samplePoint(x, y, baseColor) {
  try {
    if (typeof doc.elementsFromPoint !== 'function') return baseColor;
    var els = doc.elementsFromPoint(x, y);
    if (!els || !els.length) return baseColor;
    var acc = { r: baseColor.r, g: baseColor.g, b: baseColor.b, a: 1 };
    for (var i = els.length - 1; i >= 0; i--) {
      var el = els[i];
      if (!el || el === doc.documentElement || el === doc.body) continue;
      if (el.id === 'agy-copy-toast' || (el.getAttribute && el.getAttribute('data-agy-toast') === '1')) continue;
      var cs = window.getComputedStyle(el);
      if (!cs) continue;
      if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      var z = parseInt(cs.zIndex, 10);
      if (!isNaN(z) && z >= 2147483640 && cs.pointerEvents === 'none') continue;
      var bg = extractBgFromStyle(cs);
      if (!bg) continue;
      var op = effectiveOpacity(el);
      if (op <= 0.01) continue;
      acc = blendOver({ r: bg.r, g: bg.g, b: bg.b, a: bg.a * op }, acc);
    }
    return acc;
  } catch (e) {
    return baseColor;
  }
}

function sampleEdge(y, vw, baseColor) {
  var xs = [Math.round(vw * 0.2), Math.round(vw * 0.5), Math.round(vw * 0.8)];
  var samples = xs.map(function (x) { return samplePoint(x, y, baseColor); });
  var h0 = toHex(samples[0]), h1 = toHex(samples[1]), h2 = toHex(samples[2]);
  if (h0 === h2) return samples[0];
  if (h1 === h0 || h1 === h2) return samples[1];
  return samples[0];
}

function sampleBars(theme) {
  var base = getBaseCanvasColor(theme);
  try {
    var vw = window.innerWidth || (doc.documentElement && doc.documentElement.clientWidth) || 360;
    var vh = window.innerHeight || (doc.documentElement && doc.documentElement.clientHeight) || 640;
    if (vw < 40 || vh < 40) return { top: base, bottom: base };
    var topY = Math.min(8, Math.max(2, Math.floor(vh * 0.01)));
    var botY = Math.max(topY + 2, vh - 6);
    var topCol = sampleEdge(topY, vw, base);
    var botCol = sampleEdge(botY, vw, base);
    return { top: topCol, bottom: botCol };
  } catch (e) {
    return { top: base, bottom: base };
  }
}
