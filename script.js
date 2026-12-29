/* Batch 2: Cinematic ASCII Hero â€” Modular ASCII Rendering Engine
 * Batch 3: Portfolio Structure â€” Section switching logic
 *
 * Architecture:
 *   - AsciiFrameBuffer   : mutable 2D character grid with clear/draw/commit
 *   - AsciiRenderer      : draws title border, subtitle, depth layers onto buffer
 *   - ParticleSystem     : champagne accent particles with mouse interaction
 *   - CinematicHero      : orchestrates render loop, mouse tracking, fallbacks
 *   - PortfolioSections  : Batch 3 â€” shows/hides portfolio sections via nav
 *
 * Dependencies: none (vanilla JS, dependency-free)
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
        this.buffer.setChar(0, c, 'â”€');
        this.buffer.setChar(ROWS - 1, c, 'â”€');
      }
      for (let r = 0; r < ROWS; r++) {
        this.buffer.setChar(r, 0, 'â”‚');
        this.buffer.setChar(r, COLS - 1, 'â”‚');
      }
      // Corners
      this.buffer.setChar(0, 0, 'â”Œ');
      this.buffer.setChar(0, COLS - 1, 'â”');
      this.buffer.setChar(ROWS - 1, 0, 'â””');
      this.buffer.setChar(ROWS - 1, COLS - 1, 'â”˜');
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
      // Subtle animated depth layer â€” shifting 'Â·' characters behind the title
      const { ROWS, COLS } = this.config;
      const depthRow = Math.floor(ROWS / 3) + 1;
      const offset = Math.sin(this.frame * 0.05) * 3;
      for (let c = 0; c < COLS; c++) {
        const phase = (c + this.frame) * 0.1;
        if (Math.abs(Math.sin(phase)) > 0.85) {
          this.buffer.setChar(depthRow, c, 'Â·');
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
  // Batch 3: PortfolioSections â€” show/hide portfolio sections via nav
  // --------------------------------------------------------------------------
  class PortfolioSections {
    constructor() {
      this.navLinks = document.querySelectorAll('.nav-link');
      this.sections = document.querySelectorAll('.section');
      this.init();
    }

    init() {
      this.navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          const targetSection = link.getAttribute('data-section');
          this.switchSection(targetSection);
        });
      });
    }

    switchSection(targetSection) {
      // Update nav active state
      this.navLinks.forEach(link => {
        const isActive = link.getAttribute('data-section') === targetSection;
        link.classList.toggle('active', isActive);
      });

      // Show/hide sections
      this.sections.forEach(section => {
        const isTarget = section.id === targetSection;
        section.classList.toggle('active', isTarget);
      });
    }
  }

  // --------------------------------------------------------------------------
  // Bootstrap
  // --------------------------------------------------------------------------
  const canvas = document.getElementById('ascii-canvas');
  const fallback = document.getElementById('mobile-fallback');

  if (!canvas) {
    // No canvas element â€” show mobile fallback
    if (fallback) fallback.setAttribute('aria-hidden', 'false');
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
    return;
  }

  const hero = new CinematicHero(canvas, CONFIG);
  hero.start();

  // Batch 3: Initialize portfolio section switching
  new PortfolioSections();

  // Expose for external control / testing
  window.CinematicHero = { instance: hero, Config: CONFIG };
  window.PortfolioSections = PortfolioSections;
})();

