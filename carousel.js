export function setupCarousel(text) {
  const carousel = document.getElementById('home-carousel');
  const stage = carousel.querySelector('.carousel-stage');
  const slides = [...stage.querySelectorAll('.carousel-slide')];
  const videos = slides.map(slide => slide.querySelector('video'));
  const videoTools = carousel.querySelector('.carousel-video-tools');
  const play = document.getElementById('carousel-video-play');
  const sound = document.getElementById('carousel-video-sound');
  const dots = [...carousel.querySelectorAll('.dot')];
  const layer = document.getElementById('danmaku-layer');
  const toggle = document.getElementById('danmaku-toggle');
  const form = document.getElementById('danmaku-form');
  const input = document.getElementById('danmaku-input');
  const display = document.getElementById('danmaku-display');
  const status = document.getElementById('danmaku-status');
  const submit = form.querySelector('button[type="submit"]');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const api = new URL('/v1/comments', document.querySelector('meta[name="danmaku-api"]').content);

  const desktopDanmaku = window.matchMedia('(min-width: 901px) and (hover: hover) and (pointer: fine)');
  const messages = new Map();
  const seen = new Set();
  let homeActive;
  let current = 0;
  let revision = 0;
  let lane = 0;
  let busyUntil = 0;
  let rotation;
  let touchStart;
  let statusKey = '';
  let connection = null;
  let sending = false;
  let manuallyPaused = false;
  let shownAt = 0;
  let returnToBufferedVideo = false;
  let readySwitch;
  let stallTimeout;
  let warmStarted = false;

  function readyToPlay(video) {
    return video.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA ||
      (Number.isFinite(video.duration) && video.buffered.length > 0 &&
       video.buffered.start(0) <= video.currentTime + 0.1 &&
       video.buffered.end(0) >= video.duration - 0.12);
  }

  function warmVideos() {
    if (warmStarted || motion.matches || navigator.connection?.saveData) return;
    warmStarted = true;
    const poster = stage.querySelector('.carousel-video-poster');
    let started = false;
    function start() {
      if (started) return;
      started = true;
      clearTimeout(deadline);
      videos.forEach(video => { if (video) video.preload = 'auto'; });
    }
    const deadline = setTimeout(start, 1200);
    if (!poster || poster.complete) start();
    else {
      poster.addEventListener('load', start, { once: true });
      poster.addEventListener('error', start, { once: true });
    }
  }

  function attemptVideo(video) {
    if (homeActive && !document.hidden && !motion.matches &&
        !manuallyPaused && !video.ended && readyToPlay(video) && video.paused) {
      void video.play().catch(() => {});
    }
  }

  function videoReady(index) {
    const video = videos[index];
    if (!homeActive || document.hidden || motion.matches || !readyToPlay(video)) return;
    if (index === current) {
      attemptVideo(video);
      return;
    }
    if (!returnToBufferedVideo || !form.hidden) return;
    clearTimeout(readySwitch);
    readySwitch = setTimeout(() => {
      if (returnToBufferedVideo && homeActive && !document.hidden && !motion.matches && form.hidden && readyToPlay(video)) {
        returnToBufferedVideo = false;
        showSlide(index);
      }
    }, Math.max(120, 1400 - (Date.now() - shownAt)));
  }

  function checkReadyVideo() {
    videos.forEach((video, index) => { if (video) videoReady(index); });
  }

  function syncVideoButtons() {
    const video = videos[current];
    videoTools.hidden = !video;
    if (!video) return;
    const playing = !video.paused && !video.ended;
    play.textContent = playing ? 'Ⅱ' : '▶';
    play.title = text(playing ? 'carousel_pause' : 'carousel_play');
    play.setAttribute('aria-label', play.title);
    sound.title = text(video.muted ? 'carousel_sound_on' : 'carousel_sound_off');
    sound.setAttribute('aria-label', sound.title);
    sound.setAttribute('aria-pressed', String(!video.muted));
  }

  try { display.checked = localStorage.getItem('neg-danmaku-display') !== 'off'; } catch {}

  function activeChannel() {
    return slides[current].dataset.channel;
  }

  function setStatus(key) {
    statusKey = key;
    status.textContent = key ? text(key) : '';
  }

  function updateConnectionStatus() {
    submit.disabled = sending || connection !== true;
    if (form.hidden || sending) return;

    if (connection === null) setStatus('danmaku_checking');
    else if (!connection) setStatus('danmaku_unavailable');
    else if (statusKey === 'danmaku_checking' || statusKey === 'danmaku_unavailable') setStatus('');
  }

  function scheduleRotation() {
    clearTimeout(rotation);
    if (!homeActive || document.hidden || !form.hidden || motion.matches) return;

    const video = videos[current];
    if (video && manuallyPaused) return;
    const startedPlaying = video && slides[current].classList.contains('is-playing');
    const delay = video?.ended ? 300 : video && !startedPlaying
      ? Math.max(250, 3500 - (Date.now() - shownAt))
      : Math.max(6000, busyUntil - Date.now() + 200,
          video && Number.isFinite(video.duration) ? (video.duration - video.currentTime) * 1000 + 1500 : 0);
    rotation = setTimeout(() => {
      if (video && !startedPlaying && !readyToPlay(video) && !video.error) returnToBufferedVideo = true;
      showSlide(current + 1);
    }, delay);
  }

  function clearComments() {
    revision++;
    lane = 0;
    busyUntil = 0;
    seen.clear();
    layer.replaceChildren();
  }

  function setComposer(open) {
    form.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) {
      if (!sending && statusKey !== 'danmaku_saved') setStatus('');
      updateConnectionStatus();
      input.focus();
      void refreshComments();
    }
    scheduleRotation();
    if (!open) checkReadyVideo();
  }

  function validComment(comment) {
    return comment && typeof comment.id === 'string' &&
      comment.second === 0 && typeof comment.text === 'string' &&
      comment.text.trim().length > 0 && [...comment.text].length <= 80;
  }

  async function request(url, init) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(url, { ...init, credentials: 'omit', signal: controller.signal });
      if (!response.ok) throw new Error(String(response.status));
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function readChannel(channel) {
    const cached = messages.get(channel);
    if (cached && Date.now() - cached.started < 25000) return cached.promise;

    const url = new URL(api);
    url.searchParams.set('video', channel);
    url.searchParams.set('second', '0');

    const entry = {
      started: Date.now(),
      promise: request(url).then(data => {
        return Array.isArray(data.comments) ? data.comments.filter(validComment) : null;
      }).catch(() => {
        if (messages.get(channel) === entry) messages.delete(channel);
        return null;
      })
    };
    messages.set(channel, entry);
    return entry.promise;
  }

  function renderComment(comment, delay = 0) {
    if (seen.has(comment.id) || layer.childElementCount >= 8) return false;

    const line = document.createElement('span');
    line.className = 'danmaku-line';
    line.textContent = comment.text;
    line.style.top = (11 + (lane++ % 6) * 10) + '%';
    const flightTime = desktopDanmaku.matches ? 13600 : 6800;
    line.style.setProperty('--flight-time', flightTime + 'ms');
    line.style.setProperty('--flight-delay', delay + 'ms');
    seen.add(comment.id);
    layer.append(line);
    const duration = flightTime + delay + 150;
    busyUntil = Math.max(busyUntil, Date.now() + duration);
    setTimeout(() => line.remove(), duration);
    return true;
  }

  async function refreshComments() {
    if (!homeActive || document.hidden || !activeChannel() || (!display.checked && form.hidden)) return;

    const version = revision;
    const comments = await readChannel(activeChannel());
    if (version !== revision || document.hidden) return;
    connection = comments !== null;
    updateConnectionStatus();
    if (!comments || !display.checked) return;

    let displayed = 0;
    for (const comment of comments.slice(-6)) {
      if (renderComment(comment, displayed * 410)) displayed++;
    }
    if (displayed) scheduleRotation();
  }

  function showSlide(index, manual = false) {
    clearTimeout(stallTimeout);
    clearTimeout(readySwitch);
    if (manual) returnToBufferedVideo = false;
    videos[current]?.pause();
    slides[current].classList.remove('is-playing');
    current = (index + slides.length) % slides.length;
    manuallyPaused = false;
    shownAt = Date.now();
    const video = videos[current];
    if (video) {
      video.muted = true;
      if (video.currentTime) video.currentTime = 0;
      attemptVideo(video);
    }
    toggle.hidden = !activeChannel();
    syncVideoButtons();
    carousel.dataset.slide = String(current);
    slides.forEach((slide, i) => slide.classList.toggle('is-active', i === current));
    dots.forEach((dot, i) => dot.setAttribute('aria-pressed', String(i === current)));
    clearComments();
    connection = null;
    setComposer(false);
    if (!sending) setStatus('');
    updateConnectionStatus();
    void refreshComments();
  }

  dots.forEach((dot, index) => {
    dot.addEventListener('click', () => {
      if (index !== current) showSlide(index, true);
    });
    dot.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      showSlide(current + (event.key === 'ArrowLeft' ? -1 : 1), true);
      dots[current].focus();
    });
  });

  stage.addEventListener('touchstart', event => {
    touchStart = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  stage.addEventListener('touchend', event => {
    if (!touchStart) return;
    const touch = event.changedTouches[0];
    const horizontal = touch.clientX - touchStart.clientX;
    const vertical = touch.clientY - touchStart.clientY;
    touchStart = null;
    if (Math.abs(horizontal) > 48 && Math.abs(horizontal) > 1.35 * Math.abs(vertical)) {
      showSlide(current + (horizontal < 0 ? 1 : -1), true);
    }
  }, { passive: true });
  stage.addEventListener('touchcancel', () => { touchStart = null; });

  play.addEventListener('click', () => {
    const video = videos[current];
    if (!video) return;
    if (video.paused || video.ended) {
      manuallyPaused = false;
      if (!readyToPlay(video)) video.preload = 'auto';
      void video.play().catch(() => {});
    } else {
      manuallyPaused = true;
      video.pause();
    }
    scheduleRotation();
  });
  sound.addEventListener('click', () => {
    const video = videos[current];
    if (!video) return;
    video.muted = !video.muted;
    syncVideoButtons();
  });
  videos.forEach((video, index) => {
    if (!video) return;
    for (const event of ['play', 'playing', 'pause', 'volumechange']) {
      video.addEventListener(event, () => {
        if (videos[current] !== video) return;
        if (event === 'playing') {
          returnToBufferedVideo = false;
          clearTimeout(stallTimeout);
          slides[index].classList.add('is-playing');
        }
        if (event === 'pause') clearTimeout(stallTimeout);
        syncVideoButtons();
        if (event !== 'volumechange') scheduleRotation();
      });
    }
    for (const event of ['progress', 'canplay', 'canplaythrough']) {
      video.addEventListener(event, () => videoReady(index));
    }
    video.addEventListener('waiting', () => {
      if (videos[current] !== video || !slides[index].classList.contains('is-playing')) return;
      clearTimeout(stallTimeout);
      stallTimeout = setTimeout(() => {
        if (videos[current] === video && homeActive && !document.hidden && !motion.matches && !manuallyPaused && form.hidden && !readyToPlay(video)) {
          returnToBufferedVideo = true;
          showSlide(current + 1);
        }
      }, 3500);
    });
    video.addEventListener('ended', () => {
      if (videos[current] !== video) return;
      if (homeActive && !document.hidden && !motion.matches && form.hidden) showSlide(index + 1);
      else syncVideoButtons();
    });
  });
  toggle.addEventListener('click', () => setComposer(form.hidden));
  document.addEventListener('pointerdown', event => {
    if (!form.hidden && !form.contains(event.target) && !toggle.contains(event.target)) setComposer(false);
  });
  form.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    setComposer(false);
    toggle.focus();
  });
  display.addEventListener('change', () => {
    try { localStorage.setItem('neg-danmaku-display', display.checked ? 'on' : 'off'); } catch {}
    clearComments();
    scheduleRotation();
    void refreshComments();
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled || !homeActive) return;

    const draft = input.value.trim();
    if (!draft || [...draft].length > 80) {
      setStatus('danmaku_length');
      return;
    }

    const channel = activeChannel();
    sending = true;
    setStatus('danmaku_sending');
    updateConnectionStatus();
    try {
      const data = await request(api, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ video: channel, second: 0, text: draft })
      });
      if (!validComment(data.comment)) throw new Error('Invalid comment response');

      messages.delete(channel);
      if (input.value.trim() === draft) input.value = '';
      if (channel === activeChannel()) {
        setStatus('danmaku_saved');
        if (homeActive && display.checked && renderComment(data.comment)) scheduleRotation();
      }
    } catch (error) {
      if (channel === activeChannel()) setStatus(error.message === '429' ? 'danmaku_rate' : 'danmaku_error');
    } finally {
      sending = false;
      updateConnectionStatus();
    }
  });

  document.addEventListener('visibilitychange', () => {
    const video = videos[current];
    if (document.hidden) video?.pause();
    else if (video) attemptVideo(video);
    if (!document.hidden) checkReadyVideo();
    scheduleRotation();
    if (!document.hidden) void refreshComments();
  });
  motion.addEventListener('change', () => {
    if (motion.matches) videos[current]?.pause();
    else {
      warmVideos();
      checkReadyVideo();
    }
    scheduleRotation();
  });
  setInterval(refreshComments, 14000);

  return {
    setHomeActive(active) {
      if (homeActive === active) return;
      homeActive = active;
      if (active) {
        warmVideos();
        showSlide(current);
      } else {
        clearTimeout(readySwitch);
        clearTimeout(stallTimeout);
        videos[current]?.pause();
        setComposer(false);
        clearComments();
      }
    },
    updateLanguage() {
      dots.forEach((dot, index) => {
        dot.setAttribute('aria-label', text(videos[index] ? 'carousel_video' : 'carousel_slide').replace('{index}', String(index + 1)));
      });
      syncVideoButtons();
      setStatus(statusKey);
    }
  };
}
