/* Batch 2: Cinematic ASCII Hero — Modular ASCII Rendering Engine
 * Batch 3: Portfolio Structure — Section switching logic
 * Batch 4 Stage 1: Three.js r152 integration — native ES module, WebGL
 *                  failure handling, ASCII hero preserved as fallback
 * Batch 4 Stage 2: REAL-TIME DEPTH-BASED ASCII RENDERER
 *   - Offscreen WebGLRenderTarget + DepthTexture (r152-compatible)
 *   - Fullscreen depth-linearization pass downsamples depth to the
 *     ASCII grid resolution (one texel per character cell)
 *   - readRenderTargetPixels -> normalized linear depth -> glyph mapping
 *   - Real 3D hero scene (torus knot + depth-layered icosahedrons)
 *   - Output wired to the existing hero canvas (#ascii-canvas)
 *
 * Architecture:
 *   - AsciiFrameBuffer    : mutable 2D character grid (fallback hero)
 *   - AsciiRenderer       : fallback title/border renderer
 *   - ParticleSystem      : champagne accent particles (fallback hero)
 *   - CinematicHero       : fallback render loop, mouse tracking
 *   - DepthAsciiEngine    : Batch 4 Stage 2 — offscreen depth render,
 *                           linearization pass, glyph mapping, hero output
 *   - PortfolioSections   : Batch 3 — section switching via nav
 *   - ThreeJsIntegration  : Batch 4 — Three.js bootstrap; on success starts
 *                           DepthAsciiEngine and stops the fallback loop
 *
 * Dependencies: three.module.js (vendored at vendor/three/three.module.js)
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
    // Batch 4 Stage 2 — depth ASCII renderer
    DEPTH_COLS: 120,          // horizontal character cells of the ASCII output
    DEPTH_ROWS: 30,           // vertical character cells of the ASCII output
    DEPTH_NEAR: 0.1,
    DEPTH_FAR: 100,
    DEPTH_FRAME_INTERVAL_MS: 1000 / 30,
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
    'WebGL/Three.js unavailable — cinematic ASCII hero active as fallback.';
  document.body.appendChild(failureBanner);

  const successIndicator = document.createElement('div');
  successIndicator.id = 'webgl-success-indicator';
  successIndicator.className = 'webgl-success-indicator';
  successIndicator.textContent = 'Three.js r152 loaded — depth-based ASCII renderer active.';
  document.body.appendChild(successIndicator);

  // --------------------------------------------------------------------------
  // AsciiFrameBuffer — reusable 2D character grid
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
  // AsciiRenderer — draws cinematic ASCII layers onto the frame buffer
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
        this.buffer.setChar(0, c, '─');
        this.buffer.setChar(ROWS - 1, c, '─');
      }
      for (let r = 0; r < ROWS; r++) {
        this.buffer.setChar(r, 0, '│');
        this.buffer.setChar(r, COLS - 1, '│');
      }
      // Corners
      this.buffer.setChar(0, 0, '╔');
      this.buffer.setChar(0, COLS - 1, '╗');
      this.buffer.setChar(ROWS - 1, 0, '╚');
      this.buffer.setChar(ROWS - 1, COLS - 1, '╝');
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
      // Subtle animated depth layer — shifting '·' characters behind the title
      const { ROWS, COLS } = this.config;
      const depthRow = Math.floor(ROWS / 3) + 1;
      for (let c = 0; c < COLS; c++) {
        const phase = (c + this.frame) * 0.1;
        if (Math.abs(Math.sin(phase)) > 0.85) {
          this.buffer.setChar(depthRow, c, '·');
        }
      }
    }
  }

  // --------------------------------------------------------------------------
  // ParticleSystem — champagne accent particles with mouse interaction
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
      for (const p of this.particles) {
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
  // CinematicHero — fallback orchestrator (used when WebGL/Three.js fails)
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
  // Batch 4 Stage 2: DepthAsciiEngine — real-time depth-based ASCII renderer
  //
  // Pipeline per frame:
  //   1. Render hero scene -> offscreen WebGLRenderTarget with DepthTexture
  //   2. Fullscreen pass linearizes depth (perspective-correct) and
  //      downsamples it to a DEPTH_COLS x DEPTH_ROWS render target
  //      (one texel per ASCII character cell)
  //   3. readRenderTargetPixels -> normalized depth -> glyph index
  //   4. Glyph string written to the existing hero canvas (#ascii-canvas)
  // --------------------------------------------------------------------------
  class DepthAsciiEngine {
    constructor(threeModule, outputCanvas, config) {
      this.THREE = threeModule;
      this.canvas = outputCanvas;
      this.config = config;
      this.running = false;
      this.animationId = null;
      this.lastFrameTime = 0;
      this.disposed = false;
      this.sceneMeshes = [];

      this.renderer = null;
      this.scene = null;
      this.camera = null;
      this.colorTarget = null;
      this.depthTarget = null;
      this.sampleTarget = null;
      this.sampleScene = null;
      this.sampleCamera = null;
      this.sampleMaterial = null;
      this.sampleGeometry = null;
      this.depthBuffer = null;

      this.onResize = this.handleResize.bind(this);
      this.onContextLost = this.handleContextLost.bind(this);
    }

    start() {
      if (this.running || this.disposed) return;
      try {
        this.initRenderer();
        this.initTargets();
        this.initScene();
        this.initSamplePass();
      } catch (err) {
        console.error('DepthAsciiEngine init failed:', err);
        this.dispose();
        throw err;
      }

      window.addEventListener('resize', this.onResize);
      webglCanvas.addEventListener('webglcontextlost', this.onContextLost);

      this.running = true;

      // Reduced-motion mode: render ONE static depth frame and never schedule
      // requestAnimationFrame — no continuous animation loop in this mode.
      if (this.config.REDUCED_MOTION) {
        try {
          this.updateScene();
          this.renderDepth();
          this.buildAsciiFrame();
        } catch (err) {
          console.error('DepthAsciiEngine static frame failed:', err);
        }
        return;
      }

      this.animationId = requestAnimationFrame((t) => this.frame(t));
    }

    initRenderer() {
      const THREE = this.THREE;
      this.renderer = new THREE.WebGLRenderer({
        canvas: webglCanvas,
        antialias: false,
        alpha: true,
        powerPreference: 'high-performance',
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.setSize(
        webglCanvas.clientWidth || window.innerWidth,
        webglCanvas.clientHeight || window.innerHeight
      );
    }

    // Offscreen color + depth targets, sized to the ASCII grid (small GPU cost)
    initTargets() {
      const THREE = this.THREE;
      const w = this.config.DEPTH_COLS;
      const h = this.config.DEPTH_ROWS;

      this.colorTarget = new THREE.WebGLRenderTarget(w, h, {
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
        format: THREE.RGBAFormat,
      });

      // r152-compatible depth support: attach a DepthTexture to the target
      const depthTexture = new THREE.DepthTexture(w, h);
      depthTexture.format = THREE.DepthFormat;
      depthTexture.type = THREE.UnsignedIntType;
      depthTexture.minFilter = THREE.NearestFilter;
      depthTexture.magFilter = THREE.NearestFilter;
      this.colorTarget.depthTexture = depthTexture;
      this.depthTarget = this.colorTarget;

      // Grid-resolution sample target for the linearization/downsample pass
      this.sampleTarget = new THREE.WebGLRenderTarget(w, h, {
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
        format: THREE.RGBAFormat,
        depthBuffer: false,
        stencilBuffer: false,
      });

      this.depthBuffer = new Uint8Array(w * h * 4);
    }

    // Real hero scene — torus knot subject + depth-layered icosahedrons so
    // near and far geometry produce distinguishable ASCII densities
    initScene() {
      const THREE = this.THREE;
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x000000);

      const aspect = this.config.DEPTH_COLS / this.config.DEPTH_ROWS;
      this.camera = new THREE.PerspectiveCamera(
        60, aspect, this.config.DEPTH_NEAR, this.config.DEPTH_FAR
      );
      this.camera.position.set(0, 0, 6);

      const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
      keyLight.position.set(4, 6, 8);
      this.scene.add(keyLight);
      this.scene.add(new THREE.AmbientLight(0x303040, 1.0));

      const knotGeo = new THREE.TorusKnotGeometry(1.4, 0.42, 128, 24);
      const knotMat = new THREE.MeshStandardMaterial({
        color: 0xd4af37, metalness: 0.6, roughness: 0.35,
      });
      const knot = new THREE.Mesh(knotGeo, knotMat);
      this.scene.add(knot);
      this.sceneMeshes.push(knot);

      // Depth-layered background cluster (varied distances -> density falloff)
      const icoGeo = new THREE.IcosahedronGeometry(0.5, 1);
      const icoMat = new THREE.MeshStandardMaterial({
        color: 0x8899aa, metalness: 0.3, roughness: 0.6,
      });
      const layers = [
        { z: -4, count: 4, scale: 1.4 },
        { z: -9, count: 5, scale: 2.2 },
        { z: -15, count: 6, scale: 3.4 },
      ];
      for (const layer of layers) {
        for (let i = 0; i < layer.count; i++) {
          const m = new THREE.Mesh(icoGeo, icoMat);
          const angle = (i / layer.count) * Math.PI * 2;
          m.position.set(
            Math.cos(angle) * (2.5 + layer.scale),
            Math.sin(angle) * (1.6 + layer.scale * 0.5),
            layer.z + (Math.random() - 0.5) * 2
          );
          m.scale.setScalar(layer.scale * 0.5);
          this.scene.add(m);
          this.sceneMeshes.push(m);
        }
      }
    }

    // Fullscreen depth-linearization + downsample pass
    initSamplePass() {
      const THREE = this.THREE;

      this.sampleMaterial = new THREE.ShaderMaterial({
        uniforms: {
          tDepth: { value: this.depthTarget.depthTexture },
          nearVal: { value: this.config.DEPTH_NEAR },
          farVal: { value: this.config.DEPTH_FAR },
        },
        vertexShader: [
          'varying vec2 vUv;',
          'void main() {',
          '  vUv = uv;',
          '  gl_Position = vec4(position.xy, 0.0, 1.0);',
          '}',
        ].join('\n'),
        fragmentShader: [
          'uniform sampler2D tDepth;',
          'uniform float nearVal;',
          'uniform float farVal;',
          'varying vec2 vUv;',
          'float linearize(float d) {',
          '  float z = d * 2.0 - 1.0;',
          '  return (2.0 * nearVal * farVal) / (farVal + nearVal - z * (farVal - nearVal));',
          '}',
          'void main() {',
          '  float d = texture2D(tDepth, vUv).x;',
          '  float lin = linearize(d);',
          '  float norm = clamp(1.0 - (lin - nearVal) / (farVal - nearVal), 0.0, 1.0);',
          '  gl_FragColor = vec4(norm, norm, norm, 1.0);',
          '}',
        ].join('\n'),
        depthTest: false,
        depthWrite: false,
      });

      this.sampleGeometry = new THREE.PlaneGeometry(2, 2);
      const quad = new THREE.Mesh(this.sampleGeometry, this.sampleMaterial);
      this.sampleScene = new THREE.Scene();
      this.sampleScene.add(quad);
      this.sampleCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    }

    frame(timestamp) {
      if (!this.running || this.disposed) return;
      this.animationId = requestAnimationFrame((t) => this.frame(t));

      // Throttle to CONFIG.FRAME_RATE
      if (timestamp - this.lastFrameTime < this.config.DEPTH_FRAME_INTERVAL_MS) return;
      this.lastFrameTime = timestamp;

      try {
        this.updateScene();
        this.renderDepth();
        this.buildAsciiFrame();
      } catch (err) {
        console.error('DepthAsciiEngine frame failed, halting:', err);
        this.dispose();
        if (window.CinematicHero && window.CinematicHero.instance) {
          window.CinematicHero.instance.start(); // restore fallback hero
        }
      }
    }

    updateScene() {
      // Reduced motion: freeze the scene — no rotation updates.
      if (this.config.REDUCED_MOTION) return;

      const knot = this.sceneMeshes[0];
      if (knot) {
        knot.rotation.x += 0.006;
        knot.rotation.y += 0.009;
      }
    }

    renderDepth() {
      // Pass 1: scene -> offscreen color+depth target
      this.renderer.setRenderTarget(this.depthTarget);
      this.renderer.render(this.scene, this.camera);

      // Pass 2: linearize + downsample depth -> grid-resolution sample target
      this.renderer.setRenderTarget(this.sampleTarget);
      this.renderer.render(this.sampleScene, this.sampleCamera);

      // Back to default framebuffer (keeps webgl canvas state valid)
      this.renderer.setRenderTarget(null);
    }

    // Map sampled depth texels to ASCII glyphs via the shared character set
    buildAsciiFrame() {
      const { DEPTH_COLS: cols, DEPTH_ROWS: rows, CHAR_SET } = this.config;
      this.renderer.readRenderTargetPixels(this.sampleTarget, 0, 0, cols, rows, this.depthBuffer);

      const levels = CHAR_SET.length;
      const lines = [];
      // Buffer row 0 is the BOTTOM of the GL texture — flip for text output
      for (let r = rows - 1; r >= 0; r--) {
        let line = '';
        for (let c = 0; c < cols; c++) {
          const idx = (r * cols + c) * 4;
          const norm = this.depthBuffer[idx] / 255; // 1 = near, 0 = far/empty
          const glyphIdx = Math.min(levels - 1, Math.floor(norm * levels));
          line += CHAR_SET[glyphIdx];
        }
        lines.push(line);
      }
      this.canvas.textContent = lines.join('\n');
    }

    handleResize() {
      if (this.disposed) return;
      const w = webglCanvas.clientWidth || window.innerWidth;
      const h = webglCanvas.clientHeight || window.innerHeight;
      this.renderer.setSize(w, h);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      // Grid targets stay at fixed character resolution — no reallocation needed
    }

    handleContextLost(event) {
      event.preventDefault();
      console.warn('WebGL context lost — falling back to cinematic ASCII hero.');
      this.dispose();
      if (window.CinematicHero && window.CinematicHero.instance) {
        window.CinematicHero.instance.start();
      }
    }

    dispose() {
      if (this.disposed) return;
      this.disposed = true;
      this.running = false;
      if (this.animationId) {
        cancelAnimationFrame(this.animationId);
        this.animationId = null;
      }
      window.removeEventListener('resize', this.onResize);
      webglCanvas.removeEventListener('webglcontextlost', this.onContextLost);

      const THREE = this.THREE;
      if (this.sceneMeshes) {
        for (const mesh of this.sceneMeshes) {
          if (mesh.geometry) mesh.geometry.dispose();
          if (mesh.material) mesh.material.dispose();
        }
      }
      if (this.sampleGeometry) this.sampleGeometry.dispose();
      if (this.sampleMaterial) this.sampleMaterial.dispose();
      if (this.colorTarget) {
        if (this.colorTarget.depthTexture) this.colorTarget.depthTexture.dispose();
        this.colorTarget.dispose();
      }
      if (this.sampleTarget) this.sampleTarget.dispose();
      if (this.renderer) this.renderer.dispose();

      this.sceneMeshes = [];
      this.scene = null;
      this.camera = null;
      this.colorTarget = null;
      this.depthTarget = null;
      this.sampleTarget = null;
      this.sampleScene = null;
      this.sampleCamera = null;
      this.sampleMaterial = null;
      this.sampleGeometry = null;
      this.depthBuffer = null;
      this.renderer = null;
    }
  }

  // --------------------------------------------------------------------------
  // Batch 4: ThreeJsIntegration — Three.js bootstrap. On success, starts the
  //          DepthAsciiEngine and stops the fallback cinematic loop.
  // --------------------------------------------------------------------------
  class ThreeJsIntegration {
    constructor() {
      this.threeLoaded = false;
      this.webglAvailable = false;
      this.initializationPromise = null;
      this.depthEngine = null;
    }

    init() {
      if (this.initializationPromise) return this.initializationPromise;

      this.initializationPromise = new Promise((resolve) => {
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
            this.onWebglAvailable(threeModule);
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

    onWebglAvailable(threeModule) {
      document.documentElement.classList.add('webgl-active');
      failureBanner.style.display = 'none';
      successIndicator.style.display = 'block';

      // Batch 4 Stage 2: start the real depth-based ASCII renderer.
      // The fallback cinematic loop is stopped so only ONE animation loop runs.
      if (!canvas) return;

      const engine = new DepthAsciiEngine(threeModule, canvas, CONFIG);
      try {
        engine.start();
        this.depthEngine = engine;
        canvas.style.display = 'block';
        if (window.CinematicHero && window.CinematicHero.instance) {
          window.CinematicHero.instance.stop();
        }
      } catch (err) {
        console.error('DepthAsciiEngine could not start:', err);
        engine.dispose();
        this.onWebglUnavailable('Depth ASCII engine failed: ' + err.message);
      }
    }

    onWebglUnavailable(reason) {
      document.documentElement.classList.add('webgl-failed');
      document.documentElement.classList.remove('webgl-active');
      webglContainer.style.display = 'none';
      failureBanner.style.display = 'block';
      successIndicator.style.display = 'none';
      console.warn('WebGL/Three.js unavailable:', reason);

      if (canvas) {
        canvas.style.display = 'block';
      }
      if (fallback) {
        fallback.setAttribute('aria-hidden', 'false');
      }
    }
  }

  // --------------------------------------------------------------------------
  // Batch 3: PortfolioSections — show/hide portfolio sections via nav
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
      this.navLinks.forEach((link) => {
        const isActive = link.getAttribute('data-section') === targetSection;
        link.classList.toggle('active', isActive);
      });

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
    if (fallback) fallback.setAttribute('aria-hidden', 'false');
    const threeJs = new ThreeJsIntegration();
    threeJs.init();
    return;
  }

  // Reduced motion: render static fallback title; still attempt depth engine
  // but freeze scene rotation (static single frame is rendered by start()).
  if (CONFIG.REDUCED_MOTION) {
    const buffer = new AsciiFrameBuffer(CONFIG.ROWS, CONFIG.COLS);
    const renderer = new AsciiRenderer(buffer, CONFIG);
    renderer.render();
    canvas.textContent = buffer.toString();
    canvas.style.textShadow = 'none';
    if (fallback) fallback.setAttribute('aria-hidden', 'false');
    new PortfolioSections();
    const threeJs = new ThreeJsIntegration();
    threeJs.init();
    return;
  }

  const hero = new CinematicHero(canvas, CONFIG);
  hero.start();

  new PortfolioSections();

  const threeJs = new ThreeJsIntegration();
  threeJs.init();

  // Expose for external control / testing
  window.CinematicHero = { instance: hero, Config: CONFIG };
  window.PortfolioSections = PortfolioSections;
  window.ThreeJsIntegration = threeJs;
})();
