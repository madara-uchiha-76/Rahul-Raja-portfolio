/* Batch 2: Cinematic ASCII Hero â€” Modular ASCII Rendering Engine
 * Batch 3: Portfolio Structure â€” Section switching logic
 * Batch 4: Three.js r152 integration â€” native ES module, WebGL failure handling,
 *          ASCII hero preserved as fallback
 *
 * Architecture:
 *   - AsciiFrameBuffer   : mutable 2D character grid with clear/draw/commit
 *   - AsciiRenderer      : draws title border, subtitle, depth layers onto buffer
 *   - ParticleSystem     : champagne accent particles with mouse interaction
 *   - CinematicHero      : orchestrates render loop, mouse tracking, fallbacks
 *   - PortfolioSections  : Batch 3 â€” shows/hides portfolio sections via nav
 *   - ThreeJsIntegration : Batch 4 â€” loads Three.js r152, attempts WebGL init,
 *                           graceful fallback to ASCII hero on failure
 *
 * Dependencies: three.module.js (vendored locally at vendor/three/three.module.js)
 */

(function () {
  'use strict';

  // --------------------------------------------------------------------------
  // Configuration
  // --------------------------------------------------------------------------
  const CONFIG = {
    COLS: 80,
    ROWS: 24,
    FRAME_RATE: 30,
    TITLE: 'RAHUL RAJA',
    SUBTITLE: 'Ultra-Luxury 3D Cinematic ASCII Portfolio',
    CHAR_SET: '@%#*+=-:. ',
    PARTICLE_COUNT: 12,
    MOUSE_INFLUENCE_RADIUS: 40,
    REDUCED_MOTION: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  };

  // --------------------------------------------------------------------------
  // DOM Elements
  // --------------------------------------------------------------------------
  const canvas = document.getElementById('ascii-canvas');
  const fallback = document.getElementById('mobile-fallback');
  const webglContainer = document.createElement('div');
  webglContainer.id = 'webgl-container';
  webglContainer.className = 'webgl-container';
  const webglCanvas = document.createElement('canvas');
  webglCanvas.id = 'webgl-canvas';
  webglCanvas.className = 'webgl-canvas';
  webglContainer.appendChild(webglCanvas);
  document.body.appendChild(webglContainer);

  const failureBanner = document.createElement('div');
  failureBanner.id = 'webgl-failure-banner';
  failureBanner.className = 'webgl-failure-banner';
  failureBanner.setAttribute('aria-live', 'polite');
  failureBanner.textContent =
    'WebGL/Three.js unavailable â€” cinematic ASCII hero active as fallback.';
  document.body.appendChild(failureBanner);

  const successIndicator = document.createElement('div');
  successIndicator.id = 'webgl-success-indicator';
  successIndicator.className = 'webgl-success-indicator';
  successIndicator.textContent = 'Three.js r152 loaded â€” WebGL active.';
  document.body.appendChild(successIndicator);

  // --------------------------------------------------------------------------
  // AsciiFrameBuffer â€” reusable 2D character grid
  // --------------------------------------------------------------------------
  class AsciiFrameBuffer {
    constructor(rows, cols) {
      this.rows = rows;
      this.cols = cols;
      this.buffer = this.createEmpty();
    }

    createEmpty() {
      return Array(this.rows).fill(null).map(() => Array(this.cols).fill(' '));
    }

    clear() {
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          this.buffer[r][c] = ' ';
        }
      }
    }

    setChar(row, col, ch) {
      if (row >= 0 && row < this.rows && col >= 0 && col < this.cols) {
        this.buffer[row][col] = ch;
      }
    }

    drawText(row, startCol, text) {
      for (let i = 0; i < text.length; i++) {
        this.setChar(row, startCol + i, text[i]);
      }
    }

    toString() {
      return this.buffer.map(row => row.join('')).join('\n');
    }
  }

  // --------------------------------------------------------------------------
  // AsciiRenderer â€” draws cinematic ASCII layers onto the frame buffer
  // --------------------------------------------------------------------------
  class AsciiRenderer {
    constructor(buffer, config) {
      this.buffer = buffer;
      this.config = config;
      this.frame = 0;
    }

    render() {
      this.buffer.clear();
      this.frame++;

      this.drawBorder();
      this.drawTitle();
      this.drawSubtitle();
      this.drawDepthGlow();
    }

    drawBorder() {
      const { ROWS, COLS } = this.config;
      for (let c = 0; c < COLS; c++) {
        this.buffer.setChar(0, c, 'Ã¢â€â‚¬');
        this.buffer.setChar(ROWS - 1, c, 'Ã¢â€â‚¬');
      }
      for (let r = 0; r < ROWS; r++) {
        this.buffer.setChar(r, 0, 'Ã¢â€â€š');
        this.buffer.setChar(r, COLS - 1, 'Ã¢â€â€š');
      }
      // Corners
      this.buffer.setChar(0, 0, 'Ã¢â€Å’');
      this.buffer.setChar(0, COLS - 1, 'Ã¢â€Â');
      this.buffer.setChar(ROWS - 1, 0, 'Ã¢â€â€');
      this.buffer.setChar(ROWS - 1, COLS - 1, 'Ã¢â€Ëœ');
    }

    drawTitle() {
      const { ROWS, COLS, TITLE } = this.config;
      const titleRow = Math.floor(ROWS / 3);
      const startCol = Math.floor((COLS - TITLE.length) / 2);
      this.buffer.drawText(titleRow, startCol, TITLE);
    }

    drawSubtitle() {
      const { ROWS, COLS, SUBTITLE } = this.config;
      const subRow = Math.floor(ROWS / 3) + 2;
      const sub = SUBTITLE;
      const startCol = Math.floor((COLS - sub.length) / 2);
      this.buffer.drawText(subRow, startCol, sub);
    }

    drawDepthGlow() {
      // Subtle animated depth layer â€” shifting 'Ã‚Â·' characters behind the title
      const { ROWS, COLS } = this.config;
      const depthRow = Math.floor(ROWS / 3) + 1;
      const offset = Math.sin(this.frame * 0.05) * 3;
      for (let c = 0; c < COLS; c++) {
        const phase = (c + this.frame) * 0.1;
        if (Math.abs(Math.sin(phase)) > 0.85) {
          this.buffer.setChar(depthRow, c, 'Ã‚Â·');
        }
      }
    }
  }

  // --------------------------------------------------------------------------
  // ParticleSystem â€” champagne accent particles with mouse interaction
  // --------------------------------------------------------------------------
  class ParticleSystem {
    constructor(count, config) {
      this.count = count;
      this.config = config;
      this.particles = this.initParticles();
      this.mouse = { x: 0, y: 0, active: false };
    }

    initParticles() {
      return Array(this.count).fill(null).map(() => this.resetParticle({}));
    }

    resetParticle(p) {
      p.x = Math.random() * this.config.COLS;
      p.y = Math.random() * this.config.ROWS;
      p.vx = (Math.random() - 0.5) * 0.4;
      p.vy = (Math.random() - 0.5) * 0.4;
      p.life = 1.0;
      p.decay = 0.005 + Math.random() * 0.01;
      p.char = this.config.CHAR_SET[Math.floor(Math.random() * 4)]; // lighter chars
      return p;
    }

    update() {
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];

        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay;

        // Mouse repulsion
        if (this.mouse.active) {
          const dx = p.x - this.mouse.x;
          const dy = p.y - this.mouse.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < this.config.MOUSE_INFLUENCE_RADIUS && dist > 0) {
            const force = (this.config.MOUSE_INFLUENCE_RADIUS - dist) / this.config.MOUSE_INFLUENCE_RADIUS;
            p.x += (dx / dist) * force * 0.5;
            p.y += (dy / dist) * force * 0.5;
          }
        }

        // Wrap around edges
        if (p.x < 0) p.x = this.config.COLS - 1;
        if (p.x >= this.config.COLS) p.x = 0;
        if (p.y < 0) p.y = this.config.ROWS - 1;
        if (p.y >= this.config.ROWS) p.y = 0;

        if (p.life <= 0) {
          this.resetParticle(p);
        }
      }
    }

    draw(buffer) {
      for (const p of this.particles) {
        const r = Math.round(p.y);
        const c = Math.round(p.x);
        if (r >= 0 && r < buffer.rows && c >= 0 && c < buffer.cols) {
          // Only draw particle if cell is empty (don't overwrite title)
          const existing = buffer.buffer[r][c];
          if (existing === ' ') {
            buffer.setChar(r, c, p.char);
          }
        }
      }
    }

    setMouse(x, y, active) {
      this.mouse = { x, y, active };
    }
  }

  // --------------------------------------------------------------------------
  // CinematicHero â€” orchestrates the full cinematic experience
  // --------------------------------------------------------------------------
  class CinematicHero {
    constructor(canvasEl, config) {
      this.canvas = canvasEl;
      this.config = config;
      this.buffer = new AsciiFrameBuffer(config.ROWS, config.COLS);
      this.renderer = new AsciiRenderer(this.buffer, config);
      this.particles = new ParticleSystem(config.PARTICLE_COUNT, config);
      this.running = false;
      this.animationId = null;
      this.lastTime = 0;
      this.intervalMs = 1000 / config.FRAME_RATE;

      this.initMouseTracking();
      this.initPerformanceCheck();
    }

    initMouseTracking() {
      // Subtle mouse interaction â€” particles repel from cursor
      document.addEventListener('mousemove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const x = Math.floor(((e.clientX - rect.left) / rect.width) * this.config.COLS);
        const y = Math.floor(((e.clientY - rect.top) / rect.height) * this.config.ROWS);
        this.particles.setMouse(x, y, true);
      });

      document.addEventListener('mouseleave', () => {
        this.particles.setMouse(0, 0, false);
      });
    }

    initPerformanceCheck() {
      // Low-performance fallback: disable particles if frame time is high
      let frameCount = 0;
      let lastCheck = performance.now();
      const checkInterval = () => {
        const now = performance.now();
        frameCount++;
        if (now - lastCheck >= 2000) {
          const fps = (frameCount * 1000) / (now - lastCheck);
          if (fps < 15) {
            document.documentElement.classList.add('low-perf');
          }
          frameCount = 0;
          lastCheck = now;
        }
        requestAnimationFrame(checkInterval);
      };
      requestAnimationFrame(checkInterval);
    }

    renderFrame(timestamp) {
      if (!this.running) return;

      if (!this.lastTime) this.lastTime = timestamp;
      const delta = timestamp - this.lastTime;

      if (delta >= this.intervalMs) {
        this.lastTime = timestamp - (delta % this.intervalMs);

        this.renderer.render();
        this.particles.update();
        this.particles.draw(this.buffer);

        this.canvas.textContent = this.buffer.toString();
      }

      this.animationId = requestAnimationFrame((t) => this.renderFrame(t));
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.lastTime = 0;
      this.animationId = requestAnimationFrame((t) => this.renderFrame(t));
    }

    stop() {
      this.running = false;
      if (this.animationId) {
        cancelAnimationFrame(this.animationId);
        this.animationId = null;
      }
    }
  }

  // --------------------------------------------------------------------------
  // Batch 4: ThreeJsIntegration â€” loads Three.js r152, attempts WebGL init,
  //          graceful fallback to ASCII hero on failure
  // --------------------------------------------------------------------------
  class ThreeJsIntegration {
    constructor() {
      this.threeLoaded = false;
      this.webglAvailable = false;
      this.initializationPromise = null;
    }

    init() {
      if (this.initializationPromise) return this.initializationPromise;

      this.initializationPromise = new Promise((resolve) => {
        // Step 1: Check WebGL availability
        const webglCheckCanvas = document.createElement('canvas');
        const webglContext =
          webglCheckCanvas.getContext('webgl') ||
          webglCheckCanvas.getContext('experimental-webgl');

        if (!webglContext) {
          this.onWebglUnavailable('WebGL context not available in this browser.');
          resolve({ success: false, reason: 'no_webgl' });
          return;
        }

        this.webglAvailable = true;

                  // Step 2: Load Three.js r152 via native ES module import (bounded)
          const MODULE_TIMEOUT_MS = 5000;
          const timeoutId = setTimeout(() => {
            this.onWebglUnavailable('Three.js module load timed out after ' + MODULE_TIMEOUT_MS + ' ms.');
            resolve({ success: false, reason: 'module_timeout' });
          }, MODULE_TIMEOUT_MS);

          import('./vendor/three/three.module.js')
            .then((threeModule) => {
              clearTimeout(timeoutId);
              this.threeLoaded = true;
              window.THREE = threeModule;
              this.onWebglAvailable();
              resolve({ success: true, three: threeModule });
            })
            .catch((err) => {
              clearTimeout(timeoutId);
              this.onWebglUnavailable('Three.js module load failed: ' + err.message);
              resolve({ success: false, reason: 'module_load_error', error: err });
            });
      });

      return this.initializationPromise;
    }

    onWebglAvailable() {
      document.documentElement.classList.add('webgl-active');
      failureBanner.style.display = 'none';
      successIndicator.style.display = 'block';

      // Minimal Three.js scene setup â€” no depth shader, no glyph atlas,
      // no portrait processing, no postprocessing (Stage 1 exclusions)
      try {
        const scene = new window.THREE.Scene();
        const camera = new window.THREE.PerspectiveCamera(
          75,
          webglCanvas.clientWidth / webglCanvas.clientHeight || 1,
          0.1,
          1000
        );
        const renderer = new window.THREE.WebGLRenderer({
          canvas: webglCanvas,
          antialias: true,
          alpha: true,
        });
        renderer.setSize(
          webglCanvas.clientWidth || window.innerWidth,
          webglCanvas.clientHeight || window.innerHeight
        );
        renderer.setPixelRatio(window.devicePixelRatio);

        camera.position.z = 5;

        const geometry = new window.THREE.BoxGeometry(1, 1, 1);
        const material = new window.THREE.MeshNormalMaterial();
        const cube = new window.THREE.Mesh(geometry, material);
        scene.add(cube);

        const ambientLight = new window.THREE.AmbientLight(0x404040, 1);
        scene.add(ambientLight);

        const pointLight = new window.THREE.PointLight(0xffffff, 1);
        pointLight.position.set(5, 5, 5);
        scene.add(pointLight);

        // Minimal render loop
        const animate = () => {
          if (!this.webglAvailable) return;
          requestAnimationFrame(animate);
          cube.rotation.x += 0.01;
          cube.rotation.y += 0.01;
          renderer.render(scene, camera);
        };
        animate();

        // Handle resize
        window.addEventListener('resize', () => {
          if (!this.webglAvailable) return;
          camera.aspect =
            webglCanvas.clientWidth / webglCanvas.clientHeight || 1;
          camera.updateProjectionMatrix();
          renderer.setSize(
            webglCanvas.clientWidth || window.innerWidth,
            webglCanvas.clientHeight || window.innerHeight
          );
        });
      } catch (err) {
        console.error('Three.js scene initialization failed:', err);
        this.onWebglUnavailable(
          'Three.js scene initialization failed: ' + err.message
        );
      }
    }

    onWebglUnavailable(reason) {
      document.documentElement.classList.add('webgl-failed');
      document.documentElement.classList.remove('webgl-active');
      webglContainer.style.display = 'none';
      failureBanner.style.display = 'block';
      successIndicator.style.display = 'none';
      console.warn('WebGL/Three.js unavailable:', reason);

      // Ensure ASCII hero is visible as fallback
      if (canvas) {
        canvas.style.display = 'block';
      }
      if (fallback) {
        fallback.setAttribute('aria-hidden', 'false');
      }
    }
  }

  // --------------------------------------------------------------------------
  // Batch 3: PortfolioSections â€” show/hide portfolio sections via nav
  // --------------------------------------------------------------------------
  class PortfolioSections {
    constructor() {
      this.navLinks = document.querySelectorAll('.nav-link');
      this.sections = document.querySelectorAll('.section');
      this.init();
    }

    init() {
      this.navLinks.forEach((link) => {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          const targetSection = link.getAttribute('data-section');
          this.switchSection(targetSection);
        });
      });
    }

    switchSection(targetSection) {
      // Update nav active state
      this.navLinks.forEach((link) => {
        const isActive = link.getAttribute('data-section') === targetSection;
        link.classList.toggle('active', isActive);
      });

      // Show/hide sections
      this.sections.forEach((section) => {
        const isTarget = section.id === targetSection;
        section.classList.toggle('active', isTarget);
      });
    }
  }

  // --------------------------------------------------------------------------
  // Bootstrap
  // --------------------------------------------------------------------------
  if (!canvas) {
    // No canvas element â€” show mobile fallback
    if (fallback) fallback.setAttribute('aria-hidden', 'false');
    // Still initialize Three.js integration
    const threeJs = new ThreeJsIntegration();
    threeJs.init();
    return;
  }

  // Reduced motion: render static title only, no animation loop
  if (CONFIG.REDUCED_MOTION) {
    const buffer = new AsciiFrameBuffer(CONFIG.ROWS, CONFIG.COLS);
    const renderer = new AsciiRenderer(buffer, CONFIG);
    renderer.render();
    canvas.textContent = buffer.toString();
    canvas.style.textShadow = 'none';
    if (fallback) fallback.setAttribute('aria-hidden', 'false');
    // Still initialize Three.js integration
    const threeJs = new ThreeJsIntegration();
    threeJs.init();
    return;
  }

  const hero = new CinematicHero(canvas, CONFIG);
  hero.start();

  // Batch 3: Initialize portfolio section switching
  new PortfolioSections();

  // Batch 4: Initialize Three.js integration (graceful fallback to ASCII)
  const threeJs = new ThreeJsIntegration();
  threeJs.init();

  // Expose for external control / testing
  window.CinematicHero = { instance: hero, Config: CONFIG };
  window.PortfolioSections = PortfolioSections;
  window.ThreeJsIntegration = threeJs;
})();

