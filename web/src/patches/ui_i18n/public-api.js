/**
 * patches/ui_i18n/public-api.js - expose window.__agUiI18n and legacy
 * window.__agyI18n compatibility shim for custom extension modules.
 */

window.__agUiI18n = {
  __installed: true,
  getMode: function() { return currentMode; },
  getResolvedLang: function() { return currentLang; },
  setMode: setLanguageMode,
  translate: translateString,
  refresh: function() {
    if (typeof document !== 'undefined' && document.body) {
      translateSubtree(document.body);
      renderSettingsLanguageSection();
    }
  }
};

window.__agyI18n = {
  getLanguage: function() { return currentLang === 'zh-cn' ? 'zh' : 'en'; },
  getMode: function() {
    if (currentMode === 'auto') return 'system';
    return currentMode === 'zh-cn' ? 'zh' : 'en';
  },
  setLanguage: function(lang) {
    if (lang === 'system' || lang === 'auto') {
      setLanguageMode('auto');
    } else if (lang === 'zh' || lang === 'zh-cn') {
      setLanguageMode('zh-cn');
    } else {
      setLanguageMode('en');
    }
  },
  translate: translateString,
  t: function(zhText, enText) {
    return currentLang === 'zh-cn' ? zhText : enText;
  }
};

window.__agyLang = function() {
  return currentLang === 'zh-cn' ? 'zh' : 'en';
};

window.__agyZhTranslate = function(raw) {
  return currentLang === 'zh-cn' ? translateStringForLang(raw, 'zh-cn') : raw;
};
