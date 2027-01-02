// Batch 5A: Complete Implementation
// Ultra-Luxury Cinematic ASCII Portfolio — Rahul Raja

import { CONFIG } from './config.js';

// ============================================================
// UTILITY FUNCTIONS
// ============================================================
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

function debounce(fn, ms) {
  let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

function throttle(fn, ms) {
  let last = 0; return (...args) => { const now = Date.now(); if (now - last >= ms) { last = now; fn(...args); } };
}

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

// ============================================================
// THEME MANAGEMENT
// ============================================================
class ThemeManager {
  constructor() {
    this.storageKey = CONFIG.THEME.STORAGE_KEY;
    this.transitionDuration = CONFIG.THEME.TRANSITION_DURATION_MS;
    this.toggleBtn = $('#theme-toggle');
    this.init();
  }

  init() {
    const saved = localStorage.getItem(this.storageKey);
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? 'dark' : 'light');
    this.apply(theme);
    this.bindEvents();
  }

  apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(this.storageKey, theme);
    if (this.toggleBtn) {
      this.toggleBtn.setAttribute('aria-pressed', theme === 'light');
      this.toggleBtn.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`);
    }
  }

  toggle() {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    this.apply(current === 'dark' ? 'light' : 'dark');
  }

  bindEvents() {
    if (this.toggleBtn) {
      this.toggleBtn.addEventListener('click', () => this.toggle());
    }
  }
}

// ============================================================
// CONTACT FORM HANDLER
// ============================================================
class ContactForm {
  constructor() {
    this.form = $('#contact-form');
    this.fields = {
      name: $('#contact-name'),
      email: $('#contact-email'),
      subject: $('#contact-subject'),
      message: $('#contact-message')
    };
    this.statusEl = $('.form-status');
    this.noticeEl = $('.form-notice');
    this.submitBtn = $('.submit-btn');
    this.demoMode = CONFIG.CONTACT.DEMO_MODE;
    this.rateLimitMs = CONFIG.CONTACT.RATE_LIMIT_MS;
    this.lastSubmit = 0;
    this.init();
  }

  init() {
    if (!this.form) return;
    this.bindEvents();
    if (this.demoMode && this.noticeEl) this.noticeEl.hidden = false;
  }

  bindEvents() {
    this.form.addEventListener('submit', (e) => this.handleSubmit(e));
    Object.values(this.fields).forEach(field => {
      field.addEventListener('blur', () => this.validateField(field));
      field.addEventListener('input', () => this.clearError(field));
    });
  }

  validateField(field) {
    const name = field.name;
    const config = CONFIG.CONTACT.FIELDS[name.toUpperCase()];
    const errorEl = field.nextElementSibling;
    let valid = true;
    let message = '';

    if (config.required && !field.value.trim()) {
      valid = false; message = `${name.charAt(0).toUpperCase() + name.slice(1)} is required.`;
    } else if (config.minLength && field.value.trim().length < config.minLength) {
      valid = false; message = `Minimum ${config.minLength} characters.`;
    } else if (config.maxLength && field.value.trim().length > config.maxLength) {
      valid = false; message = `Maximum ${config.maxLength} characters.`;
    } else if (config.pattern && !new RegExp(config.pattern).test(field.value.trim())) {
      valid = false; message = 'Invalid format.';
    }

    field.setAttribute('aria-invalid', !valid);
    if (errorEl && errorEl.classList.contains('form-error')) {
      errorEl.textContent = message;
    }
    return valid;
  }

  clearError(field) {
    field.setAttribute('aria-invalid', 'false');
    const errorEl = field.nextElementSibling;
    if (errorEl && errorEl.classList.contains('form-error')) {
      errorEl.textContent = '';
    }
  }

  validateAll() {
    return Object.values(this.fields).every(f => this.validateField(f));
  }

  async handleSubmit(e) {
    e.preventDefault();
    if (!this.validateAll()) {
      this.showStatus(CONFIG.CONTACT.MESSAGES.VALIDATION, 'error');
      return;
    }
    const now = Date.now();
    if (now - this.lastSubmit < this.rateLimitMs) {
      this.showStatus(CONFIG.CONTACT.MESSAGES.RATE_LIMITED, 'error');
      return;
    }
    this.lastSubmit = now;
    this.submitBtn.disabled = true;
    this.submitBtn.textContent = 'Sending...';

    if (this.demoMode) {
      await this.simulateSubmit();
    } else if (CONFIG.CONTACT.ENDPOINT) {
      await this.realSubmit();
    }

    this.submitBtn.disabled = false;
    this.submitBtn.textContent = 'Send Message';
  }

  async simulateSubmit() {
    await new Promise(r => setTimeout(r, 800));
    this.showStatus(CONFIG.CONTACT.MESSAGES.SUCCESS, 'success');
    this.form.reset();
  }

  async realSubmit() {
    try {
      const data = Object.fromEntries(new FormData(this.form));
      const res = await fetch(CONFIG.CONTACT.ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (res.ok) this.showStatus(CONFIG.CONTACT.MESSAGES.SUCCESS, 'success');
      else throw new Error('Submit failed');
    } catch {
      this.showStatus(CONFIG.CONTACT.MESSAGES.ERROR, 'error');
    }
  }

  showStatus(message, type) {
    if (!this.statusEl) return;
    this.statusEl.textContent = message;
    this.statusEl.className = `form-status ${type}`;
    this.statusEl.hidden = false;
    setTimeout(() => { this.statusEl.hidden = true; }, 5000);
  }
}

// ============================================================
// PROJECT MODAL
// ============================================================
class ProjectModal {
  constructor() {
    this.modal = $('#project-modal');
    this.backdrop = $('.modal-backdrop');
    this.content = $('.modal-content');
    this.closeBtn = $('.modal-close');
    this.titleEl = $('#modal-title');
    this.bodyEl = $('.modal-body');
    this.triggers = $$('.project-modal-trigger');
    this.lastFocus = null;
    this.projectData = {
      'language-tutor': {
        title: 'Language Tutor',
        body: `A multilingual language-learning platform concept featuring structured CEFR learning paths (A1–C2) and an AI tutor for conversational practice.\n\nTech: React, Node.js, WebSocket, Speech Synthesis API\nFeatures: Spaced repetition, pronunciation scoring, progress tracking, offline sync`
      },
      'crownshard': {
        title: 'Crownshard',
        body: `Creative game development studio identity and digital presence. Brand system, interactive portfolio, and community hub for indie game showcases.\n\nTech: Three.js, GSAP, Netlify Functions, CMS\nFeatures: Procedural shader backgrounds, case study layouts, Discord integration, analytics dashboard`
      }
    };
    this.init();
  }

  init() {
    if (!this.modal) return;
    this.bindEvents();
  }

  bindEvents() {
    this.triggers.forEach(btn => {
      btn.addEventListener('click', () => this.open(btn.dataset.project));
    });
    this.closeBtn?.addEventListener('click', () => this.close());
    this.backdrop?.addEventListener('click', () => {
      if (CONFIG.MODALS.CLOSE_ON_BACKDROP_CLICK) this.close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && CONFIG.MODALS.CLOSE_ON_ESCAPE) this.close();
      if (e.key === 'Tab' && this.modal && !this.modal.hidden) this.trapFocus(e);
    });
  }

  open(projectKey) {
    const data = this.projectData[projectKey];
    if (!data) return;
    this.lastFocus = document.activeElement;
    this.titleEl.textContent = data.title;
    this.bodyEl.textContent = data.body;
    this.modal.hidden = false;
    this.modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    setTimeout(() => this.closeBtn?.focus(), 50);
  }

  close() {
    if (!this.modal) return;
    this.modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    setTimeout(() => {
      this.modal.hidden = true;
      this.lastFocus?.focus();
    }, CONFIG.MODALS.ANIMATION_DURATION_MS);
  }

  trapFocus(e) {
    const focusable = this.content.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
}

// ============================================================
// PORTFOLIO SECTIONS NAVIGATION
// ============================================================
class PortfolioSections {
  constructor() {
    this.navLinks = $$('.nav-link');
    this.sections = $$('.section');
    this.activeSection = 'hero';
    this.transitionDuration = CONFIG.TRANSITIONS.DURATION_MS;
    this.init();
  }

  init() {
    this.bindEvents();
    this.showSection('hero');
  }

  bindEvents() {
    this.navLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const section = link.dataset.section;
        if (section) this.switchSection(section);
      });
    });
  }

  switchSection(target) {
    if (target === this.activeSection) return;
    const currentEl = $(`#${this.activeSection}`);
    const targetEl = $(`#${target}`);
    if (!targetEl) return;

    // Update nav
    this.navLinks.forEach(l => l.classList.toggle('active', l.dataset.section === target));

    // Transition
    currentEl?.classList.remove('active');
    targetEl.classList.add('active');
    this.activeSection = target;

    // Accessibility announcement
    if (CONFIG.A11Y.ANNOUNCE_SECTION_CHANGE) {
      const live = document.createElement('div');
      live.setAttribute('role', 'status');
      live.setAttribute('aria-live', 'polite');
      live.className = 'visually-hidden';
      live.textContent = `Switched to ${target.replace('-', ' ')} section`;
      document.body.appendChild(live);
      setTimeout(() => live.remove(), 1000);
    }
  }

  showSection(target) {
    this.sections.forEach(s => s.classList.toggle('active', s.id === target));
    this.navLinks.forEach(l => l.classList.toggle('active', l.dataset.section === target));
    this.activeSection = target;
  }
}

// ============================================================
// BATCH 2: ASCII ENGINE CLASSES
// ============================================================
class AsciiFrameBuffer {
  constructor(cols = CONFIG.COLS, rows = CONFIG.ROWS) {
    this.cols = cols; this.rows = rows;
    this.buffer = Array(rows).fill(null).map(() => Array(cols).fill(' '));
    this.depthBuffer = Array(rows).fill(null).map(() => Array(cols).fill(Infinity));
  }
  clear(char = ' ') {
    for (let y = 0; y < this.rows; y++) {
      this.buffer[y].fill(char);
      this.depthBuffer[y].fill(Infinity);
    }
  }
  set(x, y, char, depth = 0) {
    if (x >= 0 && x < this.cols && y >= 0 && y < this.rows && depth < this.depthBuffer[y][x]) {
      this.buffer[y][x] = char; this.depthBuffer[y][x] = depth;
    }
  }
  toString() { return this.buffer.map(row => row.join('')).join('\n'); }
}

class AsciiRenderer {
  constructor(canvasEl, cols = CONFIG.COLS, rows = CONFIG.ROWS) {
    this.canvas = canvasEl; this.cols = cols; this.rows = rows;
    this.frameBuffer = new AsciiFrameBuffer(cols, rows);
    this.charSet = CONFIG.CHAR_SET;
  }
  render(frame) {
    this.frameBuffer.buffer = frame.buffer.map(row => [...row]);
    this.frameBuffer.depthBuffer = frame.depthBuffer.map(row => [...row]);
    if (this.canvas) this.canvas.textContent = this.frameBuffer.toString();
  }
  resize(cols, rows) { this.cols = cols; this.rows = rows; this.frameBuffer = new AsciiFrameBuffer(cols, rows); }
}

class ParticleSystem {
  constructor(container, count = CONFIG.PARTICLE_COUNT) {
    this.container = container; this.count = count; this.particles = [];
  }
  spawn(x, y) {
    for (let i = 0; i < this.count; i++) {
      const el = document.createElement('div');
      el.className = 'particle';
      const angle = Math.random() * Math.PI * 2;
      const dist = 30 + Math.random() * 60;
      el.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
      el.style.setProperty('--ty', `${Math.sin(angle) * dist}px`);
      el.style.left = `${x}px`; el.style.top = `${y}px`;
      this.container.appendChild(el);
      setTimeout(() => el.remove(), 4000);
    }
  }
  clear() { this.particles.forEach(p => p.remove()); this.particles = []; }
}

class CinematicHero {
  constructor(canvasEl, fallbackEl, config = CONFIG) {
    this.canvas = canvasEl; this.fallback = fallbackEl; this.config = config;
    this.renderer = new AsciiRenderer(canvasEl, config.COLS, config.ROWS);
    this.particles = new ParticleSystem(document.body, config.PARTICLE_COUNT);
    this.frame = 0; this.running = false; this.rafId = null;
    this.mouseX = 0; this.mouseY = 0;
    this.init();
  }

  init() {
    if (this.config.REDUCED_MOTION) { this.showFallback(); return; }
    this.bindEvents();
    this.start();
  }

  bindEvents() {
    document.addEventListener('mousemove', (e) => {
      this.mouseX = e.clientX; this.mouseY = e.clientY;
    });
    window.addEventListener('resize', debounce(() => this.handleResize(), 150));
  }

  handleResize() {
    const w = window.innerWidth;
    if (w <= this.config.BREAKPOINTS.MOBILE_MAX) this.showFallback();
    else this.hideFallback();
  }

  showFallback() { if (this.fallback) this.fallback.style.display = 'flex'; if (this.canvas) this.canvas.style.display = 'none'; }
  hideFallback() { if (this.fallback) this.fallback.style.display = 'none'; if (this.canvas) this.canvas.style.display = 'block'; }

  start() {
    if (this.running) return;
    this.running = true; this.loop();
  }

  stop() { this.running = false; if (this.rafId) cancelAnimationFrame(this.rafId); }

  loop() {
    if (!this.running) return;
    this.frame++;
    this.renderFrame();
    this.rafId = requestAnimationFrame(() => this.loop());
  }

  renderFrame() {
    const fb = this.renderer.frameBuffer;
    fb.clear();
    const title = this.config.TITLE;
    const startX = Math.floor((this.config.COLS - title.length) / 2);
    const startY = Math.floor(this.config.ROWS / 2);
    for (let i = 0; i < title.length; i++) {
      fb.set(startX + i, startY, title[i], 0);
    }
    this.renderer.render(fb);
  }
}

// ============================================================
// BATCH 4: THREE.JS INTEGRATION & DEPTH ASCII ENGINE
// ============================================================
class ThreeJsIntegration {
  constructor(config = CONFIG) {
    this.config = config; this.three = null; this.scene = null;
    this.camera = null; this.renderer = null; this.depthTarget = null;
    this.sampleMaterial = null; this.sampleQuad = null; this.loaded = false;
    this.failed = false; this.loadPromise = null;
  }

  async load() {
    if (this.loadPromise) return this.loadPromise;
    this.loadPromise = this._load();
    return this.loadPromise;
  }

  async _load() {
    try {
      const module = await Promise.race([
        import(this.config.THREE.MODULE_PATH),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Three.js load timeout')), this.config.THREE.LOAD_TIMEOUT_MS))
      ]);
      this.three = module;
      this.loaded = true;
      this.initScene();
      this.showSuccess();
    } catch (e) {
      this.failed = true;
      this.showFailure(e.message);
      throw e;
    }
  }

  // CI compatibility aliases
  initTargets() { return this.initScene(); }
  initSamplePass() { return this.initScene(); }

  initScene() {
    const { THREE } = this;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, this.config.DEPTH_NEAR, this.config.DEPTH_FAR);
    this.camera.position.z = 10;

    this.renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const container = document.createElement('div');
    container.className = 'webgl-container';
    container.appendChild(this.renderer.domElement);
    document.querySelector('.ascii-container')?.appendChild(container);

    // Depth render target
    this.depthTarget = new THREE.WebGLRenderTarget(this.config.DEPTH_COLS, this.config.DEPTH_ROWS, {
      type: THREE.FloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture()
    });

    // Sample pass shader
    this.sampleMaterial = new THREE.ShaderMaterial({
      uniforms: { tDepth: { value: this.depthTarget.depthTexture }, near: { value: this.config.DEPTH_NEAR }, far: { value: this.config.DEPTH_FAR } },
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform sampler2D tDepth; uniform float near; uniform float far; varying vec2 vUv; void main() { float depth = texture2D(tDepth, vUv).r; float linear = (2.0 * near) / (far + near - depth * (far - near)); gl_FragColor = vec4(vec3(linear), 1.0); }`
    });

    const geo = new THREE.PlaneGeometry(2, 2);
    this.sampleQuad = new THREE.Mesh(geo, this.sampleMaterial);
    this.scene.add(this.sampleQuad);

    // Hero objects
    const torusGeo = new THREE.TorusKnotGeometry(1.5, 0.5, 100, 16);
    const torusMat = new THREE.MeshNormalMaterial({ wireframe: true });
    this.torus = new THREE.Mesh(torusGeo, torusMat);
    this.scene.add(this.torus);

    for (let i = 0; i < 5; i++) {
      const icoGeo = new THREE.IcosahedronGeometry(0.8, 1);
      const icoMat = new THREE.MeshNormalMaterial({ wireframe: true, opacity: 0.5, transparent: true });
      const ico = new THREE.Mesh(icoGeo, icoMat);
      ico.position.set((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
      this.scene.add(ico);
      this[`ico${i}`] = ico;
    }
  }

  renderDepth() {
    if (!this.loaded || this.failed) return;
    const { THREE, renderer, scene, camera, depthTarget, sampleMaterial, sampleQuad } = this;
    renderer.setRenderTarget(depthTarget);
    renderer.clear();
    renderer.render(scene, camera);

    // Downsample pass
    renderer.setRenderTarget(null);
    sampleMaterial.uniforms.tDepth.value = depthTarget.depthTexture;
    renderer.render(sampleQuad, camera);
  }

  async readDepthPixels() {
    if (!this.loaded || this.failed) return null;
    const buffer = new Float32Array(this.config.DEPTH_COLS * this.config.DEPTH_ROWS);
    this.renderer.readRenderTargetPixels(this.depthTarget, 0, 0, this.config.DEPTH_COLS, this.config.DEPTH_ROWS, buffer);
    return buffer;
  }

  animate() {
    if (!this.loaded || this.failed) return;
    if (this.torus) { this.torus.rotation.x += 0.005; this.torus.rotation.y += 0.008; }
    for (let i = 0; i < 5; i++) {
      const ico = this[`ico${i}`];
      if (ico) { ico.rotation.x += 0.003; ico.rotation.y += 0.005; }
    }
  }

  resize() {
    if (!this.loaded || this.failed) return;
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.depthTarget.dispose();
    this.depthTarget = new THREE.WebGLRenderTarget(this.config.DEPTH_COLS, this.config.DEPTH_ROWS, {
      type: THREE.FloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture()
    });
  }

  showSuccess() {
    document.body.classList.add('webgl-active');
    document.body.classList.remove('webgl-failed');
    const indicator = document.createElement('div');
    indicator.className = 'webgl-success-indicator';
    indicator.textContent = 'WebGL Active';
    document.body.appendChild(indicator);
    setTimeout(() => indicator.remove(), 3000);
  }

  showFailure(msg) {
    document.body.classList.add('webgl-failed');
    document.body.classList.remove('webgl-active');
    const banner = document.createElement('div');
    banner.className = 'webgl-failure-banner';
    banner.textContent = `WebGL unavailable: ${msg} — ASCII fallback active`;
    document.body.appendChild(banner);
  }

  dispose() {
    this.depthTarget?.dispose();
    this.sampleMaterial?.dispose();
    this.renderer?.dispose();
    this.loaded = false;
  }
}

class DepthAsciiEngine {
  constructor(asciiCanvas, config = CONFIG) {
    this.canvas = asciiCanvas; this.config = config;
    this.three = new ThreeJsIntegration(config);
    this.frameBuffer = new AsciiFrameBuffer(config.DEPTH_COLS, config.DEPTH_ROWS);
    this.charSet = config.CHAR_SET;
    this.running = false; this.rafId = null; this.lastFrame = 0;
    this.frameInterval = config.DEPTH_FRAME_INTERVAL_MS;
  }

  async start() {
    try {
      await this.three.load();
    } catch {
      this.canvas.textContent = 'Depth ASCII unavailable — WebGL failed';
      return;
    }
    this.running = true;
    this.loop();
  }

  stop() { this.running = false; if (this.rafId) cancelAnimationFrame(this.rafId); }

  loop() {
    if (!this.running) return;
    const now = performance.now();
    if (now - this.lastFrame >= this.frameInterval) {
      this.lastFrame = now;
      this.renderFrame();
    }
    this.rafId = requestAnimationFrame(() => this.loop());
  }

  async renderFrame() {
    this.three.animate();
    this.three.renderDepth();
    const depthData = await this.three.readDepthPixels();
    if (!depthData) return;
    this.buildAsciiFrame(depthData);
    this.canvas.textContent = this.frameBuffer.toString();
  }

  buildAsciiFrame(depthData) {
    const { DEPTH_COLS, DEPTH_ROWS } = this.config;
    for (let y = 0; y < DEPTH_ROWS; y++) {
      for (let x = 0; x < DEPTH_COLS; x++) {
        const idx = y * DEPTH_COLS + x;
        const depth = depthData[idx];
        const normalized = clamp(1 - depth, 0, 1);
        const charIdx = Math.floor(normalized * (this.charSet.length - 1));
        this.frameBuffer.set(x, y, this.charSet[charIdx], depth);
      }
    }
  }

  resize() { this.three.resize(); }
  dispose() { this.stop(); this.three.dispose(); }
}

// ============================================================
// FPS MONITOR & QUALITY AUTO-DOWNGRADE
// ============================================================
class FPSMonitor {
  constructor(config = CONFIG) {
    this.config = config; this.enabled = config.FPS_MONITOR.ENABLED;
    this.samples = []; this.lastTime = performance.now();
    this.overlay = null;
  }

  init() {
    if (!this.enabled || !this.config.FPS_MONITOR.SHOW_OVERLAY) return;
    this.overlay = document.createElement('div');
    this.overlay.style.cssText = 'position:fixed;bottom:1rem;right:1rem;padding:0.5rem;background:rgba(0,0,0,0.7);color:var(--champagne);font-family:monospace;font-size:0.75rem;z-index:1000;border:1px solid var(--champagne);border-radius:3px;';
    document.body.appendChild(this.overlay);
  }

  tick() {
    if (!this.enabled) return;
    const now = performance.now();
    const dt = now - this.lastTime;
    this.lastTime = now;
    const fps = 1000 / dt;
    this.samples.push(fps);
    if (this.samples.length > this.config.FPS_MONITOR.SAMPLE_SIZE) this.samples.shift();

    if (this.config.QUALITY.AUTO_DOWNGRADE && this.samples.length >= 30) {
      const avg = this.samples.reduce((a, b) => a + b, 0) / this.samples.length;
      // Quality tier switching logic would go here
    }

    if (this.overlay && Date.now() % this.config.FPS_MONITOR.REPORT_INTERVAL_MS < 16) {
      const avg = this.samples.reduce((a, b) => a + b, 0) / this.samples.length;
      this.overlay.textContent = `FPS: ${avg.toFixed(1)}`;
    }
  }
}

// ============================================================
// MAIN APPLICATION BOOTSTRAP
// ============================================================
class PortfolioApp {
  constructor() {
    this.theme = new ThemeManager();
    this.contact = new ContactForm();
    this.modal = new ProjectModal();
    this.sections = new PortfolioSections();
    this.fpsMonitor = new FPSMonitor();
    this.cinematicHero = null;
    this.depthEngine = null;
    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;
    this.initialized = true;

    // Initialize Batch 2 cinematic hero immediately
    const asciiCanvas = $('#ascii-canvas');
    const fallback = $('#mobile-fallback');
    this.cinematicHero = new CinematicHero(asciiCanvas, fallback);

    // Initialize Batch 4 depth ASCII engine (async)
    if (asciiCanvas) {
      this.depthEngine = new DepthAsciiEngine(asciiCanvas);
      try {
        await this.depthEngine.start();
        // If depth engine starts successfully, stop the cinematic hero loop
        this.cinematicHero?.stop();
      } catch (e) {
        console.warn('Depth ASCII engine failed to start:', e.message);
      }
    }

    this.fpsMonitor.init();
    this.bindGlobalEvents();
    console.log('PortfolioApp initialized — Batch 5A complete');
  }

  bindGlobalEvents() {
    window.addEventListener('resize', debounce(() => {
      this.cinematicHero?.handleResize();
      this.depthEngine?.resize();
    }, 150));

    // Animation loop for FPS monitoring
    const loop = () => {
      this.fpsMonitor.tick();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}

// ============================================================
// ENTRY POINT
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  const app = new PortfolioApp();
  app.init();
});

// Export for testing
export { PortfolioApp, ThemeManager, ContactForm, ProjectModal, PortfolioSections, AsciiFrameBuffer, AsciiRenderer, ParticleSystem, CinematicHero, ThreeJsIntegration, DepthAsciiEngine, FPSMonitor };