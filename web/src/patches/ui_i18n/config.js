/**
 * patches/ui_i18n/config.js - configuration, guard, and language resolution (EN + ZH-CN).
 */

'use strict';

if (window.__agUiI18n && window.__agUiI18n.__installed) {
  return;
}

var STORAGE_KEY = 'agy_ui_lang';
var LEGACY_STORAGE_KEY = 'agy_ui_language';
var SUPPORTED_MODES = { auto: 1, en: 1, 'zh-cn': 1 };

function normalizeLangCode(raw) {
  if (!raw) return 'en';
  var s = String(raw).trim().toLowerCase().replace(/_/g, '-');
  if (s.indexOf('zh') === 0) return 'zh-cn';
  return 'en';
}

var BOOT_SYSTEM_LANG = (function() {
  try {
    if (window.__AG_LANG__ === 'auto' && typeof window.__AG_RESOLVED_LANG__ === 'string' && window.__AG_RESOLVED_LANG__) {
      return normalizeLangCode(window.__AG_RESOLVED_LANG__);
    }
  } catch (_) {}
  try {
    var nav0 = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    if (nav0) return normalizeLangCode(nav0);
  } catch (_) {}
  return '';
})();

function detectSystemLang() {
  try {
    if (window.Android && typeof window.Android.getResolvedAppLanguage === 'function') {
      var nat = normalizeLangCode(window.Android.getResolvedAppLanguage());
      if (nat === 'zh-cn' || nat === 'en') {
        return nat;
      }
    }
  } catch (_) {}
  if (BOOT_SYSTEM_LANG) return BOOT_SYSTEM_LANG;
  try {
    var nav = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
    return normalizeLangCode(nav);
  } catch (_) {
    return 'en';
  }
}

function normalizePersistedMode(raw) {
  if (!raw) return '';
  var m = String(raw).trim().toLowerCase().replace(/_/g, '-');
  if (m === 'system') return 'auto';
  if (SUPPORTED_MODES[m]) return m;
  if (m.indexOf('zh') === 0) return 'zh-cn';
  if (m === 'en' || m.indexOf('en-') === 0) return 'en';
  return '';
}

function readPersistedMode() {
  try {
    if (window.Android && typeof window.Android.getAppLanguage === 'function') {
      var m = normalizePersistedMode(window.Android.getAppLanguage());
      if (m) return m;
    }
  } catch (_) {}
  try {
    var wm = normalizePersistedMode(window.__AG_LANG__);
    if (wm) return wm;
  } catch (_) {}
  try {
    var ls = normalizePersistedMode(localStorage.getItem(STORAGE_KEY));
    if (ls) return ls;
    var legacy = normalizePersistedMode(localStorage.getItem(LEGACY_STORAGE_KEY));
    if (legacy) return legacy;
  } catch (_) {}
  return 'auto';
}

function resolveActiveLang(mode) {
  var m = SUPPORTED_MODES[mode] ? mode : 'auto';
  if (m === 'auto') return detectSystemLang();
  return m;
}

var currentMode = readPersistedMode();
var currentLang = resolveActiveLang(currentMode);
