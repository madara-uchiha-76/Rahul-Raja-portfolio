// Batch 5 config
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
  DEPTH_COLS: 120,
  DEPTH_ROWS: 30,
  DEPTH_NEAR: 0.1,
  DEPTH_FAR: 100,
  DEPTH_FRAME_INTERVAL_MS: 1000 / 30,
  THEME: {
    DEFAULT: 'dark',
    STORAGE_KEY: 'portfolio-theme',
    TRANSITION_DURATION_MS: 300
  },
  SEO: {
    TITLE: 'Rahul Raja - Ultra-Luxury 3D Cinematic ASCII Portfolio',
    DESCRIPTION: 'B.E. Mechanical Engineering student at Ramco Institute of Technology.',
    CANONICAL_URL: 'https://madara-uchiha-76.github.io/Rahul-Raja-portfolio/',
    OG_IMAGE: '',
    TWITTER_HANDLE: '@madara_uchiha76',
    AUTHOR: 'Rahul Raja',
    KEYWORDS: 'portfolio, ascii art, three.js, webgl'
  },
  THREE: {
    MODULE_PATH: './vendor/three/three.module.js',
    LOAD_TIMEOUT_MS: 5000,
    LAZY_LOAD: true,
    PREFETCH_ON_HOVER: true
  },
  QUALITY: {
    TIERS: {
      HIGH: {
        DEPTH_COLS: 160,
        DEPTH_ROWS: 40,
        PARTICLE_COUNT: 24,
        FRAME_RATE: 30,
        SHADOW_MAP: true,
        ANTIALIAS: false,
        PIXEL_RATIO_CAP: 2
      },
      MEDIUM: {
        DEPTH_COLS: 120,
        DEPTH_ROWS: 30,
        PARTICLE_COUNT: 16,
        FRAME_RATE: 30,
        SHADOW_MAP: false,
        ANTIALIAS: false,
        PIXEL_RATIO_CAP: 1.5
      },
      LOW: {
        DEPTH_COLS: 80,
        DEPTH_ROWS: 20,
        PARTICLE_COUNT: 8,
        FRAME_RATE: 20,
        SHADOW_MAP: false,
        ANTIALIAS: false,
        PIXEL_RATIO_CAP: 1
      }
    },
    AUTO_DOWNGRADE: true,
    FPS_THRESHOLD_HIGH: 25,
    FPS_THRESHOLD_LOW: 15,
    SAMPLE_WINDOW_MS: 3000,
    MIN_TIME_BETWEEN_CHANGES_MS: 10000
  },
  FPS_MONITOR: {
    ENABLED: true,
    SAMPLE_SIZE: 60,
    REPORT_INTERVAL_MS: 2000,
    SHOW_OVERLAY: false
  },
  TRANSITIONS: {
    DURATION_MS: 400,
    EASING: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
    FADE_DURATION_MS: 200,
    STAGGER_DELAY_MS: 50
  },
  CONTACT: {
    ENDPOINT: null,
    DEMO_MODE: true,
    RATE_LIMIT_MS: 5000,
    FIELDS: {
      NAME: { required: true, minLength: 2, maxLength: 80 },
      EMAIL: { required: true, pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$' },
      SUBJECT: { required: true, minLength: 5, maxLength: 120 },
      MESSAGE: { required: true, minLength: 20, maxLength: 2000 }
    },
    MESSAGES: {
      DEMO_NOTICE: 'Demo mode - no backend connected.',
      SUCCESS: 'Message sent successfully!',
      ERROR: 'Failed to send.',
      VALIDATION: 'Please check all fields.',
      RATE_LIMITED: 'Please wait before sending another message.'
    }
  },
  MODALS: {
    ANIMATION_DURATION_MS: 300,
    BACKDROP_BLUR: '8px',
    CLOSE_ON_ESCAPE: true,
    CLOSE_ON_BACKDROP_CLICK: true,
    FOCUS_TRAP: true,
    SCROLL_LOCK: true
  },
  A11Y: {
    SKIP_LINK: true,
    ANNOUNCE_SECTION_CHANGE: true,
    REDUCED_MOTION_HONORED: true,
    HIGH_CONTRAST_MODE: false,
    FOCUS_VISIBLE_RING: '2px solid var(--champagne)'
  },
  BREAKPOINTS: {
    MOBILE_MAX: 600,
    TABLET_MAX: 900,
    DESKTOP_MIN: 901
  },
  BUDGETS: {
    JS_BUNDLE_KB: 50,
    CSS_BUNDLE_KB: 15,
    THREE_MODULE_KB: 600,
    TOTAL_INITIAL_KB: 100
  }
};