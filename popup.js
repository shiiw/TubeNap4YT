(() => {
  'use strict';

  const DEFAULT_SETTINGS = {
    enabled: true,
    delayMinutes: 3
  };

  const enabledToggle = document.getElementById('enabled-toggle');
  const delayInput = document.getElementById('delay-input');
  const presetButtons = Array.from(document.querySelectorAll('.preset-btn'));
  const statusEl = document.getElementById('status');

  let statusTimer = null;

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
    showStatus('保存しました');
  }

  async function loadSettings() {
    const stored = await chrome.storage.local.get(DEFAULT_SETTINGS);
    const enabled = Boolean(stored.enabled);
    const delayMinutes = sanitizeDelay(stored.delayMinutes);

    enabledToggle.checked = enabled;
    delayInput.value = String(delayMinutes);
    updatePresetHighlight(delayMinutes);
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
