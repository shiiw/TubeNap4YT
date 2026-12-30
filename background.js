const DEFAULT_SETTINGS = {
  enabled: true,
  delayMinutes: 3
};

const ALARM_PREFIX = 'unload_';

function getAlarmName(tabId) {
  return `${ALARM_PREFIX}${tabId}`;
}

async function getSettings() {
  const stored = await chrome.storage.local.get(DEFAULT_SETTINGS);
  const delay = Number(stored.delayMinutes);
  return {
    enabled: Boolean(stored.enabled),
    delayMinutes: Number.isFinite(delay) && delay >= 0.5 ? delay : DEFAULT_SETTINGS.delayMinutes
  };
}

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(['enabled', 'delayMinutes']);
  const updates = {};
  if (typeof existing.enabled !== 'boolean') {
    updates.enabled = DEFAULT_SETTINGS.enabled;
  }
  if (typeof existing.delayMinutes !== 'number') {
    updates.delayMinutes = DEFAULT_SETTINGS.delayMinutes;
  }
  if (Object.keys(updates).length > 0) {
    await chrome.storage.local.set(updates);
  }
});

chrome.runtime.onStartup.addListener(() => {
  chrome.alarms.clearAll();
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message.type !== 'string') {
    return false;
  }

  if (message.type === 'CLEAR_ALL_ALARMS') {
    chrome.alarms.clearAll().then(() => sendResponse({ ok: true }));
    return true;
  }

  const tabId = sender.tab?.id;
  if (typeof tabId !== 'number') {
    return false;
  }

  const alarmName = getAlarmName(tabId);

  if (message.type === 'PAUSE_DETECTED') {
    (async () => {
      const { enabled, delayMinutes } = await getSettings();
      if (!enabled) {
        await chrome.alarms.clear(alarmName);
        sendResponse({ ok: true, scheduled: false });
        return;
      }
      await chrome.alarms.create(alarmName, { delayInMinutes: delayMinutes });
      sendResponse({ ok: true, scheduled: true, delayMinutes });
    })();
    return true;
  }

  if (message.type === 'PLAY_DETECTED' || message.type === 'CANCEL_TIMER') {
    chrome.alarms.clear(alarmName).then(() => sendResponse({ ok: true }));
    return true;
  }

  return false;
});

chrome.tabs.onRemoved.addListener((tabId) => {
  chrome.alarms.clear(getAlarmName(tabId));
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (!alarm.name.startsWith(ALARM_PREFIX)) {
    return;
  }

  const tabId = Number(alarm.name.slice(ALARM_PREFIX.length));
  if (!Number.isInteger(tabId)) {
    return;
  }

  const { enabled, delayMinutes } = await getSettings();
  if (!enabled) {
    return;
  }

  try {
    const tab = await chrome.tabs.get(tabId);
    if (!tab || tab.discarded || tab.audible) {
      return;
    }

    const response = await chrome.tabs.sendMessage(tabId, {
      type: 'VERIFY_UNLOAD',
      delayMinutes
    });

    if (!response || !response.shouldUnload || !response.url) {
      return;
    }

    const params = new URLSearchParams({
      u: response.url,
      title: response.title || 'YouTube'
    });

    if (typeof response.currentTime === 'number' && response.currentTime >= 5 && !response.isLive) {
      params.set('t', String(Math.floor(response.currentTime)));
    }

    const suspendedUrl = chrome.runtime.getURL(`suspended.html?${params.toString()}`);
    await chrome.tabs.update(tabId, { url: suspendedUrl });
  } catch {
    // Tab was closed, navigated away from YouTube, or already discarded.
  }
});
