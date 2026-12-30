(() => {
  'use strict';

  const CLOCK_MARGIN_MS = 5000;
  const IGNORED_PLAYER_SELECTOR = '#inline-preview-player, ytd-video-preview, ytd-miniplayer';

  let pausedAt = null;
  let timerRequested = false;

  function isVideoPage() {
    const path = location.pathname;
    return path === '/watch' || path.startsWith('/live/') || path.startsWith('/shorts/');
  }

  function isIgnoredVideo(video) {
    return Boolean(video && video.closest(IGNORED_PLAYER_SELECTOR));
  }

  function isMainVideo(video) {
    if (!(video instanceof HTMLVideoElement) || isIgnoredVideo(video)) {
      return false;
    }
    if (location.pathname.startsWith('/shorts/')) {
      return Boolean(video.closest('ytd-reel-video-renderer[is-active], #shorts-player'));
    }
    return Boolean(video.closest('#movie_player'));
  }

  function findMainVideo() {
    if (location.pathname.startsWith('/shorts/')) {
      const shortsVideo =
        document.querySelector('ytd-reel-video-renderer[is-active] video') ||
        document.querySelector('#shorts-player video');
      return shortsVideo && !isIgnoredVideo(shortsVideo) ? shortsVideo : null;
    }
    const mainVideo =
      document.querySelector('#movie_player video.html5-main-video') ||
      document.querySelector('#movie_player video');
    return mainVideo && !isIgnoredVideo(mainVideo) ? mainVideo : null;
  }

  function hasLoadedSource(video) {
    return Boolean(video && (video.currentSrc || video.src || video.readyState > 0));
  }

  function isVideoPlaying(video) {
    return Boolean(video && !video.paused && !video.ended);
  }

  function isAnyVideoPlaying() {
    const videos = document.querySelectorAll('video');
    for (const video of videos) {
      if (isVideoPlaying(video)) {
        return true;
      }
    }
    return false;
  }

  function sendMessageSafe(payload) {
    try {
      const promise = chrome.runtime.sendMessage(payload);
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {});
      }
    } catch {
      // Extension context invalidated after reload/update.
    }
  }

  function handlePaused() {
    if (!isVideoPage() || isAnyVideoPlaying()) {
      return;
    }
    if (pausedAt === null) {
      pausedAt = Date.now();
    }
    if (!timerRequested) {
      timerRequested = true;
      sendMessageSafe({ type: 'PAUSE_DETECTED' });
    }
  }

  function handlePlaying(forceCancel = false) {
    pausedAt = null;
    if (timerRequested || forceCancel) {
      timerRequested = false;
      sendMessageSafe({ type: 'PLAY_DETECTED' });
    }
  }

  function syncCurrentState() {
    if (!isVideoPage()) {
      handlePlaying(true);
      return;
    }

    if (isAnyVideoPlaying()) {
      handlePlaying();
      return;
    }

    const video = findMainVideo();
    if (!video || !hasLoadedSource(video)) {
      return;
    }

    if (video.paused || video.ended) {
      handlePaused();
    } else {
      handlePlaying();
    }
  }

  function getCleanTitle() {
    const raw = document.title || 'YouTube';
    return raw.replace(/^\(\d+\)\s*/, '').replace(/\s*-\s*YouTube$/, '').trim() || 'YouTube';
  }

  function detectIsLive(video) {
    if (location.pathname.startsWith('/live/')) {
      return true;
    }
    if (video && video.duration === Infinity) {
      return true;
    }
    const liveBadge = document.querySelector('#movie_player .ytp-live-badge');
    return Boolean(liveBadge && !liveBadge.hidden && liveBadge.offsetParent !== null);
  }

  // Use capture-phase listeners at the document level so dynamically created or
  // swapped player <video> elements are tracked without a MutationObserver.
  document.addEventListener('play', (event) => {
    if (event.target instanceof HTMLVideoElement && !isIgnoredVideo(event.target)) {
      handlePlaying();
    }
  }, true);

  document.addEventListener('playing', (event) => {
    if (event.target instanceof HTMLVideoElement && !isIgnoredVideo(event.target)) {
      handlePlaying();
    }
  }, true);

  document.addEventListener('pause', (event) => {
    if (isVideoPage() && isMainVideo(event.target) && hasLoadedSource(event.target)) {
      handlePaused();
    }
  }, true);

  document.addEventListener('ended', (event) => {
    if (isVideoPage() && isMainVideo(event.target) && hasLoadedSource(event.target)) {
      handlePaused();
    }
  }, true);

  document.addEventListener('loadedmetadata', (event) => {
    if (!isVideoPage() || !isMainVideo(event.target)) {
      return;
    }
    if (isVideoPlaying(event.target) || isAnyVideoPlaying()) {
      handlePlaying();
    } else if (hasLoadedSource(event.target)) {
      handlePaused();
    }
  }, true);

  document.addEventListener('emptied', (event) => {
    if (isMainVideo(event.target)) {
      handlePlaying();
    }
  }, true);

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || message.type !== 'VERIFY_UNLOAD') {
      return false;
    }

    if (!isVideoPage() || isAnyVideoPlaying()) {
      handlePlaying();
      sendResponse({ shouldUnload: false });
      return false;
    }

    const video = findMainVideo();
    if (!video || !hasLoadedSource(video) || isVideoPlaying(video)) {
      handlePlaying();
      sendResponse({ shouldUnload: false });
      return false;
    }

    const delayMs = (Number(message.delayMinutes) || 3) * 60 * 1000;
    const elapsed = pausedAt !== null ? Date.now() - pausedAt : 0;

    if (elapsed < Math.max(0, delayMs - CLOCK_MARGIN_MS)) {
      sendResponse({ shouldUnload: false });
      return false;
    }

    sendResponse({
      shouldUnload: true,
      url: location.href,
      title: getCleanTitle(),
      currentTime: Number.isFinite(video.currentTime) ? Math.floor(video.currentTime) : 0,
      isLive: detectIsLive(video)
    });
    return false;
  });

  window.addEventListener('yt-navigate-start', () => {
    handlePlaying(true);
  }, { passive: true });

  window.addEventListener('yt-navigate-finish', syncCurrentState, { passive: true });
  window.addEventListener('popstate', syncCurrentState, { passive: true });
  window.addEventListener('pagehide', () => {
    handlePlaying(true);
  }, { passive: true });

  syncCurrentState();
})();
