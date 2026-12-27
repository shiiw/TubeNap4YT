(() => {
  'use strict';

  const VIDEO_WAIT_TIMEOUT_MS = 15000;
  const CLOCK_MARGIN_MS = 5000;

  let currentVideo = null;
  let pausedAt = null;
  let timerRequested = false;
  let videoObserver = null;
  let observerTimeoutId = null;

  function isVideoPage() {
    const path = location.pathname;
    return path === '/watch' || path.startsWith('/live/') || path.startsWith('/shorts/');
  }

  function findVideoElement() {
    if (location.pathname.startsWith('/shorts/')) {
      return (
        document.querySelector('ytd-reel-video-renderer[is-active] video') ||
        document.querySelector('video.html5-main-video') ||
        document.querySelector('video')
      );
    }
    return document.querySelector('video.html5-main-video') || document.querySelector('video');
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

  function stopVideoObserver() {
    if (videoObserver) {
      videoObserver.disconnect();
      videoObserver = null;
    }
    if (observerTimeoutId !== null) {
      clearTimeout(observerTimeoutId);
      observerTimeoutId = null;
    }
  }

  function handlePaused() {
    if (!isVideoPage()) {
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

  function handlePlaying() {
    pausedAt = null;
    if (timerRequested) {
      timerRequested = false;
      sendMessageSafe({ type: 'PLAY_DETECTED' });
    }
  }

  function detachVideo(cancelTimer) {
    if (currentVideo) {
      currentVideo.removeEventListener('pause', handlePaused);
      currentVideo.removeEventListener('ended', handlePaused);
      currentVideo.removeEventListener('play', handlePlaying);
      currentVideo.removeEventListener('playing', handlePlaying);
      currentVideo.removeEventListener('emptied', handlePlaying);
      currentVideo = null;
    }
    pausedAt = null;
    if (cancelTimer && timerRequested) {
      timerRequested = false;
      sendMessageSafe({ type: 'CANCEL_TIMER' });
    }
  }

  function attachVideo(video) {
    if (!video || video === currentVideo) {
      return;
    }
    detachVideo(true);
    currentVideo = video;

    video.addEventListener('pause', handlePaused, { passive: true });
    video.addEventListener('ended', handlePaused, { passive: true });
    video.addEventListener('play', handlePlaying, { passive: true });
    video.addEventListener('playing', handlePlaying, { passive: true });
    video.addEventListener('emptied', handlePlaying, { passive: true });

    if (video.paused || video.ended) {
      handlePaused();
    } else {
      handlePlaying();
    }
  }

  function waitForVideo() {
    stopVideoObserver();

    const video = findVideoElement();
    if (video) {
      attachVideo(video);
      return;
    }

    if (!document.body) {
      return;
    }

    videoObserver = new MutationObserver(() => {
      const found = findVideoElement();
      if (found) {
        stopVideoObserver();
        attachVideo(found);
      }
    });

    videoObserver.observe(document.body, {
      childList: true,
      subtree: true
    });

    observerTimeoutId = setTimeout(stopVideoObserver, VIDEO_WAIT_TIMEOUT_MS);
  }

  function initForCurrentRoute() {
    stopVideoObserver();
    if (!isVideoPage()) {
      detachVideo(true);
      return;
    }
    waitForVideo();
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
    const liveBadge = document.querySelector('.ytp-live-badge');
    return Boolean(liveBadge && !liveBadge.hidden && liveBadge.offsetParent !== null);
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || message.type !== 'VERIFY_UNLOAD') {
      return false;
    }

    if (!isVideoPage()) {
      sendResponse({ shouldUnload: false });
      return false;
    }

    const video = currentVideo && document.contains(currentVideo)
      ? currentVideo
      : findVideoElement();

    if (!video || (!video.paused && !video.ended)) {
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
    stopVideoObserver();
    detachVideo(true);
  }, { passive: true });

  window.addEventListener('yt-navigate-finish', initForCurrentRoute, { passive: true });
  window.addEventListener('popstate', initForCurrentRoute, { passive: true });
  window.addEventListener('pagehide', () => {
    stopVideoObserver();
    detachVideo(true);
  }, { passive: true });

  initForCurrentRoute();
})();
