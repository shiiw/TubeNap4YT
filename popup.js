(() => {
  'use strict';

  const DEFAULT_SETTINGS = {
    enabled: true,
    delayMinutes: 3,
    language: 'auto'
  };

  const i18n = window.TubeNapI18n;

  const autoUnloadLabel = document.getElementById('auto-unload-label');
  const delayLabel = document.getElementById('delay-label');
  const delayUnit = document.getElementById('delay-unit');
  const languageLabel = document.getElementById('language-label');
  const langOptAuto = document.getElementById('lang-opt-auto');
  const langOptJa = document.getElementById('lang-opt-ja');
  const langOptEn = document.getElementById('lang-opt-en');
  const enabledToggle = document.getElementById('enabled-toggle');
  const delayInput = document.getElementById('delay-input');
  const languageSelect = document.getElementById('language-select');
  const presetButtons = Array.from(document.querySelectorAll('.preset-btn'));
  const statusEl = document.getElementById('status');

  let currentBundle = i18n.getBundle('auto');
  let statusTimer = null;

  function applyLanguage(pref) {
    const bundle = i18n.getBundle(pref);
    currentBundle = bundle;
    document.documentElement.lang = bundle.lang;

    autoUnloadLabel.textContent = bundle.t.popupAutoUnload;
    delayLabel.textContent = bundle.t.popupDelayLabel;
    delayUnit.textContent = bundle.t.popupDelayUnit;
    languageLabel.textContent = bundle.t.popupLanguageLabel;
    langOptAuto.textContent = bundle.t.popupLangAuto;
    langOptJa.textContent = bundle.t.popupLangJa;
    langOptEn.textContent = bundle.t.popupLangEn;

    for (const btn of presetButtons) {
      const minutes = Number(btn.dataset.minutes);
      btn.textContent = bundle.t.presetLabel(minutes);
    }
  }

  function showStatus(text) {
    statusEl.textContent = text;
    if (statusTimer !== null) {
      clearTimeout(statusTimer);
    }
    statusTimer = setTimeout(() => {
      statusEl.textContent = '';
      statusTimer = null;
    }, 1500);
  }

  function updatePresetHighlight(minutes) {
    for (const btn of presetButtons) {
      const value = Number(btn.dataset.minutes);
      btn.classList.toggle('active', value === minutes);
    }
  }

  function sanitizeDelay(value) {
    const num = Number(value);
    if (!Number.isFinite(num)) {
      return DEFAULT_SETTINGS.delayMinutes;
    }
    return Math.min(120, Math.max(0.5, Math.round(num * 2) / 2));
  }

  async function saveSettings(updates) {
    await chrome.storage.local.set(updates);
    if (updates.enabled === false) {
      try {
        await chrome.runtime.sendMessage({ type: 'CLEAR_ALL_ALARMS' });
      } catch {
        // Ignore if worker is inactive.
      }
    }
    showStatus(currentBundle.t.popupSaved);
  }

  async function loadSettings() {
    applyLanguage('auto');
    const stored = await chrome.storage.local.get(DEFAULT_SETTINGS);
    const enabled = Boolean(stored.enabled);
    const delayMinutes = sanitizeDelay(stored.delayMinutes);
    const language = i18n.sanitizeLanguagePref(stored.language);

    enabledToggle.checked = enabled;
    delayInput.value = String(delayMinutes);
    languageSelect.value = language;
    updatePresetHighlight(delayMinutes);
    applyLanguage(language);
  }

  enabledToggle.addEventListener('change', () => {
    saveSettings({ enabled: enabledToggle.checked });
  });

  delayInput.addEventListener('change', () => {
    const delayMinutes = sanitizeDelay(delayInput.value);
    delayInput.value = String(delayMinutes);
    updatePresetHighlight(delayMinutes);
    saveSettings({ delayMinutes });
  });

  languageSelect.addEventListener('change', () => {
    const language = i18n.sanitizeLanguagePref(languageSelect.value);
    languageSelect.value = language;
    applyLanguage(language);
    saveSettings({ language });
  });

  for (const btn of presetButtons) {
    btn.addEventListener('click', () => {
      const delayMinutes = sanitizeDelay(btn.dataset.minutes);
      delayInput.value = String(delayMinutes);
      updatePresetHighlight(delayMinutes);
      saveSettings({ delayMinutes });
    });
  }

  loadSettings();
})();
