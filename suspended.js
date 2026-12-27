(() => {
  'use strict';

  const FALLBACK_URL = 'https://www.youtube.com/';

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

  const titleEl = document.getElementById('video-title');
  const restoreBtn = document.getElementById('restore-btn');
  const resumeTimeBtn = document.getElementById('resume-time-btn');
  const cardEl = document.getElementById('card');

  titleEl.textContent = title;

  let cleanUrl = FALLBACK_URL;
  let resumeUrl = null;

  if (parsedUrl) {
    const clean = new URL(parsedUrl.toString());
    clean.searchParams.delete('t');
    cleanUrl = clean.toString();

    if (Number.isInteger(seconds) && seconds >= 5 && parsedUrl.pathname === '/watch') {
      const withTime = new URL(parsedUrl.toString());
      withTime.searchParams.set('t', `${seconds}s`);
      resumeUrl = withTime.toString();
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
    resumeTimeBtn.textContent = `停止した位置 (${formatTime(seconds)}) から開く`;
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
})();
