/**
 * patches/theme_sync/notify.js - push theme and sampled edge bar colors to native Android.
 */
function resolvePageBackgroundHex(fallbackHex) {
  try {
    var probe = document.getElementById('agy-bg-probe');
    if (!probe && document.body) {
      probe = document.createElement('div');
      probe.id = 'agy-bg-probe';
      probe.style.cssText = 'position:fixed;width:0;height:0;visibility:hidden;pointer-events:none;background-color:var(--background);';
      document.body.appendChild(probe);
    }
    if (probe) {
      var bgStr = getComputedStyle(probe).backgroundColor;
      var parsed = parseCssColor(bgStr);
      if (parsed && parsed.a > 0.5) return toHex(parsed);
    }
    var base = getBaseCanvasColor(resolveTheme());
    if (base) return toHex(base);
  } catch (e) {}
  return fallbackHex;
}

function pushVisualBars(theme) {
  try {
    if (!window.Android || typeof window.Android.onVisualThemeChanged !== 'function') return;
    state.hasAndroid = true;
    var bars = sampleBars(theme);
    var topHex = toHex(bars.top);
    var botHex = toHex(bars.bottom);
    var bgHex = resolvePageBackgroundHex(botHex);
    var sDark = isColorDark(bars.top) ? '1' : '0';
    var nDark = isColorDark(bars.bottom) ? '1' : '0';
    var msg = 'bars:' + topHex + ',' + botHex + ',' + sDark + ',' + nDark + ',' + bgHex;
    if (msg === state.lastBars) return;
    state.lastBars = msg;
    window.Android.onVisualThemeChanged(msg);
  } catch (e) { /* never throw */ }
}

function notify() {
  var theme = resolveTheme();
  var themeChanged = (theme !== state.last);
  if (themeChanged) {
    state.last = theme;
    state.notifications++;
    try {
      var isDark = (theme === 'dark');
      doc.documentElement.classList.toggle('dark', isDark);
      doc.documentElement.classList.toggle('light', !isDark);
      doc.documentElement.classList.toggle('theme-dark', isDark);
      doc.documentElement.classList.toggle('theme-light', !isDark);
      doc.documentElement.style.colorScheme = theme;
    } catch (e) { /* ignore */ }
    try {
      if (typeof window.__agyUpdateGlassTheme === 'function') {
        window.__agyUpdateGlassTheme();
      }
    } catch (e) { /* ignore */ }
    try {
      if (window.Android) {
        state.hasAndroid = true;
        var mode = getStoredThemeMode();
        if (mode === 'light' || mode === 'dark') {
          if (typeof window.Android.setThemeByUser === 'function') {
            window.Android.setThemeByUser(mode);
          } else if (typeof window.Android.setTheme === 'function') {
            window.Android.setTheme(mode);
          }
        }
      }
    } catch (e) { /* ignore */ }
  }
  pushVisualBars(theme);
  return theme;
}
