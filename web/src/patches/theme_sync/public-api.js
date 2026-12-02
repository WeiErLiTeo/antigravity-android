/**
 * patches/theme_sync/public-api.js - expose probe, sync, and auto-install.
 */
window.__agThemeSync = {
  __installed: true,
  getTheme: resolveTheme,
  sync: function () {
    state.lastBars = null;
    return notify();
  },
  probe: function () {
    return {
      installed: state.installed,
      theme: resolveTheme(),
      last: state.last,
      lastBars: state.lastBars,
      notifications: state.notifications,
      hostTheme: hostTheme,
      hasAndroid: state.hasAndroid,
      observers: state.observer ? 1 : 0
    };
  }
};

if (doc && doc.readyState === 'loading') {
  doc.addEventListener('DOMContentLoaded', install);
} else {
  install();
}
