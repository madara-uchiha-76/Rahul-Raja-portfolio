/* Batch 1: ASCII Foundation — Vanilla JS Frame Buffer & Render Loop */

(function () {
  'use strict';

  const canvas = document.getElementById('ascii-canvas');
  if (!canvas) return;

  // ASCII frame buffer — 80 columns x 24 rows default
  const COLS = 80;
  const ROWS = 24;
  const FRAME_RATE = 30;

  let buffer = Array(ROWS).fill(null).map(() => Array(COLS).fill(' '));

  // Luxury ASCII character set (densest to lightest)
  const CHARS = '@%#*+=-:. ';

  function clearBuffer() {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        buffer[r][c] = ' ';
      }
    }
  }

  function render() {
    clearBuffer();

    // Draw title border
    const title = 'RAHUL RAJA'; 
    const titleRow = Math.floor(ROWS / 3);
    const startCol = Math.floor((COLS - title.length) / 2);
    for (let i = 0; i < title.length; i++) {
      buffer[titleRow][startCol + i] = title[i];
    }

    // Draw subtitle
    const sub = 'Ultra-Luxury ASCII Portfolio';
    const subRow = titleRow + 2;
    const subStart = Math.floor((COLS - sub.length) / 2);
    for (let i = 0; i < sub.length; i++) {
      buffer[subRow][subStart + i] = sub[i];
    }

    // Border box
    for (let c = 0; c < COLS; c++) {
      buffer[0][c] = '-';
      buffer[ROWS - 1][c] = '-';
    }
    for (let r = 0; r < ROWS; r++) {
      buffer[r][0] = '|';
      buffer[r][COLS - 1] = '|';
    }

    canvas.textContent = buffer.map(row => row.join('')).join('\n');
  }

  function loop() {
    render();
    setTimeout(loop, 1000 / FRAME_RATE);
  }

  loop();
})();