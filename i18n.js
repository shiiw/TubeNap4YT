(() => {
  'use strict';

  const VALID_PREFS = new Set(['auto', 'ja', 'en']);

  const MESSAGES = {
    ja: {
      popupAutoUnload: '自動アンロード',
      popupDelayLabel: '一時停止後の待機時間',
      popupDelayUnit: '0.5〜120 分',
      popupLanguageLabel: '表示言語',
      popupLangAuto: '自動 (ブラウザ設定)',
      popupLangJa: '日本語',
      popupLangEn: 'English',
      popupSaved: '保存しました',
      presetLabel: (minutes) => `${minutes}分`,
      suspendedBadge: '一時停止のためアンロード済み',
      suspendedHint: '画面をクリックするか、下のボタンで元の動画に戻ります。',
      suspendedRestoreBtn: '元の動画に戻る',
      suspendedResumeTimeBtn: (time) => `停止した位置 (${time}) から開く`
    },
    en: {
      popupAutoUnload: 'Auto unload',
      popupDelayLabel: 'Delay after pause',
      popupDelayUnit: '0.5–120 min',
      popupLanguageLabel: 'Language',
      popupLangAuto: 'Auto (Browser)',
      popupLangJa: '日本語',
      popupLangEn: 'English',
      popupSaved: 'Saved',
      presetLabel: (minutes) => `${minutes}m`,
      suspendedBadge: 'Unloaded while paused',
      suspendedHint: 'Click anywhere or press the button below to return to the video.',
      suspendedRestoreBtn: 'Return to video',
      suspendedResumeTimeBtn: (time) => `Resume from paused time (${time})`
    }
  };

  function sanitizeLanguagePref(value) {
    return VALID_PREFS.has(value) ? value : 'auto';
  }

  function detectBrowserLanguage() {
    let uiLang = '';
    try {
      if (typeof chrome !== 'undefined' && chrome.i18n && typeof chrome.i18n.getUILanguage === 'function') {
        uiLang = chrome.i18n.getUILanguage();
      }
    } catch {
      // Fallback to navigator.language
    }
    if (!uiLang && typeof navigator !== 'undefined') {
      uiLang = navigator.language || '';
    }
    return uiLang.toLowerCase().startsWith('ja') ? 'ja' : 'en';
  }

  function resolveLanguage(pref) {
    const safePref = sanitizeLanguagePref(pref);
    if (safePref === 'auto') {
      return detectBrowserLanguage();
    }
    return safePref;
  }

  function getBundle(pref) {
    const lang = resolveLanguage(pref);
    return {
      lang,
      t: MESSAGES[lang] || MESSAGES.en
    };
  }

  async function loadLanguagePref() {
    try {
      const stored = await chrome.storage.local.get({ language: 'auto' });
      return sanitizeLanguagePref(stored.language);
    } catch {
      return 'auto';
    }
  }

  window.TubeNapI18n = {
    sanitizeLanguagePref,
    resolveLanguage,
    getBundle,
    loadLanguagePref
  };
})();
