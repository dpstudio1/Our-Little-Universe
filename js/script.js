/**
 * OUR LITTLE UNIVERSE
 * Cinematic interactive experience
 * --------------------------------------------------
 * This file controls:
 * - Centralized configuration
 * - Scene management
 * - Canvas starfield + shooting stars
 * - Entrance authentication
 * - Cinematic reveal sequence
 * - Interactive memory stars + discovery tracking
 * - Shooting-star wish sequence
 * - Heart constellation animation
 * - Audio controls
 * - Reset / replay
 */

(() => {
  'use strict';

  /* ============================================
     CONFIG (edit everything here)
     ============================================ */
  const CONFIG = {
    password: '2027',
    title: 'Our Little Universe',
    year: '2027',

    starMessages: [
      "Some people make ordinary days extraordinary.",
      "Your smile became one of my favorite things.",
      "Every little moment with you means something.",
      "You made beautiful memories out of simple moments.",
      "Among billions of people, you became my favorite.",
      "Some moments are too special to forget.",
      "If I could choose again, I'd still choose you.",
      "And this is just another chapter of our story."
    ],

    revealLines: [
      "Welcome to our little universe...",
      "Every star has a story.",
      "And every story has a special moment.",
      "Tonight, this universe is all ours."
    ],

    shootingLines: [
      "Make a wish...",
      "If I could make one wish for 2027...",
      "More beautiful moments, more unforgettable memories, and more reasons to smile together."
    ],

    constellationLines: {
      line1: "Among all the stars...",
      line2: "I chose you.",
      line3: "Among millions of stories, mine was the most beautiful with you. ♡"
    },

    finale: {
      eyebrow: "Our little universe",
      lead: "One more year, countless memories, and a universe of possibilities.",
      message: "The universe is endless, but my favorite place is wherever you are.",
      yearLabel: "Happy New Year",
      signature: "Forever exploring, together."
    },

    // Put your licensed/local audio file here (e.g. Amr Diab - W Malo)
    musicPath: 'assets/music/w-malo.mp3',

    // Timings (ms)
    timing: {
      revealLineGap: 2400,
      revealLineDuration: 2600,
      revealCtaDelay: 1200,
      shootingLineGap: 2800,
      shootingWishDelay: 1200,
      shootingCtaDelay: 1600,
      constellationLineGap: 1800,
      constellationCtaDelay: 1400
    }
  };

  /* ============================================
     STATE
     ============================================ */
  const state = {
    currentScene: 1,
    unlocked: false,
    discoveredStars: new Set(),
    isTransitioning: false,
    messageOpen: false,
    activeStarId: null,
    audioReady: false,
    audioPlaying: false,
    musicDesired: true, // default: sound on
    hasEntered: false,
    revealPlayed: false,
    shootingPlayed: false,
    constellationPlayed: false,
    constellationFormed: false,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    visibilityPaused: false
  };

  /* ============================================
     DOM REFS
     ============================================ */
  const $ = (id) => document.getElementById(id);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const dom = {
    body: document.body,
    canvas: $('universe-canvas'),
    scenes: $$('.scene'),
    sceneDots: $$('.scene-indicator__dot'),
    // Entrance
    entranceForm: $('entrance-form'),
    passwordInput: $('password-input'),
    passwordError: $('password-error'),
    enterBtn: $('enter-btn'),
    togglePassword: $('toggle-password'),
    // Reveal
    revealLines: $$('.reveal-line'),
    universeCta: $('universe-cta'),
    toMomentsBtn: $('to-moments-btn'),
    moon: $('moon'),
    // Moments
    starsLayer: $('stars-layer'),
    connectionsSvg: $('moments-connections'),
    starMessage: $('star-message'),
    starMessageIndex: $('star-message-index'),
    starMessageText: $('star-message-text'),
    starMessageClose: $('star-message-close'),
    discoveredCount: $('discovered-count'),
    discoveredTotal: $('discovered-total'),
    progressFill: $('progress-fill'),
    progressDots: $('progress-dots'),
    momentsComplete: $('moments-complete'),
    toShootingBtn: $('to-shooting-btn'),
    momentsSky: $('moments-sky'),
    // Shooting
    shootingLines: $$('.shooting-line'),
    shootingCta: $('shooting-cta'),
    toConstellationBtn: $('to-constellation-btn'),
    // Constellation
    constellationCanvas: $('constellation-canvas'),
    constellationStage: $('constellation-stage'),
    constellationLines: $$('.constellation-line'),
    constellationCta: $('constellation-cta'),
    toFinalBtn: $('to-final-btn'),
    constellationSparkles: $('constellation-sparkles'),
    // Final
    finaleEyebrow: $('finale-eyebrow-text'),
    finaleLead: $('finale-lead'),
    finaleMessage: $('finale-message'),
    finaleYear: $('finale-year'),
    restartBtn: $('restart-btn'),
    // Audio
    audio: $('bg-music'),
    audioSource: $('bg-music-source'),
    audioToggle: $('audio-toggle'),
    audioLabel: $('audio-label')
  };

  /* ============================================
     UTILITIES
     ============================================ */
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const rand = (min, max) => Math.random() * (max - min) + min;
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOutCubic = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function setBodySceneClass(sceneNumber) {
    dom.body.classList.remove(
      'scene-entrance', 'scene-universe', 'scene-moments',
      'scene-shooting', 'scene-constellation', 'scene-final'
    );
    const map = {
      1: 'scene-entrance',
      2: 'scene-universe',
      3: 'scene-moments',
      4: 'scene-shooting',
      5: 'scene-constellation',
      6: 'scene-final'
    };
    dom.body.classList.add(map[sceneNumber] || 'scene-entrance');
  }

  function updateSceneIndicator(sceneNumber) {
    dom.sceneDots.forEach((dot) => {
      const n = Number(dot.dataset.sceneDot);
      dot.classList.toggle('is-active', n === sceneNumber);
      dot.classList.toggle('is-past', n < sceneNumber);
    });
  }

  function showIndicator(show) {
    dom.body.classList.toggle('show-indicator', show);
  }

  /* ============================================
     SCENE MANAGER
     ============================================ */
  function goToScene(sceneNumber, options = {}) {
    if (state.isTransitioning) return;
    const target = dom.scenes.find((s) => Number(s.dataset.scene) === sceneNumber);
    const current = dom.scenes.find((s) => Number(s.dataset.scene) === state.currentScene);
    if (!target || target === current) return;

    state.isTransitioning = true;
    const leavingClass = options.leavingClass || null;

    if (current) {
      current.classList.add('is-leaving');
      if (leavingClass) current.classList.add(leavingClass);
      current.setAttribute('aria-hidden', 'true');
    }

    // Prepare target
    target.classList.add('is-active');
    target.setAttribute('aria-hidden', 'false');

    // Scroll to top for the new scene
    target.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: state.reducedMotion ? 'auto' : 'smooth' });

    setBodySceneClass(sceneNumber);
    updateSceneIndicator(sceneNumber);
    state.currentScene = sceneNumber;

    const transitionMs = state.reducedMotion ? 50 : 1250;

    window.setTimeout(() => {
      if (current) {
        current.classList.remove('is-active', 'is-leaving');
        if (leavingClass) current.classList.remove(leavingClass);
      }
      state.isTransitioning = false;

      // Focus management: move focus to the scene heading or first focusable
      focusScene(sceneNumber);

      // Scene entry hooks
      onSceneEnter(sceneNumber);
    }, transitionMs);
  }

  function focusScene(sceneNumber) {
    const scene = dom.scenes.find((s) => Number(s.dataset.scene) === sceneNumber);
    if (!scene) return;
    const focusTarget = scene.querySelector('h1, h2, [data-focus]') || scene;
    if (focusTarget && typeof focusTarget.focus === 'function') {
      // Temporarily make focusable if needed
      const hadTabindex = focusTarget.hasAttribute('tabindex');
      if (!hadTabindex) focusTarget.setAttribute('tabindex', '-1');
      focusTarget.focus({ preventScroll: true });
      if (!hadTabindex) {
        focusTarget.addEventListener('blur', () => focusTarget.removeAttribute('tabindex'), { once: true });
      }
    }
  }

  function onSceneEnter(sceneNumber) {
    switch (sceneNumber) {
      case 2:
        startUniverseReveal();
        break;
      case 3:
        // nothing special; stars are ready
        break;
      case 4:
        startShootingSequence();
        break;
      case 5:
        startConstellationSequence();
        break;
      case 6:
        // finale is static; ensure constellation remains drawn
        break;
      default:
        break;
    }
  }

  /* ============================================
     CANVAS: STARFIELD + NEBULA + SHOOTING STARS
     ============================================ */
  const canvasState = {
    ctx: null,
    w: 0,
    h: 0,
    dpr: 1,
    stars: [],
    nebula: [],
    shooters: [],
    raf: null,
    lastTime: 0,
    running: false,
    // mood controls
    density: 1,
    twinkleBoost: 1,
    shooterChance: 0.0022,
    parallaxX: 0,
    parallaxY: 0,
    targetParallaxX: 0,
    targetParallaxY: 0
  };

  function initCanvas() {
    const c = dom.canvas;
    if (!c) return;
    canvasState.ctx = c.getContext('2d');
    resizeCanvas();
    createStarfield();
    createNebula();
    startCanvasLoop();
  }

  function resizeCanvas() {
    const c = dom.canvas;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const oldW = canvasState.w || window.innerWidth;
    const oldH = canvasState.h || window.innerHeight;
    const w = window.innerWidth;
    const h = window.innerHeight;

    canvasState.dpr = dpr;
    canvasState.w = w;
    canvasState.h = h;
    c.width = Math.floor(w * dpr);
    c.height = Math.floor(h * dpr);
    c.style.width = w + 'px';
    c.style.height = h + 'px';

    const ctx = canvasState.ctx;
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Reposition stars proportionally so they stay distributed across the whole screen
    if (canvasState.stars.length > 0 && oldW > 0 && oldH > 0) {
      const scaleX = w / oldW;
      const scaleY = h / oldH;
      canvasState.stars.forEach((s) => {
        s.x = s.x * scaleX;
        s.y = s.y * scaleY;
      });

      // Scale active shooting stars too (keeps them visually consistent)
      canvasState.shooters.forEach((sh) => {
        sh.x *= scaleX;
        sh.y *= scaleY;
        sh.vx *= scaleX;
        sh.vy *= scaleY;
        sh.length *= (scaleX + scaleY) / 2;
      });

      createNebula();
    } else if (canvasState.nebula.length === 0) {
      createNebula();
    }
  }

  function createStarfield() {
    const { w, h } = canvasState;
    const area = w * h;
    // Density: scale with area but cap for performance
    const baseCount = Math.round(clamp(area / 900, 220, 560));
    const count = baseCount;
    const stars = [];

    for (let i = 0; i < count; i++) {
      const layer = Math.random();
      let radius;
      let alpha;
      let speed;
      if (layer < 0.6) {
        // small distant stars
        radius = rand(0.2, 0.9);
        alpha = rand(0.25, 0.7);
        speed = rand(0.2, 0.6);
      } else if (layer < 0.9) {
        // mid stars
        radius = rand(0.8, 1.6);
        alpha = rand(0.45, 0.9);
        speed = rand(0.4, 1.0);
      } else {
        // bright hero stars
        radius = rand(1.4, 2.4);
        alpha = rand(0.7, 1);
        speed = rand(0.6, 1.2);
      }

      const tintRoll = Math.random();
      let tint = '#FFFFFF';
      if (tintRoll < 0.12) tint = '#F2DCE8';      // soft pink
      else if (tintRoll < 0.28) tint = '#D7D0FF';  // lavender
      else if (tintRoll < 0.42) tint = '#D9E8FF';  // pale blue
      else if (tintRoll < 0.52) tint = '#FFF4D8';  // warm white

      stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: radius,
        baseAlpha: alpha,
        alpha: alpha,
        twinkleSpeed: speed,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleAmp: rand(0.12, 0.35),
        tint,
        depth: rand(0.2, 1) // for parallax
      });
    }

    canvasState.stars = stars;
  }

  function createNebula() {
    const { w, h } = canvasState;
    const blobs = [];
    const configs = [
      { x: 0.18, y: 0.28, r: 0.28, color: 'rgba(117, 100, 216, 0.12)' },
      { x: 0.78, y: 0.22, r: 0.24, color: 'rgba(169, 155, 255, 0.10)' },
      { x: 0.72, y: 0.72, r: 0.30, color: 'rgba(64, 90, 160, 0.10)' },
      { x: 0.28, y: 0.78, r: 0.22, color: 'rgba(242, 185, 212, 0.06)' },
      { x: 0.52, y: 0.45, r: 0.36, color: 'rgba(30, 50, 110, 0.10)' }
    ];

    configs.forEach((c) => {
      blobs.push({
        x: c.x * w,
        y: c.y * h,
        r: c.r * Math.max(w, h),
        color: c.color,
        phase: Math.random() * Math.PI * 2,
        drift: rand(0.00008, 0.00018)
      });
    });

    canvasState.nebula = blobs;
  }

  function spawnShootingStar(options = {}) {
    const { w, h } = canvasState;
    const fromLeft = Math.random() > 0.3;
    const startX = options.startX !== undefined ? options.startX : (fromLeft ? rand(-w * 0.1, w * 0.35) : rand(w * 0.45, w * 1.05));
    const startY = options.startY !== undefined ? options.startY : rand(h * 0.05, h * 0.45);
    const angle = options.angle !== undefined ? options.angle : rand(0.25, 0.55); // radians downward-ish to right
    const speed = options.speed !== undefined ? options.speed : rand(700, 1200) * (w / 1400 + 0.5);
    const length = options.length !== undefined ? options.length : rand(140, 260);
    const life = options.life !== undefined ? options.life : rand(0.9, 1.6);
    const thickness = options.thickness !== undefined ? options.thickness : rand(1.2, 2.2);

    canvasState.shooters.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      length,
      life,
      maxLife: life,
      thickness,
      alpha: 1,
      hue: options.hue || 'white'
    });
  }

  function triggerHeroShootingStar() {
    // A more dramatic, slower shooting star for Scene 4
    const { w, h } = canvasState;
    spawnShootingStar({
      startX: w * 0.15,
      startY: h * 0.18,
      angle: 0.42,
      speed: rand(450, 650),
      length: Math.max(220, w * 0.18),
      life: 2.2,
      thickness: 2.4
    });
    // A small trailing one
    window.setTimeout(() => {
      spawnShootingStar({
        startX: w * 0.55,
        startY: h * 0.25,
        angle: 0.5,
        speed: rand(500, 700),
        length: Math.max(160, w * 0.12),
        life: 1.6,
        thickness: 1.6
      });
    }, 900);
  }

  function updateCanvas(dt, time) {
    // ease parallax
    canvasState.parallaxX = lerp(canvasState.parallaxX, canvasState.targetParallaxX, 0.03);
    canvasState.parallaxY = lerp(canvasState.parallaxY, canvasState.targetParallaxY, 0.03);

    // twinkle
    const twinkleBoost = canvasState.twinkleBoost;
    for (let i = 0; i < canvasState.stars.length; i++) {
      const s = canvasState.stars[i];
      const t = time * 0.001 * s.twinkleSpeed + s.twinklePhase;
      const tw = (Math.sin(t) + Math.sin(t * 2.13) * 0.35) * 0.5;
      s.alpha = clamp(s.baseAlpha + tw * s.twinkleAmp * twinkleBoost, 0.08, 1);
    }

    // update shooters
    for (let i = canvasState.shooters.length - 1; i >= 0; i--) {
      const sh = canvasState.shooters[i];
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.life -= dt;
      const t = clamp(sh.life / sh.maxLife, 0, 1);
      sh.alpha = easeOutCubic(t);
      if (sh.life <= 0 || sh.x > canvasState.w + 400 || sh.y > canvasState.h + 400) {
        canvasState.shooters.splice(i, 1);
      }
    }

    // random ambient shooting stars (subtle)
    if (!state.reducedMotion && state.currentScene !== 1) {
      const chance = canvasState.shooterChance;
      if (Math.random() < chance) {
        spawnShootingStar();
      }
    }
  }

  function drawCanvas(time) {
    const ctx = canvasState.ctx;
    if (!ctx) return;
    const { w, h } = canvasState;

    ctx.clearRect(0, 0, w, h);

    // Background gradient base (subtle reinforcement over CSS)
    // (We keep the CSS gradient as the main background; canvas paints stars/nebula on top.)

    // Nebula blobs
    for (let i = 0; i < canvasState.nebula.length; i++) {
      const n = canvasState.nebula[i];
      const driftX = Math.sin(time * n.drift + n.phase) * 18;
      const driftY = Math.cos(time * n.drift * 0.8 + n.phase) * 12;
      const g = ctx.createRadialGradient(n.x + driftX, n.y + driftY, 0, n.x + driftX, n.y + driftY, n.r);
      g.addColorStop(0, n.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    // Stars
    const px = canvasState.parallaxX;
    const py = canvasState.parallaxY;
    for (let i = 0; i < canvasState.stars.length; i++) {
      const s = canvasState.stars[i];
      const ox = px * s.depth * 10;
      const oy = py * s.depth * 10;
      const x = s.x + ox;
      const y = s.y + oy;
      if (x < -5 || x > w + 5 || y < -5 || y > h + 5) continue;

      ctx.globalAlpha = s.alpha;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(x, y, s.r, 0, Math.PI * 2);
      ctx.fill();

      // Soft glow for bigger stars
      if (s.r > 1.4) {
        ctx.globalAlpha = s.alpha * 0.25;
        ctx.beginPath();
        ctx.arc(x, y, s.r * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Shooting stars
    for (let i = 0; i < canvasState.shooters.length; i++) {
      const sh = canvasState.shooters[i];
      const angle = Math.atan2(sh.vy, sh.vx);
      const tailX = sh.x - Math.cos(angle) * sh.length;
      const tailY = sh.y - Math.sin(angle) * sh.length;

      const grad = ctx.createLinearGradient(sh.x, sh.y, tailX, tailY);
      grad.addColorStop(0, `rgba(255, 255, 255, ${0.95 * sh.alpha})`);
      grad.addColorStop(0.25, `rgba(220, 235, 255, ${0.55 * sh.alpha})`);
      grad.addColorStop(0.6, `rgba(169, 155, 255, ${0.18 * sh.alpha})`);
      grad.addColorStop(1, 'rgba(255,255,255,0)');

      ctx.strokeStyle = grad;
      ctx.lineWidth = sh.thickness;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sh.x, sh.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      // head glow
      const headGlow = ctx.createRadialGradient(sh.x, sh.y, 0, sh.x, sh.y, 10);
      headGlow.addColorStop(0, `rgba(255,255,255,${0.9 * sh.alpha})`);
      headGlow.addColorStop(0.4, `rgba(210, 225, 255,${0.35 * sh.alpha})`);
      headGlow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = headGlow;
      ctx.beginPath();
      ctx.arc(sh.x, sh.y, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    // Final scene heart overlay on the main background
    drawFinalHeartOverlay(ctx, w, h, time);
  }

  function canvasLoop(timestamp) {
    if (!canvasState.running) return;
    if (state.visibilityPaused) {
      canvasState.raf = requestAnimationFrame(canvasLoop);
      return;
    }

    if (!canvasState.lastTime) canvasState.lastTime = timestamp;
    const dt = Math.min((timestamp - canvasState.lastTime) / 1000, 0.05);
    canvasState.lastTime = timestamp;

    updateCanvas(dt, timestamp);
    drawCanvas(timestamp);

    // Also advance constellation animation when active
    if (constellationAnim.active) {
      updateConstellationAnimation(timestamp);
      drawConstellation();
    }

    canvasState.raf = requestAnimationFrame(canvasLoop);
  }

  function startCanvasLoop() {
    if (canvasState.running) return;
    canvasState.running = true;
    canvasState.lastTime = 0;
    canvasState.raf = requestAnimationFrame(canvasLoop);
  }

  function stopCanvasLoop() {
    canvasState.running = false;
    if (canvasState.raf) {
      cancelAnimationFrame(canvasState.raf);
      canvasState.raf = null;
    }
  }

  /* ============================================
     AUDIO
     ============================================ */
  function initAudio() {
    if (!dom.audio) return;
    // Set configured path
    if (dom.audioSource && CONFIG.musicPath) {
      dom.audioSource.src = CONFIG.musicPath;
      dom.audio.load();
    }
    dom.audio.volume = 0.72;

    dom.audio.addEventListener('playing', () => {
      state.audioPlaying = true;
      dom.audioToggle.classList.add('is-playing');
      dom.audioToggle.setAttribute('aria-pressed', 'true');
      dom.audioToggle.setAttribute('aria-label', 'Mute music');
      dom.audioLabel.textContent = 'Sound on';
    });
    dom.audio.addEventListener('pause', () => {
      state.audioPlaying = false;
      dom.audioToggle.classList.remove('is-playing');
      dom.audioToggle.setAttribute('aria-pressed', 'false');
      dom.audioToggle.setAttribute('aria-label', 'Play music');
      dom.audioLabel.textContent = 'Sound off';
    });
    dom.audio.addEventListener('error', () => {
      // Missing file or unsupported; keep control usable but informative
      state.audioReady = false;
      state.audioPlaying = false;
      dom.audioToggle.classList.remove('is-playing');
      dom.audioToggle.setAttribute('aria-pressed', 'false');
      dom.audioLabel.textContent = 'No audio';
      dom.audioToggle.title = 'Music file not found. Add your track to assets/music/background-music.mp3';
    });
  }

  async function playAudio() {
    if (!dom.audio) return;
    try {
      await dom.audio.play();
      state.audioReady = true;
      state.musicDesired = true;
      // UI will be synced by 'playing' event, but sync here too.
      syncAudioUI();
    } catch (err) {
      // Browser blocked it or file missing; user can press toggle
      console.warn('[Universe] Audio could not start:', err.message || err);
      state.audioPlaying = false;
      dom.audioToggle.classList.remove('is-playing');
      dom.audioToggle.setAttribute('aria-pressed', 'false');
      dom.audioToggle.setAttribute('aria-label', 'Play music');
      dom.audioLabel.textContent = 'Sound off';
    }
  }

  function pauseAudio() {
    if (!dom.audio) return;
    dom.audio.pause();
  }

  function toggleAudio() {
    if (!dom.audio) return;
    if (dom.audio.paused) {
      state.musicDesired = true;
      playAudio();
    } else {
      state.musicDesired = false;
      pauseAudio();
    }
  }

  function syncAudioUI() {
    if (!dom.audio || !dom.audioToggle) return;
    const playing = !dom.audio.paused && !dom.audio.ended;
    state.audioPlaying = playing;
    dom.audioToggle.classList.toggle('is-playing', playing);
    dom.audioToggle.setAttribute('aria-pressed', playing ? 'true' : 'false');
    dom.audioToggle.setAttribute('aria-label', playing ? 'Mute music' : 'Play music');
    dom.audioLabel.textContent = playing ? 'Sound on' : (state.musicDesired ? 'Sound on' : 'Sound off');
    // When paused but desired (e.g. blocked before gesture), keep label as Sound on? 
    // Better show actual state:
    if (!playing) dom.audioLabel.textContent = 'Sound off';
  }

  /* ============================================
     SCENE 01: ENTRANCE
     ============================================ */
  function initEntrance() {
    if (!dom.entranceForm) return;

    dom.entranceForm.addEventListener('submit', onEntranceSubmit);

    // Enter key is naturally handled by form submit, but we ensure nice UX
    dom.passwordInput.addEventListener('input', () => {
      clearPasswordError();
    });

    // Password visibility toggle
    if (dom.togglePassword) {
      dom.togglePassword.addEventListener('click', () => {
        const isHidden = dom.passwordInput.type === 'password';
        dom.passwordInput.type = isHidden ? 'text' : 'password';
        dom.togglePassword.classList.toggle('is-visible', isHidden);
        dom.togglePassword.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
        dom.passwordInput.focus({ preventScroll: true });
      });
    }
  }

  function showPasswordError(message) {
    dom.passwordError.textContent = message;
    dom.passwordError.classList.add('is-visible');
    dom.passwordInput.setAttribute('aria-invalid', 'true');
    dom.passwordInput.closest('.field').classList.add('has-error');

    // shake
    const wrap = dom.passwordInput.closest('.field__input-wrap');
    wrap.classList.remove('shake');
    // force reflow to restart animation
    void wrap.offsetWidth;
    wrap.classList.add('shake');
  }

  function clearPasswordError() {
    if (!dom.passwordError.textContent) return;
    dom.passwordError.textContent = '';
    dom.passwordError.classList.remove('is-visible');
    dom.passwordInput.setAttribute('aria-invalid', 'false');
    dom.passwordInput.closest('.field').classList.remove('has-error');
  }

  async function onEntranceSubmit(e) {
    e.preventDefault();
    if (state.unlocked) return;

    const value = (dom.passwordInput.value || '').trim();
    if (!value) {
      showPasswordError('Please enter our secret word.');
      dom.passwordInput.focus();
      return;
    }

    if (value !== CONFIG.password) {
      showPasswordError('That is not it... try again, my love.');
      dom.passwordInput.select();
      return;
    }

    // Success
    state.unlocked = true;
    clearPasswordError();
    dom.enterBtn.disabled = true;
    dom.passwordInput.disabled = true;
    dom.togglePassword.disabled = true;
    dom.enterBtn.querySelector('.btn-primary__text').textContent = 'Welcome...';

    // Start music on this user gesture (allowed by browsers)
    // Default is sound-on; respect the user's toggle choice if they turned it off before entering.
    if (state.musicDesired) {
      playAudio();
    } else {
      pauseAudio();
    }

    // A gentle pause then transition
    await wait(state.reducedMotion ? 100 : 700);

    // Mark entrance as leaving for animation
    const entranceScene = $('scene-entrance');
    entranceScene.classList.add('is-leaving');

    await wait(state.reducedMotion ? 50 : 900);

    // Move to universe scene
    showIndicator(true);
    goToScene(2);

    // increase star twinkle for reveal
    canvasState.twinkleBoost = 1.4;
    canvasState.shooterChance = 0.003;
  }

  /* ============================================
     SCENE 02: UNIVERSE REVEAL
     ============================================ */
  async function startUniverseReveal() {
    if (state.revealPlayed) return;
    state.revealPlayed = true;

    const lines = dom.revealLines;
    const eyebrow = document.querySelector('.universe-reveal__eyebrow');

    // Prepare: ensure hidden
    lines.forEach((l) => { l.classList.remove('is-visible', 'is-past'); });
    dom.universeCta.classList.remove('is-visible');
    dom.moon.classList.remove('is-visible');
    if (eyebrow) eyebrow.classList.remove('is-visible');

    // Start with darker mood that slowly brightens (canvas filter handled by body class)
    canvasState.twinkleBoost = 0.6;
    canvasState.shooterChance = 0.001;

    await wait(state.reducedMotion ? 50 : 800);

    // Show eyebrow
    if (eyebrow) eyebrow.classList.add('is-visible');

    await wait(state.reducedMotion ? 50 : 900);

    // Moon appears
    dom.moon.classList.add('is-visible');

    // Gradually brighten twinkle
    canvasState.twinkleBoost = 1.2;

    // Reveal lines one by one
    for (let i = 0; i < lines.length; i++) {
      // Mark previous as past
      if (i > 0) {
        lines[i - 1].classList.remove('is-visible');
        lines[i - 1].classList.add('is-past');
      }
      lines[i].classList.add('is-visible');

      // A soft shooting star on the 2nd line
      if (i === 1) {
        window.setTimeout(() => spawnShootingStar({ speed: 700, life: 1.6 }), 600);
      }

      // Keep last line fully visible (don't mark as past)
      const hold = (i === lines.length - 1)
        ? (state.reducedMotion ? 100 : CONFIG.timing.revealLineDuration + 400)
        : (state.reducedMotion ? 50 : CONFIG.timing.revealLineDuration);

      await wait(hold);
    }

    // gentle shooting star
    spawnShootingStar({ speed: 600, life: 1.8, length: 200 });

    // Show CTA
    await wait(state.reducedMotion ? 50 : CONFIG.timing.revealCtaDelay);
    dom.universeCta.classList.add('is-visible');
    canvasState.shooterChance = 0.0025;
  }

  /* ============================================
     SCENE 03: OUR LITTLE MOMENTS (INTERACTIVE STARS)
     ============================================ */
  const starLayout = [
    // Positions are percentages (left, top) within the sky area.
    // Chosen to feel naturally scattered and to avoid the center message zone.
    { id: 0, x: 12, y: 22, size: 1.15, label: 'Star 01' },
    { id: 1, x: 28, y: 38, size: 0.9,  label: 'Star 02' },
    { id: 2, x: 18, y: 68, size: 1.0,  label: 'Star 03' },
    { id: 3, x: 42, y: 18, size: 0.85, label: 'Star 04' },
    { id: 4, x: 58, y: 34, size: 1.25, label: 'Star 05' },
    { id: 5, x: 72, y: 16, size: 0.95, label: 'Star 06' },
    { id: 6, x: 82, y: 46, size: 1.1,  label: 'Star 07' },
    { id: 7, x: 68, y: 70, size: 1.0,  label: 'Star 08' }
  ];

  function initMoments() {
    buildStars();
    buildProgressDots();
    updateDiscoveryUI();

    dom.starMessageClose.addEventListener('click', closeStarMessage);
    // Close on background click (outside card)
    dom.starMessage.addEventListener('click', (e) => {
      if (e.target === dom.starMessage) closeStarMessage();
    });
    // Escape to close
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.messageOpen && state.currentScene === 3) {
        closeStarMessage();
      }
    });
  }

  function buildStars() {
    dom.starsLayer.innerHTML = '';
    // Clear existing connection lines (keep defs)
    const defs = dom.connectionsSvg.querySelector('defs');
    dom.connectionsSvg.innerHTML = '';
    if (defs) dom.connectionsSvg.appendChild(defs);

    const total = CONFIG.starMessages.length;
    // Use configured messages count (supports 8 by default, but flexible)
    const layout = getLayoutForCount(total);

    layout.forEach((item, index) => {
      const btn = document.createElement('button');
      btn.className = 'sky-star';
      btn.type = 'button';
      btn.dataset.starId = String(index);
      btn.setAttribute('aria-label', `Open memory ${index + 1}`);
      btn.setAttribute('aria-pressed', 'false');
      btn.style.left = item.x + '%';
      btn.style.top = item.y + '%';

      // size scaling
      const scale = item.size || 1;
      btn.style.setProperty('--star-scale', scale);

      // inner structure
      btn.innerHTML = `
        <span class="sky-star__glow" aria-hidden="true"></span>
        <span class="sky-star__ring" aria-hidden="true"></span>
        <span class="sky-star__spike sky-star__spike--v" aria-hidden="true"></span>
        <span class="sky-star__spike sky-star__spike--h" aria-hidden="true"></span>
        <span class="sky-star__core" aria-hidden="true"></span>
        <span class="sky-star__label" aria-hidden="true">${pad2(index + 1)}</span>
      `;

      // Apply per-star twinkle via CSS animation on the core/glow
      const duration = (3.4 + (index * 0.37) % 2.2).toFixed(2);
      const delay = (-(index * 0.73) % 3).toFixed(2);
      const glow = btn.querySelector('.sky-star__glow');
      const core = btn.querySelector('.sky-star__core');
      if (glow) glow.style.animation = `twinkle ${duration}s ease-in-out ${delay}s infinite`;
      if (core) core.style.animation = `twinkle ${duration}s ease-in-out ${delay}s infinite`;

      // Slight scale for variety
      if (scale !== 1) {
        core.style.width = (6 * scale) + 'px';
        core.style.height = (6 * scale) + 'px';
      }

      btn.addEventListener('click', () => onStarClick(index));

      dom.starsLayer.appendChild(btn);
    });

    // Render total count
    dom.discoveredTotal.textContent = String(total);
  }

  function getLayoutForCount(count) {
    // If config matches our default 8, use handcrafted layout.
    if (count === starLayout.length) return starLayout;
    // Otherwise generate a pleasant scattered layout.
    const positions = [];
    const cols = count <= 4 ? 2 : count <= 6 ? 3 : 4;
    const rows = Math.ceil(count / cols);
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / cols);
      const col = i % cols;
      const cellW = 80 / cols;
      const cellH = 70 / rows;
      const jitterX = ((i * 37) % 17) - 8;
      const jitterY = ((i * 53) % 15) - 7;
      positions.push({
        id: i,
        x: clamp(10 + col * cellW + cellW * 0.5 + jitterX, 8, 90),
        y: clamp(15 + row * cellH + cellH * 0.5 + jitterY, 12, 82),
        size: 0.9 + ((i % 3) * 0.12),
        label: `Star ${pad2(i + 1)}`
      });
    }
    return positions;
  }

  function buildProgressDots() {
    dom.progressDots.innerHTML = '';
    const total = CONFIG.starMessages.length;
    for (let i = 0; i < total; i++) {
      const dot = document.createElement('span');
      dot.className = 'progress__dot';
      dot.dataset.dotIndex = String(i);
      dom.progressDots.appendChild(dot);
    }
  }

  function onStarClick(index) {
    if (state.messageOpen) {
      // If clicking the same star, close; if another, switch.
      if (state.activeStarId === index) {
        closeStarMessage();
        return;
      }
      // Switch message
      closeStarMessage(true);
      // Small delay for smooth swap
      window.setTimeout(() => openStarMessage(index), 180);
      return;
    }
    openStarMessage(index);
  }

  function openStarMessage(index) {
    const message = CONFIG.starMessages[index];
    if (!message) return;

    state.messageOpen = true;
    state.activeStarId = index;

    // Mark discovered
    const wasNew = !state.discoveredStars.has(index);
    state.discoveredStars.add(index);

    // Update UI
    dom.starMessageIndex.textContent = `Star ${pad2(index + 1)}`;
    renderMessageText(message);
    dom.starMessage.classList.add('is-open');
    dom.starMessage.setAttribute('aria-hidden', 'false');
    dom.momentsSky.classList.add('message-open');

    // Highlight active star
    $$('.sky-star', dom.starsLayer).forEach((btn) => {
      const id = Number(btn.dataset.starId);
      const isActive = id === index;
      btn.classList.toggle('is-active', isActive);
      if (isActive) btn.classList.add('is-discovered');
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    // Draw a connection line from star to message center (subtle visual)
    drawConnectionToCenter(index);

    // Update discovery progress
    updateDiscoveryUI();

    // Focus close button for accessibility
    window.requestAnimationFrame(() => {
      dom.starMessageClose.focus({ preventScroll: true });
    });

    // If just discovered last one, trigger completion after a moment
    if (wasNew && state.discoveredStars.size === CONFIG.starMessages.length) {
      window.setTimeout(() => {
        showMomentsCompletion();
      }, 900);
    }
  }

  function closeStarMessage(immediate) {
    if (!state.messageOpen && !immediate) return;
    state.messageOpen = false;
    const lastId = state.activeStarId;
    state.activeStarId = null;

    dom.starMessage.classList.remove('is-open');
    dom.starMessage.setAttribute('aria-hidden', 'true');
    dom.momentsSky.classList.remove('message-open');

    $$('.sky-star', dom.starsLayer).forEach((btn) => {
      btn.classList.remove('is-active');
      btn.setAttribute('aria-pressed', 'false');
    });

    clearConnections();

    // Return focus to the star that was active
    if (lastId !== null && !immediate) {
      const starBtn = dom.starsLayer.querySelector(`[data-star-id="${lastId}"]`);
      if (starBtn) starBtn.focus({ preventScroll: true });
    }
  }

  function renderMessageText(text) {
    // Render with a gentle character reveal (typewriter-like but smooth)
    dom.starMessageText.innerHTML = '';
    const prefersReduced = state.reducedMotion;
    const chars = Array.from(text);

    chars.forEach((ch) => {
      const span = document.createElement('span');
      span.className = 'char';
      span.textContent = ch;
      if (prefersReduced) span.classList.add('is-visible');
      dom.starMessageText.appendChild(span);
    });

    if (prefersReduced) return;

    // Animate characters in
    const spans = $$('.char', dom.starMessageText);
    spans.forEach((span, i) => {
      span.style.transitionDelay = (i * 18) + 'ms';
      // Force reflow per batch is not needed; just add class on next frame
    });
    requestAnimationFrame(() => {
      spans.forEach((span) => span.classList.add('is-visible'));
    });
  }

  function updateDiscoveryUI() {
    const total = CONFIG.starMessages.length;
    const found = state.discoveredStars.size;
    dom.discoveredCount.textContent = String(found);
    dom.discoveredTotal.textContent = String(total);

    const pct = total === 0 ? 0 : (found / total) * 100;
    dom.progressFill.style.width = pct + '%';

    // Update dots
    $$('.progress__dot', dom.progressDots).forEach((dot) => {
      const idx = Number(dot.dataset.dotIndex);
      dot.classList.toggle('is-found', state.discoveredStars.has(idx));
    });

    // Mark discovered stars visually
    $$('.sky-star', dom.starsLayer).forEach((btn) => {
      const idx = Number(btn.dataset.starId);
      btn.classList.toggle('is-discovered', state.discoveredStars.has(idx));
    });
  }

  function showMomentsCompletion() {
    if (state.discoveredStars.size < CONFIG.starMessages.length) return;
    dom.momentsComplete.classList.add('is-visible');
  }

  function drawConnectionToCenter(starIndex) {
    clearConnections();
    const starBtn = dom.starsLayer.querySelector(`[data-star-id="${starIndex}"]`);
    if (!starBtn) return;

    const skyRect = dom.momentsSky.getBoundingClientRect();
    const starRect = starBtn.getBoundingClientRect();

    const x1 = starRect.left - skyRect.left + starRect.width / 2;
    const y1 = starRect.top - skyRect.top + starRect.height / 2;
    // Target: center of the message card area
    const card = dom.starMessage.querySelector('.star-message__card');
    const cardRect = card.getBoundingClientRect();
    // Connect to the nearest edge point of the card
    const cx = cardRect.left - skyRect.left + cardRect.width / 2;
    const cy = cardRect.top - skyRect.top + cardRect.height / 2;
    const dx = x1 - cx;
    const dy = y1 - cy;
    const len = Math.max(Math.hypot(dx, dy), 1);
    const edgeX = cx + (dx / len) * (cardRect.width * 0.45);
    const edgeY = cy + (dy / len) * (cardRect.height * 0.45);

    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', x1.toFixed(1));
    line.setAttribute('y1', y1.toFixed(1));
    line.setAttribute('x2', edgeX.toFixed(1));
    line.setAttribute('y2', edgeY.toFixed(1));
    dom.connectionsSvg.appendChild(line);

    // Animate in
    requestAnimationFrame(() => {
      line.classList.add('is-visible');
    });
  }

  function clearConnections() {
    const defs = dom.connectionsSvg.querySelector('defs');
    dom.connectionsSvg.innerHTML = '';
    if (defs) dom.connectionsSvg.appendChild(defs);
  }

  function resetMoments() {
    state.discoveredStars.clear();
    state.messageOpen = false;
    state.activeStarId = null;
    dom.starMessage.classList.remove('is-open');
    dom.starMessage.setAttribute('aria-hidden', 'true');
    dom.momentsSky.classList.remove('message-open');
    dom.momentsComplete.classList.remove('is-visible');
    dom.starMessageText.innerHTML = '';
    clearConnections();
    // rebuild stars to reset classes/handlers cleanly
    buildStars();
    buildProgressDots();
    updateDiscoveryUI();
  }

  /* ============================================
     SCENE 04: SHOOTING STARS (WISH SEQUENCE)
     ============================================ */
  async function startShootingSequence() {
    if (state.shootingPlayed) return;
    state.shootingPlayed = true;

    const lines = dom.shootingLines;
    const eyebrow = document.querySelector('.shooting__eyebrow');

    // Reset
    lines.forEach((l) => l.classList.remove('is-visible', 'is-past'));
    dom.shootingCta.classList.remove('is-visible');
    if (eyebrow) eyebrow.classList.remove('is-visible');

    // Mood
    canvasState.shooterChance = 0.0015;
    canvasState.twinkleBoost = 0.9;

    await wait(state.reducedMotion ? 50 : 700);
    if (eyebrow) eyebrow.classList.add('is-visible');

    await wait(state.reducedMotion ? 50 : 900);

    // Trigger hero shooting star as "Make a wish..." appears
    triggerHeroShootingStar();
    // A little extra sparkle
    window.setTimeout(() => spawnShootingStar({ speed: 800, length: 180, life: 1.4 }), 1400);

    // Line 0: "Make a wish..."
    lines[0].classList.add('is-visible');

    await wait(state.reducedMotion ? 80 : CONFIG.timing.shootingLineGap);

    // Line 1
    lines[0].classList.remove('is-visible');
    lines[0].classList.add('is-past');
    lines[1].classList.add('is-visible');

    // Another shooting star
    window.setTimeout(() => spawnShootingStar({ startX: canvasState.w * 0.6, startY: canvasState.h * 0.15, angle: 0.55, speed: 650, life: 1.8, length: 200 }), 500);

    await wait(state.reducedMotion ? 80 : CONFIG.timing.shootingLineGap + CONFIG.timing.shootingWishDelay);

    // Line 2 (final)
    lines[1].classList.remove('is-visible');
    lines[1].classList.add('is-past');
    lines[2].classList.add('is-visible');

    await wait(state.reducedMotion ? 80 : CONFIG.timing.shootingCtaDelay + 1200);

    dom.shootingCta.classList.add('is-visible');
    canvasState.shooterChance = 0.003;
  }

  function resetShooting() {
    state.shootingPlayed = false;
    dom.shootingLines.forEach((l) => l.classList.remove('is-visible', 'is-past'));
    dom.shootingCta.classList.remove('is-visible');
    const eyebrow = document.querySelector('.shooting__eyebrow');
    if (eyebrow) eyebrow.classList.remove('is-visible');
  }

  /* ============================================
     SCENE 05: HEART CONSTELLATION
     ============================================ */
  const constellationAnim = {
    active: false,
    started: false,
    startTime: 0,
    duration: 4200, // ms for stars to travel/form
    lineDuration: 2200,
    pulseStart: 0,
    formed: false,
    points: [],
    targetPoints: [],
    linesProgress: 0,
    sparklesSpawned: false,
    width: 0,
    height: 0,
    dpr: 1,
    lastTimestamp: 0
  };

  function initConstellationCanvas() {
    const c = dom.constellationCanvas;
    if (!c) return;
    resizeConstellationCanvas();
    window.addEventListener('resize', handleResize);
  }

  function resizeConstellationCanvas() {
    const c = dom.constellationCanvas;
    const stage = dom.constellationStage;
    if (!c || !stage) return;
    const rect = stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(280, Math.floor(rect.width));
    const h = Math.max(280, Math.floor(rect.height));
    constellationAnim.dpr = dpr;
    constellationAnim.width = w;
    constellationAnim.height = h;
    c.width = Math.floor(w * dpr);
    c.height = Math.floor(h * dpr);
    c.style.width = w + 'px';
    c.style.height = h + 'px';

    // Recompute targets and keep current positions sensible
    buildConstellationTargets();
    if (constellationAnim.formed) {
      // Snap to formed state
      constellationAnim.points.forEach((p, i) => {
        const t = constellationAnim.targetPoints[i];
        if (!t) return;
        p.x = t.x;
        p.y = t.y;
        p.tx = t.x;
        p.ty = t.y;
        p.alpha = 1;
        p.size = t.size;
      });
      constellationAnim.linesProgress = 1;
      drawConstellation();
    } else if (!constellationAnim.active) {
      // Reset positions
      resetConstellationPoints();
      drawConstellation();
    }
  }

  function heartPoint(t, scale, cx, cy) {
    // Classic parametric heart curve
    // x = 16 sin^3(t)
    // y = 13 cos(t) - 5 cos(2t) - 2 cos(3t) - cos(4t)
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    return {
      x: cx + x * scale,
      y: cy - y * scale // invert y for canvas
    };
  }

  function buildConstellationTargets() {
    const w = constellationAnim.width;
    const h = constellationAnim.height;
    if (!w || !h) return;

    const cx = w * 0.5;
    const cy = h * 0.52;
    // Scale heart to fit stage nicely
    const scale = Math.min(w, h) * 0.0285;

    // Choose 16 points around the heart for a clean shape
    const count = 16;
    const targets = [];
    for (let i = 0; i < count; i++) {
      // Distribute around the heart; offset so the bottom tip and top dip are included nicely
      const t = (Math.PI * 2) * (i / count) - Math.PI / 2;
      const p = heartPoint(t, scale, cx, cy);
      // Vary star sizes slightly for natural feel
      const size = 1.6 + (i % 3) * 0.45 + (i === 0 || i === 8 ? 0.6 : 0);
      targets.push({ x: p.x, y: p.y, size, index: i });
    }

    // Add a couple of inner accent stars for richness (optional small ones)
    // Keep them subtle and inside the heart
    const accents = [
      { t: -Math.PI / 2, r: 0.45, size: 1.2 },
      { t: Math.PI * 0.15, r: 0.35, size: 1.0 },
      { t: Math.PI * 0.85, r: 0.35, size: 1.0 },
      { t: Math.PI * 0.5, r: 0.18, size: 1.1 }
    ];
    accents.forEach((a, k) => {
      // place accent by interpolating from center toward heart boundary
      const boundary = heartPoint(a.t, scale, cx, cy);
      targets.push({
        x: cx + (boundary.x - cx) * a.r,
        y: cy + (boundary.y - cy) * a.r,
        size: a.size,
        index: count + k,
        accent: true
      });
    });

    constellationAnim.targetPoints = targets;
  }

  function resetConstellationPoints() {
    const w = constellationAnim.width;
    const h = constellationAnim.height;
    const targets = constellationAnim.targetPoints;
    if (!targets.length) return;

    // Start positions: scattered around the stage
    constellationAnim.points = targets.map((t, i) => {
      const angle = (i / targets.length) * Math.PI * 2;
      const radius = Math.max(w, h) * (0.35 + (i % 5) * 0.06);
      const sx = w * 0.5 + Math.cos(angle) * radius * rand(0.7, 1.1);
      const sy = h * 0.5 + Math.sin(angle) * radius * rand(0.6, 1.0);
      return {
        x: clamp(sx, -40, w + 40),
        y: clamp(sy, -40, h + 40),
        sx: clamp(sx, -40, w + 40),
        sy: clamp(sy, -40, h + 40),
        tx: t.x,
        ty: t.y,
        size: t.size,
        alpha: 0.35 + Math.random() * 0.35,
        twinkle: Math.random() * Math.PI * 2,
        accent: !!t.accent
      };
    });
    constellationAnim.linesProgress = 0;
    constellationAnim.formed = false;
    constellationAnim.sparklesSpawned = false;
  }

  function startConstellationSequence() {
    if (state.constellationPlayed) return;
    state.constellationPlayed = true;

    // Reset visuals
    dom.constellationLines.forEach((l) => l.classList.remove('is-visible'));
    dom.constellationCta.classList.remove('is-visible');
    dom.constellationSparkles.innerHTML = '';

    // Make sure sizes are correct
    resizeConstellationCanvas();
    resetConstellationPoints();
    drawConstellation();

    // Start animation
    constellationAnim.active = true;
    constellationAnim.started = true;
    constellationAnim.startTime = performance.now();
    constellationAnim.pulseStart = 0;
    constellationAnim.formed = false;
    constellationAnim.linesProgress = 0;
    constellationAnim.sparklesSpawned = false;

    if (state.reducedMotion) {
      // Skip animation: snap to final
      snapConstellationToFinal();
      revealConstellationMessages();
    }
  }

  function snapConstellationToFinal() {
    constellationAnim.points.forEach((p) => {
      p.x = p.tx;
      p.y = p.ty;
      p.alpha = 1;
    });
    constellationAnim.linesProgress = 1;
    constellationAnim.formed = true;
    constellationAnim.active = false;
    state.constellationFormed = true;
    drawConstellation();
    spawnConstellationSparkles();
  }

  function updateConstellationAnimation(timestamp) {
    if (!constellationAnim.active) return;
    const elapsed = timestamp - constellationAnim.startTime;
    const moveDuration = constellationAnim.duration;
    const moveT = clamp(elapsed / moveDuration, 0, 1);
    const eased = easeInOutCubic(moveT);

    // Move stars toward targets
    constellationAnim.points.forEach((p, i) => {
      // Stagger slightly by index for organic feel
      const stagger = (i % 7) * 0.03;
      const localT = clamp((moveT - stagger) / (1 - stagger), 0, 1);
      const e = easeInOutCubic(localT);
      p.x = lerp(p.sx, p.tx, e);
      p.y = lerp(p.sy, p.ty, e);
      p.alpha = lerp(0.45, 1, e);
    });

    // After movement mostly done, grow lines
    const lineStart = moveDuration * 0.55;
    const lineElapsed = elapsed - lineStart;
    const lineT = clamp(lineElapsed / constellationAnim.lineDuration, 0, 1);
    constellationAnim.linesProgress = easeOutCubic(lineT);

    // Formed?
    if (moveT >= 1 && lineT >= 1 && !constellationAnim.formed) {
      constellationAnim.formed = true;
      state.constellationFormed = true;
      constellationAnim.pulseStart = timestamp;
      spawnConstellationSparkles();
      // Start revealing messages
      revealConstellationMessages();
    }

    // Keep running for pulse after formed (we still want to draw)
    // but we can mark active false once formed if we rely on main loop pulse separately.
    // We'll keep active true so the main loop continues to call draw for pulse.
  }

  function drawConstellation() {
    const c = dom.constellationCanvas;
    if (!c) return;
    const ctx = c.getContext('2d');
    const { width: w, height: h, dpr } = constellationAnim;
    if (!w || !h) return;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const points = constellationAnim.points;
    if (!points.length) { ctx.restore(); return; }

    // Determine which points form the main heart outline (first 16)
    const outlineCount = Math.min(16, points.length);
    const outline = points.slice(0, outlineCount);

    // Soft ambient glow behind heart when forming
    if (constellationAnim.linesProgress > 0.05) {
      const cx = w * 0.5;
      const cy = h * 0.52;
      const glowR = Math.min(w, h) * 0.32;
      const g = ctx.createRadialGradient(cx, cy, glowR * 0.1, cx, cy, glowR);
      const a = 0.10 * constellationAnim.linesProgress;
      g.addColorStop(0, `rgba(242, 185, 212, ${a})`);
      g.addColorStop(0.5, `rgba(169, 155, 255, ${a * 0.5})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    // Draw connecting lines progressively
    if (constellationAnim.linesProgress > 0) {
      const totalSegments = outlineCount; // close the loop
      const progress = constellationAnim.linesProgress * totalSegments;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let i = 0; i < totalSegments; i++) {
        const segProgress = clamp(progress - i, 0, 1);
        if (segProgress <= 0) continue;
        const a = outline[i];
        const b = outline[(i + 1) % outlineCount];

        const x2 = lerp(a.x, b.x, segProgress);
        const y2 = lerp(a.y, b.y, segProgress);

        // Glow line
        ctx.strokeStyle = `rgba(242, 185, 212, ${0.25 * segProgress})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Core line
        ctx.strokeStyle = `rgba(255, 235, 245, ${0.85 * segProgress})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }

    // Draw stars
    const time = performance.now() * 0.001;
    const pulse = constellationAnim.formed ? (1 + Math.sin(time * 1.6) * 0.06) : 1;
    const pulseGlow = constellationAnim.formed ? (0.75 + Math.sin(time * 1.6) * 0.25) : 0.6;

    points.forEach((p, i) => {
      const tw = 0.85 + Math.sin(time * 1.8 + p.twinkle) * 0.15;
      const r = p.size * pulse * tw;
      const alpha = clamp(p.alpha * tw, 0.2, 1);

      // Outer glow
      const glowR = r * (p.accent ? 7 : 9);
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowR);
      const pink = p.accent ? '185, 216, 255' : '242, 185, 212';
      glow.addColorStop(0, `rgba(255, 250, 245, ${0.55 * alpha * pulseGlow})`);
      glow.addColorStop(0.25, `rgba(${pink}, ${0.25 * alpha * pulseGlow})`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Core
      ctx.fillStyle = `rgba(255, 252, 248, ${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();

      // Tiny cross sparkle on larger points
      if (!p.accent && r > 1.6) {
        ctx.strokeStyle = `rgba(255,255,255,${0.55 * alpha})`;
        ctx.lineWidth = 0.6;
        const s = r * 3.2;
        ctx.beginPath();
        ctx.moveTo(p.x - s, p.y);
        ctx.lineTo(p.x + s, p.y);
        ctx.moveTo(p.x, p.y - s);
        ctx.lineTo(p.x, p.y + s);
        ctx.stroke();
      }
    });

    ctx.restore();
  }

  function spawnConstellationSparkles() {
    if (constellationAnim.sparklesSpawned) return;
    constellationAnim.sparklesSpawned = true;
    const container = dom.constellationSparkles;
    container.innerHTML = '';

    const count = window.innerWidth < 600 ? 8 : 14;
    for (let i = 0; i < count; i++) {
      const sp = document.createElement('span');
      sp.className = 'sparkle';
      // Position around the heart area
      const angle = (i / count) * Math.PI * 2;
      const radius = 28 + (i % 3) * 8; // percent
      const left = 50 + Math.cos(angle) * radius * 0.55;
      const top = 48 + Math.sin(angle) * radius * 0.45;
      sp.style.left = clamp(left, 8, 92) + '%';
      sp.style.top = clamp(top, 10, 88) + '%';
      sp.style.animationDelay = (i * 0.25).toFixed(2) + 's';
      sp.style.animationDuration = (2.8 + (i % 4) * 0.5).toFixed(2) + 's';
      container.appendChild(sp);
      // trigger animation
      requestAnimationFrame(() => sp.classList.add('is-animating'));
    }
  }

  async function revealConstellationMessages() {
    const lines = dom.constellationLines;
    // Set text from config (in case customized)
    if (lines[0]) lines[0].textContent = CONFIG.constellationLines.line1;
    if (lines[1]) lines[1].textContent = CONFIG.constellationLines.line2;
    if (lines[2]) lines[2].textContent = CONFIG.constellationLines.line3;

    const gap = state.reducedMotion ? 50 : CONFIG.timing.constellationLineGap;

    await wait(state.reducedMotion ? 50 : 900);
    if (lines[0]) lines[0].classList.add('is-visible');

    await wait(gap + 600);
    if (lines[1]) lines[1].classList.add('is-visible');

    await wait(gap + 500);
    if (lines[2]) lines[2].classList.add('is-visible');

    await wait(state.reducedMotion ? 50 : CONFIG.timing.constellationCtaDelay + 600);
    dom.constellationCta.classList.add('is-visible');
  }

  function resetConstellation() {
    state.constellationPlayed = false;
    state.constellationFormed = false;
    constellationAnim.active = false;
    constellationAnim.started = false;
    constellationAnim.formed = false;
    constellationAnim.linesProgress = 0;
    constellationAnim.sparklesSpawned = false;
    dom.constellationLines.forEach((l) => l.classList.remove('is-visible'));
    dom.constellationCta.classList.remove('is-visible');
    dom.constellationSparkles.innerHTML = '';
    resizeConstellationCanvas();
    resetConstellationPoints();
    drawConstellation();
  }

  /* ============================================
     FINAL SCENE HEART (drawn on main canvas when appropriate)
     ============================================ */
  function drawFinalHeartOverlay(ctx, w, h, time) {
    // Only draw when constellation has been formed and we're on scene 5 or 6
    if (!state.constellationFormed) return;
    if (state.currentScene !== 6) return;

    const cx = w * 0.5;
    const cy = h * 0.42;
    const scale = Math.min(w, h) * 0.022;
    const pulse = 1 + Math.sin(time * 0.0014) * 0.03;
    const alpha = 0.35;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);
    ctx.translate(-cx, -cy);

    // Glow
    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.min(w, h) * 0.28);
    glow.addColorStop(0, `rgba(242, 185, 212, ${0.10 * alpha * 2.5})`);
    glow.addColorStop(0.5, `rgba(169, 155, 255, ${0.05 * alpha * 2.5})`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Heart line
    const points = [];
    const count = 120;
    for (let i = 0; i <= count; i++) {
      const t = (Math.PI * 2) * (i / count) - Math.PI / 2;
      points.push(heartPoint(t, scale, cx, cy));
    }

    // outer glow stroke
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.closePath();
    ctx.strokeStyle = `rgba(242, 185, 212, ${0.18})`;
    ctx.lineWidth = 4;
    ctx.stroke();

    // main stroke
    ctx.strokeStyle = `rgba(255, 232, 242, ${0.55})`;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // small stars along the heart
    for (let i = 0; i < 16; i++) {
      const t = (Math.PI * 2) * (i / 16) - Math.PI / 2;
      const p = heartPoint(t, scale, cx, cy);
      const tw = 0.7 + Math.sin(time * 0.002 + i) * 0.3;
      ctx.fillStyle = `rgba(255, 250, 245, ${0.75 * tw})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
      ctx.fill();

      const sg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 10);
      sg.addColorStop(0, `rgba(242, 185, 212, ${0.25 * tw})`);
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // drawFinalHeartOverlay is called from drawCanvas() directly.

  /* ============================================
     RESET / REPLAY
     ============================================ */
  function resetExperience() {
    // Reset state
    state.unlocked = false;
    state.discoveredStars.clear();
    state.isTransitioning = false;
    state.messageOpen = false;
    state.activeStarId = null;
    state.hasEntered = false;
    state.revealPlayed = false;
    state.shootingPlayed = false;
    state.constellationPlayed = false;
    state.constellationFormed = false;

    // Reset entrance
    dom.entranceForm.reset();
    dom.passwordInput.disabled = false;
    dom.passwordInput.type = 'password';
    dom.enterBtn.disabled = false;
    dom.enterBtn.querySelector('.btn-primary__text').textContent = 'Enter our universe';
    dom.togglePassword.disabled = false;
    dom.togglePassword.classList.remove('is-visible');
    dom.togglePassword.setAttribute('aria-label', 'Show password');
    clearPasswordError();

    // Reset reveal
    dom.revealLines.forEach((l) => l.classList.remove('is-visible', 'is-past'));
    dom.universeCta.classList.remove('is-visible');
    const revealEyebrow = document.querySelector('.universe-reveal__eyebrow');
    if (revealEyebrow) revealEyebrow.classList.remove('is-visible');
    dom.moon.classList.remove('is-visible');

    // Reset moments
    resetMoments();

    // Reset shooting
    resetShooting();

    // Reset constellation
    resetConstellation();

    // Reset canvas mood
    canvasState.twinkleBoost = 1;
    canvasState.shooterChance = 0.0022;
    canvasState.shooters = [];

    // Hide indicator
    showIndicator(false);

    // Go back to scene 1 cleanly
    dom.scenes.forEach((s) => {
      s.classList.remove('is-active', 'is-leaving');
      s.setAttribute('aria-hidden', 'true');
    });
    const scene1 = $('scene-entrance');
    scene1.classList.add('is-active');
    scene1.setAttribute('aria-hidden', 'false');
    state.currentScene = 1;
    setBodySceneClass(1);
    updateSceneIndicator(1);

    // Scroll top
    window.scrollTo({ top: 0, behavior: 'auto' });

    // Focus password for convenience
    window.setTimeout(() => {
      dom.passwordInput.focus({ preventScroll: true });
    }, 300);
  }

  /* ============================================
     EVENT WIRING
     ============================================ */
  function bindEvents() {
    // Entrance
    initEntrance();

    // Scene 2 -> 3
    dom.toMomentsBtn.addEventListener('click', () => {
      goToScene(3);
    });

    // Scene 3 -> 4
    dom.toShootingBtn.addEventListener('click', () => {
      if (state.discoveredStars.size < CONFIG.starMessages.length) return;
      closeStarMessage();
      goToScene(4);
    });

    // Scene 4 -> 5
    dom.toConstellationBtn.addEventListener('click', () => {
      goToScene(5);
    });

    // Scene 5 -> 6
    dom.toFinalBtn.addEventListener('click', () => {
      goToScene(6);
    });

    // Restart
    dom.restartBtn.addEventListener('click', () => {
      // A gentle fade out effect
      const active = dom.scenes.find((s) => s.classList.contains('is-active'));
      if (active) active.style.opacity = '0';
      window.setTimeout(() => {
        if (active) active.style.opacity = '';
        resetExperience();
      }, state.reducedMotion ? 50 : 500);
    });

    // Audio toggle
    dom.audioToggle.addEventListener('click', toggleAudio);

    // Parallax (subtle pointer move)
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    // Resize
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(handleResize, 120);
    });

    // Visibility (pause when hidden)
    document.addEventListener('visibilitychange', () => {
      state.visibilityPaused = document.hidden;
      if (document.hidden) {
        // pause canvas loop ticking effect by skipping updates; loop keeps running but cheap
        canvasState.lastTime = 0;
      } else {
        canvasState.lastTime = 0;
      }
    });

    // Prevent form-less Enter on buttons causing oddities (not needed but safe)

    // Keyboard support for stars is native (buttons). 
    // Also allow Space/Enter on sky background? No.
  }

  function onPointerMove(e) {
    if (state.reducedMotion) return;
    // Only apply a very subtle parallax
    const x = (e.clientX / window.innerWidth - 0.5) * 2;
    const y = (e.clientY / window.innerHeight - 0.5) * 2;
    canvasState.targetParallaxX = x * 0.6;
    canvasState.targetParallaxY = y * 0.6;
  }

  function handleResize() {
    resizeCanvas();
    // Rebuild stars positions? They are percentage-based so no.
    // But we should redraw connections if a message is open
    if (state.messageOpen && state.activeStarId !== null) {
      drawConnectionToCenter(state.activeStarId);
    }
    // Constellation canvas
    resizeConstellationCanvas();
  }

  /* ============================================
     APPLY CONFIG TO DOM
     ============================================ */
  function applyConfig() {
    // Title
    document.title = CONFIG.title;

    // Finale content
    if (dom.finaleEyebrow) dom.finaleEyebrow.textContent = CONFIG.finale.eyebrow;
    if (dom.finaleLead) dom.finaleLead.textContent = CONFIG.finale.lead;
    if (dom.finaleMessage) dom.finaleMessage.textContent = CONFIG.finale.message;
    if (dom.finaleYear) dom.finaleYear.textContent = CONFIG.year;

    // Year in finale label (keep structure)
    const yearLabel = document.querySelector('.finale__year-label');
    if (yearLabel) yearLabel.textContent = CONFIG.finale.yearLabel;
    const signature = document.querySelector('.finale__signature');
    if (signature) signature.textContent = CONFIG.finale.signature;

    // Audio source
    if (dom.audioSource && CONFIG.musicPath) {
      dom.audioSource.src = CONFIG.musicPath;
    }

    // Update reveal lines text from config
    const revealTextEls = $$('.reveal-line__text');
    CONFIG.revealLines.forEach((text, i) => {
      if (revealTextEls[i]) revealTextEls[i].textContent = text;
    });

    // Update shooting lines text from config
    const shootingTextEls = $$('.shooting-line__text');
    CONFIG.shootingLines.forEach((text, i) => {
      if (shootingTextEls[i]) shootingTextEls[i].textContent = text;
    });

    // Constellation lines initial text
    const cLines = dom.constellationLines;
    if (cLines[0]) cLines[0].textContent = CONFIG.constellationLines.line1;
    if (cLines[1]) cLines[1].textContent = CONFIG.constellationLines.line2;
    if (cLines[2]) cLines[2].textContent = CONFIG.constellationLines.line3;
  }

  /* ============================================
     INIT
     ============================================ */
  function init() {
    applyConfig();
    initCanvas();
    initAudio();
    initMoments();
    initConstellationCanvas();
    bindEvents();

    // Initial scene state
    setBodySceneClass(1);
    updateSceneIndicator(1);
    showIndicator(false);

    // Make sure only scene 1 is active
    dom.scenes.forEach((s) => {
      const n = Number(s.dataset.scene);
      const isFirst = n === 1;
      s.classList.toggle('is-active', isFirst);
      s.setAttribute('aria-hidden', isFirst ? 'false' : 'true');
    });

    // Prefers-reduced-motion listener
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionChange = (e) => { state.reducedMotion = e.matches; };
    if (mq.addEventListener) mq.addEventListener('change', onMotionChange);
    else if (mq.addListener) mq.addListener(onMotionChange);

    // Initial draw for constellation (hidden but ready)
    resizeConstellationCanvas();
    resetConstellationPoints();
    drawConstellation();

    // A little entrance ambient shooting star after a moment
    window.setTimeout(() => {
      if (state.currentScene === 1 && !state.reducedMotion) {
        spawnShootingStar({ startX: canvasState.w * 0.7, startY: canvasState.h * 0.2, speed: 500, life: 1.8, length: 160 });
      }
    }, 3500);

    console.log('%cOur Little Universe ✦', 'color:#A99BFF; font-size:14px; font-weight:bold;', 'Ready.');
  }

  // Run when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
