"use strict";
/* Konfetti på canvas och ljud med Web Audio. Inga ljudfiler behövs. */
const Effects = (() => {
  const COLORS = ["#ff8a3d", "#ff5fa2", "#b98cff", "#3ddc84", "#ffd23f", "#3fd0ff"];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.getElementById("fx");
  const ctx = canvas.getContext("2d");
  let parts = [], balloons = [], frame = 0, last = 0, timers = [], audio = null, muted = false;

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = () => COLORS[Math.floor(Math.random() * COLORS.length)];

  function burst(x, y, count, { angle = -Math.PI / 2, spread = Math.PI * 2, speed = 12, spark = false, color } = {}) {
    if (calm.matches) count = Math.ceil(count / 6);
    for (let i = 0; i < count; i++) {
      const a = angle + rand(-spread / 2, spread / 2), v = rand(speed * 0.3, speed);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, size: rand(5, 11), spin: rand(0, 7),
        color: color || pick(), spark, life: spark ? rand(45, 75) : rand(140, 240) });
    }
    run();
  }

  function run() {
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }

  function tick(now) {
    const step = Math.min((now - last) / 16.7, 3); last = now;
    const scale = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(innerWidth * scale) || canvas.height !== Math.round(innerHeight * scale)) {
      canvas.width = Math.round(innerWidth * scale); canvas.height = Math.round(innerHeight * scale);
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter((p) => (p.life -= step) > 0 && p.y < innerHeight + 20);
    for (const p of parts) {
      p.vx *= 0.985 ** step;
      p.vy = p.vy * 0.985 ** step + (p.spark ? 0.12 : 0.28) * step;
      if (!p.spark && p.vy > 3.5) p.vy = 3.5;
      p.x += p.vx * step; p.y += p.vy * step; p.spin += 0.15 * step;
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.min(1, p.life / 30);
      if (p.spark) { ctx.beginPath(); ctx.arc(p.x, p.y, p.size / 3, 0, 7); ctx.fill(); }
      else { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.spin); ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2 * Math.abs(Math.cos(p.spin)) + 1); ctx.restore(); }
    }
    ctx.globalAlpha = 1;
    balloons = balloons.filter((b) => (b.y -= b.speed * step) > -b.r * 3);
    for (const b of balloons) drawBalloon(b, now);
    frame = parts.length || balloons.length ? requestAnimationFrame(tick) : 0;
  }

  /* Ballonger */
  const sway = (b, now) => b.x + Math.sin(now / 600 + b.phase) * 14;

  function drawBalloon(b, now) {
    const x = sway(b, now);
    ctx.strokeStyle = "#999"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x, b.y + b.r * 1.2); ctx.quadraticCurveTo(x - 10, b.y + b.r * 1.9, x + 4, b.y + b.r * 2.7); ctx.stroke();
    ctx.fillStyle = b.color;
    ctx.beginPath(); ctx.ellipse(x, b.y, b.r, b.r * 1.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x, b.y + b.r * 1.15); ctx.lineTo(x - 6, b.y + b.r * 1.36); ctx.lineTo(x + 6, b.y + b.r * 1.36); ctx.fill();
    ctx.fillStyle = "rgb(255 255 255 / .45)";
    ctx.beginPath(); ctx.ellipse(x - b.r * 0.38, b.y - b.r * 0.48, b.r * 0.16, b.r * 0.3, 0.6, 0, Math.PI * 2); ctx.fill();
  }

  function balloon() {
    const r = rand(30, 44);
    balloons.push({ x: rand(r, innerWidth - r), y: innerHeight + r, r, speed: calm.matches ? 1 : rand(1.4, 2.8), phase: rand(0, 7), color: pick() });
    run();
  }

  // Ballongfest: fyrtio ballonger som stiger en efter en.
  function party() {
    stop();
    for (let i = 0; i < 40; i++) timers.push(setTimeout(balloon, i * 400));
    fanfare(0);
    burst(innerWidth / 2, innerHeight * 0.4, 120, { speed: 16 });
  }

  // Smäller ballongen under fingret, om det finns någon.
  function pop(x, y) {
    const now = performance.now();
    for (let i = balloons.length - 1; i >= 0; i--) {
      const b = balloons[i];
      if (Math.hypot((x - sway(b, now)) / (b.r + 12), (y - b.y) / (b.r * 1.2 + 12)) > 1) continue;
      balloons.splice(i, 1);
      burst(x, y, 35, { speed: 10, color: b.color });
      noise(0, 0.12, 0.6); tone(600, 0, 0.12, "square", 0.15, 120);
      navigator.vibrate?.(40);
      return true;
    }
    return false;
  }

  // Fingret knuffar undan konfettin.
  function push(x, y) {
    for (const p of parts) {
      const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy);
      if (d > 90 || d < 1) continue;
      const force = (1 - d / 90) * 9;
      p.vx += (dx / d) * force; p.vy += (dy / d) * force - 1;
      p.life = Math.max(p.life, 90);
    }
  }

  /* Ljud */
  function unlock() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio ||= new Ctx();
    if (audio.state !== "running") audio.resume();
  }

  function tone(freq, at, length, type = "triangle", volume = 0.2, to) {
    if (!audio || muted) return;
    const t = audio.currentTime + at, osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(t); osc.stop(t + length + 0.05);
  }

  function noise(at, length, volume) {
    if (!audio || muted) return;
    const t = audio.currentTime + at, size = Math.ceil(audio.sampleRate * length);
    const buffer = audio.createBuffer(1, size, audio.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / size) ** 2;
    const source = audio.createBufferSource(), gain = audio.createGain();
    source.buffer = buffer; gain.gain.value = volume;
    source.connect(gain).connect(audio.destination); source.start(t);
  }

  function success() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.3));
    burst(innerWidth / 2, innerHeight * 0.55, 90, { speed: 15 });
    navigator.vibrate?.([80, 40, 160]);
  }

  function wrong() { tone(220, 0, 0.3, "sawtooth", 0.12, 110); navigator.vibrate?.(200); }

  const click = () => tone(1400, 0, 0.04, "square", 0.05);
  const solved = () => { [784, 988, 1319].forEach((f, i) => tone(f, i * 0.08, 0.25)); navigator.vibrate?.(120); };

  function firework() {
    const x = rand(0.15, 0.85) * innerWidth, y = rand(0.12, 0.45) * innerHeight;
    burst(x, y, 70, { speed: 9, spark: true, color: pick() });
    noise(0, 0.6, 0.35); tone(rand(70, 110), 0, 0.4, "sine", 0.3, 40);
  }

  function cannons() {
    burst(0, innerHeight, 110, { angle: -Math.PI / 3, spread: 0.8, speed: 26 });
    burst(innerWidth, innerHeight, 110, { angle: -2 * Math.PI / 3, spread: 0.8, speed: 26 });
    noise(0, 0.25, 0.4);
  }

  function fanfare(at) {
    const tune = [[523,0,.18],[523,.18,.18],[523,.36,.18],[659,.54,.5],[587,1.06,.18],[659,1.24,.18],[784,1.42,.9]];
    for (const [f, start, len] of tune) {
      tone(f, at + start, len, "square", 0.12); tone(f * 1.5, at + start, len, "triangle", 0.1); tone(f / 4, at + start, len, "sawtooth", 0.1);
      noise(at + start, 0.08, 0.2);
    }
  }

  function stop() { timers.forEach(clearTimeout); timers = []; parts = []; balloons = []; run(); }

  // Den stora finalen: ungefär femton sekunder kaos.
  function finale() {
    stop();
    const later = (ms, fn) => timers.push(setTimeout(fn, ms));
    fanfare(0); fanfare(3); fanfare(9);
    for (let ms = 0; ms <= 12000; ms += 1500) later(ms, cannons);
    for (let ms = 500; ms <= 15000; ms += 450) later(ms, firework);
    for (let ms = 0; ms <= 14000; ms += 700) later(ms, () => burst(rand(0, innerWidth), -10, 40, { angle: Math.PI / 2, spread: 1.6, speed: 6 }));
    navigator.vibrate?.([200, 100, 200, 100, 500]);
  }

  return { unlock, click, solved, success, wrong, finale, party, pop, push, burst, stop, setMuted: (value) => { muted = value; } };
})();
