/* ==========================================================================
   Lightweight Snow Canvas + YouTube Background Music (Autoplay + Toggle)
   ========================================================================== */

(() => {
  /* ------------------------------------------------------------------------
     1. Falling Snow (GPU-friendly capped particle canvas)
     ------------------------------------------------------------------------ */
  const canvas = document.getElementById("snow");
  const ctx = canvas.getContext("2d", { alpha: true });
  const snowToggle = document.getElementById("snow-toggle");

  let snowEnabled = true;
  let rafId = null;
  let width = 0;
  let height = 0;
  let flakes = [];

  function createFlakes() {
    const isMobile = width < 640;
    const count = Math.min(isMobile ? 28 : 52, Math.max(18, Math.floor((width * height) / 26000)));
    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.9 + 0.7,
      speedY: Math.random() * 0.55 + 0.25,
      swayAmp: Math.random() * 0.35 + 0.1,
      phase: Math.random() * Math.PI * 2,
      alpha: Math.random() * 0.48 + 0.18,
    }));
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    createFlakes();
  }

  let lastTime = 0;
  function tick(now) {
    if (!snowEnabled || document.hidden) {
      rafId = null;
      return;
    }

    const dt = lastTime ? Math.min((now - lastTime) / 16.667, 2) : 1;
    lastTime = now;

    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.y += f.speedY * dt;
      f.phase += 0.012 * dt;
      f.x += Math.sin(f.phase) * f.swayAmp * dt;

      if (f.y > height + 4) {
        f.y = -4;
        f.x = Math.random() * width;
      }
      if (f.x > width + 4) f.x = -4;
      if (f.x < -4) f.x = width + 4;

      ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }

    rafId = requestAnimationFrame(tick);
  }

  function startSnow() {
    if (!snowEnabled || rafId || document.hidden) return;
    lastTime = 0;
    rafId = requestAnimationFrame(tick);
  }

  function stopSnow() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    ctx.clearRect(0, 0, width, height);
  }

  function syncSnowUI() {
    snowToggle.setAttribute("aria-pressed", String(snowEnabled));
    canvas.classList.toggle("is-off", !snowEnabled);
  }

  snowToggle.addEventListener("click", () => {
    snowEnabled = !snowEnabled;
    syncSnowUI();
    if (snowEnabled) startSnow();
    else stopSnow();
  });

  let resizeTimer;
  window.addEventListener(
    "resize",
    () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 150);
    },
    { passive: true }
  );

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopSnow();
    else if (snowEnabled) startSnow();
  });

  resize();
  syncSnowUI();
  if (snowEnabled) startSnow();

  /* ------------------------------------------------------------------------
     2. Background Music via local MP3 (<audio id="bg-audio" src="music.mp3">)
     ------------------------------------------------------------------------ */
  const audio = document.getElementById("bg-audio");
  const audioToggle = document.getElementById("audio-toggle");
  const audioStatus = document.getElementById("audio-status");

  audio.volume = 0.6;

  let userPaused = false;
  let awaitingGesture = false;

  function setAudioUI(playing, label) {
    audioToggle.classList.toggle("is-playing", playing);
    audioToggle.setAttribute("aria-pressed", String(playing));
    audioStatus.textContent = label;
  }

  function removeGestureListeners() {
    document.removeEventListener("pointerdown", onFirstGesture);
    document.removeEventListener("keydown", onFirstGesture);
  }

  function addGestureListeners() {
    document.addEventListener("pointerdown", onFirstGesture, { passive: true });
    document.addEventListener("keydown", onFirstGesture, { passive: true });
  }

  async function tryPlay() {
    if (userPaused) return;
    try {
      await audio.play();
      awaitingGesture = false;
      removeGestureListeners();
      setAudioUI(true, "Đang phát");
    } catch {
      awaitingGesture = true;
      setAudioUI(false, "Chạm để bật nhạc");
      addGestureListeners();
    }
  }

  function onFirstGesture(e) {
    if (userPaused || !awaitingGesture) return;
    if (audioToggle.contains(e.target) || snowToggle.contains(e.target)) return;
    tryPlay();
  }

  audioToggle.addEventListener("click", () => {
    if (!audio.paused) {
      userPaused = true;
      awaitingGesture = false;
      removeGestureListeners();
      audio.pause();
      setAudioUI(false, "Đã tắt nhạc");
    } else {
      userPaused = false;
      tryPlay();
    }
  });

  audio.addEventListener("play", () => {
    awaitingGesture = false;
    removeGestureListeners();
    setAudioUI(true, "Đang phát");
  });

  audio.addEventListener("pause", () => {
    if (!awaitingGesture) {
      setAudioUI(false, "Đã tắt nhạc");
    }
  });

  audio.addEventListener("error", () => {
    setAudioUI(false, "Thiếu file music.mp3");
  });

  // Attempt autoplay on load
  tryPlay();
})();
