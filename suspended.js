(() => {
  'use strict';

  const FALLBACK_URL = 'https://www.youtube.com/';
  const i18n = window.TubeNapI18n;

  function parseSafeYouTubeUrl(rawUrl) {
    if (!rawUrl) {
      return null;
    }
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'https:' && parsed.hostname === 'www.youtube.com') {
        return parsed;
      }
    } catch {
      return null;
    }
    return null;
  }

  function formatTime(totalSeconds) {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const pad = (n) => String(n).padStart(2, '0');
    if (hours > 0) {
      return `${hours}:${pad(minutes)}:${pad(seconds)}`;
    }
    return `${minutes}:${pad(seconds)}`;
  }

  const params = new URLSearchParams(location.search);
  const title = (params.get('title') || 'YouTube').trim() || 'YouTube';
  const parsedUrl = parseSafeYouTubeUrl(params.get('u'));
  const seconds = Number.parseInt(params.get('t') || '', 10);

  document.title = `💤 ${title}`;

  const badgeEl = document.getElementById('status-badge');
  const titleEl = document.getElementById('video-title');
  const hintEl = document.getElementById('hint-text');
  const restoreBtn = document.getElementById('restore-btn');
  const resumeTimeBtn = document.getElementById('resume-time-btn');
  const cardEl = document.getElementById('card');

  titleEl.textContent = title;

  let cleanUrl = FALLBACK_URL;
  let resumeUrl = null;
  let formattedResumeTime = null;

  if (parsedUrl) {
    const clean = new URL(parsedUrl.toString());
    clean.searchParams.delete('t');
    cleanUrl = clean.toString();

    if (Number.isInteger(seconds) && seconds >= 5 && parsedUrl.pathname === '/watch') {
      const withTime = new URL(parsedUrl.toString());
      withTime.searchParams.set('t', `${seconds}s`);
      resumeUrl = withTime.toString();
      formattedResumeTime = formatTime(seconds);
    }
  }

  function applyLanguage(pref) {
    const bundle = i18n.getBundle(pref);
    document.documentElement.lang = bundle.lang;
    badgeEl.textContent = bundle.t.suspendedBadge;
    hintEl.textContent = bundle.t.suspendedHint;
    restoreBtn.textContent = bundle.t.suspendedRestoreBtn;
    if (resumeUrl && formattedResumeTime) {
      resumeTimeBtn.textContent = bundle.t.suspendedResumeTimeBtn(formattedResumeTime);
    }
  }

  function navigateTo(url) {
    location.replace(url);
  }

  restoreBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    navigateTo(cleanUrl);
  });

  if (resumeUrl) {
    resumeTimeBtn.classList.remove('hidden');
    resumeTimeBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      navigateTo(resumeUrl);
    });
  }

  cardEl.addEventListener('click', (event) => {
    if (event.target.closest('button')) {
      return;
    }
    navigateTo(cleanUrl);
  });

  document.body.addEventListener('click', () => {
    navigateTo(cleanUrl);
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      if (document.activeElement === resumeTimeBtn) {
        return;
      }
      event.preventDefault();
      navigateTo(cleanUrl);
    }
  });

  applyLanguage('auto');
  i18n.loadLanguagePref().then(applyLanguage);

  if (chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'local' && changes.language) {
        applyLanguage(changes.language.newValue);
      }
    });
  }
})();
