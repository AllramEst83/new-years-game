"use strict";
/* Orienteringskartans terräng. */
const CELL = 8;
const CONTOUR_STEP = 0.2;
const WATER_LEVEL = -0.85;
const OPEN_LEVEL = 0.75;

const PALETTES = {
  light: { forest: [255,255,255], water: [122,205,236], open: [251,210,122], green: [190,226,170], contour: [184,106,50], shore: [20,60,90] },
  dark:  { forest: [23,27,62],    water: [20,86,128],   open: [72,57,66],    green: [27,66,62],    contour: [150,110,120], shore: [112,190,230] },
};

// Några slumpade vågor som tillsammans blir ett kuperat landskap.
function makeWaves(count, minLength, maxLength) {
  return Array.from({ length: count }, () => {
    const angle = Math.random() * Math.PI * 2;
    const length = minLength + Math.random() * (maxLength - minLength);
    const k = (Math.PI * 2) / length;
    return { kx: Math.cos(angle) * k, ky: Math.sin(angle) * k, phase: Math.random() * 7 };
  });
}

const heightWaves = makeWaves(9, 220, 620);
const fieldWaves = makeWaves(5, 260, 600);

function sample(waves, x, y) {
  let sum = 0;
  for (const w of waves) sum += Math.sin(x * w.kx + y * w.ky + w.phase);
  return sum / Math.sqrt(waves.length);
}

function drawTerrain(map, canvas, theme) {
  const colors = PALETTES[theme] || PALETTES.dark;
  const { clientWidth: width, clientHeight: height } = map;
  if (!width || !height) return;

  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);

  // Räkna ut höjden i ett glest rutnät och interpolera däremellan.
  const cols = Math.ceil(width / CELL) + 2;
  const rows = Math.ceil(height / CELL) + 2;
  const heights = new Float32Array(cols * rows);
  const fields = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      heights[r * cols + c] = sample(heightWaves, c * CELL, r * CELL);
      fields[r * cols + c] = sample(fieldWaves, c * CELL, r * CELL);
    }
  }

  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(canvas.width, canvas.height);
  const data = image.data;
  const cellPx = CELL * scale;

  for (let py = 0, i = 0; py < canvas.height; py++) {
    const r = Math.floor(py / cellPx);
    const fy = py / cellPx - r;
    for (let px = 0; px < canvas.width; px++, i += 4) {
      const c = Math.floor(px / cellPx);
      const fx = px / cellPx - c;
      const n = r * cols + c;

      const a = heights[n], b = heights[n + 1], d = heights[n + cols], e = heights[n + cols + 1];
      const top = a + (b - a) * fx;
      const bottom = d + (e - d) * fx;
      const h = top + (bottom - top) * fy;
      // Lutning per css-pixel, behövs för jämntjocka linjer
      const slopeX = ((b - a) * (1 - fy) + (e - d) * fy) / CELL;
      const slope = Math.hypot(slopeX, (bottom - top) / CELL) + 1e-6;

      const fTop = fields[n] + (fields[n + 1] - fields[n]) * fx;
      const fBottom = fields[n + cols] + (fields[n + cols + 1] - fields[n + cols]) * fx;
      const field = fTop + (fBottom - fTop) * fy;

      let [red, green, blue] = colors.forest;
      let line, lineWidth, lr, lg, lb;
      const shore = Math.abs(h - WATER_LEVEL) / slope;

      if (h < WATER_LEVEL) {
        [red, green, blue] = colors.water;
      } else if (field > OPEN_LEVEL) {
        [red, green, blue] = colors.open;
      } else if (field < -1) {
        [red, green, blue] = colors.green;
      }

      if (h < WATER_LEVEL || shore < 1.5) {
        line = shore; lineWidth = 1.6;
        [lr, lg, lb] = colors.shore;
      } else {
        const level = Math.round(h / CONTOUR_STEP);
        line = Math.abs(h - level * CONTOUR_STEP) / slope;
        lineWidth = level % 5 === 0 ? 2 : 1;
        [lr, lg, lb] = colors.contour;
      }

      const alpha = Math.max(0, Math.min(1, (lineWidth / 2 - line) * scale + 0.5));
      data[i] = red + (lr - red) * alpha;
      data[i + 1] = green + (lg - green) * alpha;
      data[i + 2] = blue + (lb - blue) * alpha;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
}

