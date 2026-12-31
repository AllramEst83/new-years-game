"use strict";

const map = document.getElementById("map");
const canvas = document.getElementById("terrain");
const course = document.getElementById("course");
const game = document.getElementById("game");
const statusText = document.getElementById("status");
const resetButton = document.getElementById("reset");

const CELL = 8; // terrängrutnätets storlek i css-pixlar
const CONTOUR_STEP = 0.2;
const WATER_LEVEL = -0.85;
const OPEN_LEVEL = 0.75;
const FOUND_RADIUS = 28;

// Positioner sparas som andelar (0–1) av kartan så att de tål storleksändringar.
const START = { x: 0.12, y: 0.86 };
let treasure, digs, found, cursor;

/* ---------- Terräng ---------- */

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

function drawTerrain() {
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

      let red = 255, green = 255, blue = 255; // skog är vit på orienteringskartor
      let line, lineWidth, lr, lg, lb;
      const shore = Math.abs(h - WATER_LEVEL) / slope;

      if (h < WATER_LEVEL) {
        red = 122; green = 205; blue = 236;
      } else if (field > OPEN_LEVEL) {
        red = 251; green = 210; blue = 122;
      } else if (field < -1) {
        red = 190; green = 226; blue = 170;
      }

      if (h < WATER_LEVEL || shore < 1.5) {
        line = shore; lineWidth = 1.6;
        lr = 20; lg = 60; lb = 90;
      } else {
        const level = Math.round(h / CONTOUR_STEP);
        line = Math.abs(h - level * CONTOUR_STEP) / slope;
        lineWidth = level % 5 === 0 ? 2 : 1;
        lr = 184; lg = 106; lb = 50;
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

/* ---------- Bana och spel ---------- */

function toPixels(point) {
  return { x: point.x * map.clientWidth, y: point.y * map.clientHeight };
}

function distance(a, b) {
  const p = toPixels(a), q = toPixels(b);
  return Math.hypot(p.x - q.x, p.y - q.y);
}

function drawCourse() {
  const parts = [];
  const s = toPixels(START);
  parts.push(`<path d="M${s.x} ${s.y - 17}l15 26h-30z"/>`);

  let previous = START;
  digs.forEach((dig, index) => {
    const from = toPixels(previous), to = toPixels(dig);
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const gap = 20;
    if (length > gap * 2) {
      const ux = (to.x - from.x) / length, uy = (to.y - from.y) / length;
      parts.push(`<path d="M${from.x + ux * gap} ${from.y + uy * gap}L${to.x - ux * gap} ${to.y - uy * gap}"/>`);
    }
    parts.push(`<circle cx="${to.x}" cy="${to.y}" r="16"/>`);
    if (found && index === digs.length - 1) {
      parts.push(`<circle cx="${to.x}" cy="${to.y}" r="10"/>`); // dubbelring = mål
    }
    const labelX = to.x > map.clientWidth - 55 ? to.x - 20 : to.x + 20;
    const labelY = to.y < 35 ? to.y + 30 : to.y - 12;
    const anchor = labelX < to.x ? "end" : "start";
    parts.push(`<text x="${labelX}" y="${labelY}" text-anchor="${anchor}">${index + 1}</text>`);
    previous = dig;
  });

  if (cursor && !found) {
    const c = toPixels(cursor);
    parts.push(`<path class="cursor" d="M${c.x - 12} ${c.y}h24M${c.x} ${c.y - 12}v24"/>`);
  }
  course.innerHTML = parts.join("");
}

function hint(dig) {
  const reach = distance(dig, treasure) / Math.min(map.clientWidth, map.clientHeight);
  let text = "Kallt.";
  if (reach < 0.16) text = "Det bränns!";
  else if (reach < 0.32) text = "Varmt.";
  else if (reach < 0.55) text = "Ljummet.";

  const last = digs[digs.length - 2];
  if (!last) return text;
  const closer = distance(dig, treasure) < distance(last, treasure);
  return `${text} ${closer ? "Du är närmare än sist." : "Du var närmare förra gången."}`;
}

function dig(point) {
  if (found) return;
  digs.push(point);

  if (distance(point, treasure) <= FOUND_RADIUS) {
    found = true;
    map.classList.add("found");
    resetButton.hidden = false;
    statusText.textContent = digs.length === 1
      ? "Du hittade skatten på första försöket!"
      : `Du hittade skatten på ${digs.length} försök!`;
  } else {
    statusText.textContent = hint(point);
  }
  drawCourse();
}

function hideTreasure() {
  let best = { x: 0.7, y: 0.3 };
  // Undvik sjöar och platser alldeles intill starten.
  for (let i = 0; i < 200; i++) {
    const spot = { x: 0.1 + Math.random() * 0.8, y: 0.1 + Math.random() * 0.8 };
    const p = toPixels(spot);
    const farEnough = Math.hypot(spot.x - START.x, spot.y - START.y) > 0.35;
    if (farEnough && sample(heightWaves, p.x, p.y) > WATER_LEVEL + 0.1) {
      best = spot;
      break;
    }
  }
  treasure = best;
  digs = [];
  found = false;
  cursor = null;
  map.classList.remove("found");
  resetButton.hidden = true;
  statusText.textContent = "";
  drawCourse();
}

map.addEventListener("click", (event) => {
  const box = map.getBoundingClientRect();
  cursor = null;
  dig({ x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height });
});

map.addEventListener("keydown", (event) => {
  if (found) return;
  const steps = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const step = steps[event.key];

  if (step) {
    event.preventDefault();
    const from = cursor || { x: 0.5, y: 0.5 };
    const clamp = (value) => Math.max(0, Math.min(1, value));
    cursor = {
      x: clamp(from.x + (step[0] * 20) / map.clientWidth),
      y: clamp(from.y + (step[1] * 20) / map.clientHeight),
    };
    drawCourse();
  } else if ((event.key === "Enter" || event.key === " ") && !event.repeat) {
    event.preventDefault();
    cursor = cursor || { x: 0.5, y: 0.5 };
    dig({ ...cursor });
  }
});

resetButton.addEventListener("click", () => {
  hideTreasure();
  map.focus({ preventScroll: true });
});

/* ---------- Start ---------- */

game.hidden = false;
map.classList.add("ready");
map.tabIndex = 0;
map.setAttribute("role", "application");
map.setAttribute("aria-label", "Karta. Flytta med piltangenterna och gräv med Enter.");
map.setAttribute("aria-describedby", "help");

hideTreasure();
drawTerrain();

let resizeFrame;
new ResizeObserver(() => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(() => {
    drawTerrain();
    drawCourse();
  });
}).observe(map);
