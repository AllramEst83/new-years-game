"use strict";

const $ = (id) => document.getElementById(id);
const treasures = HUNT.treasures;
const TOTAL = treasures.length;
const KEY = "skattjakt-v1";
// Kartpunkternas lägen i procent
const SPOTS = [[12, 70], [31, 30], [50, 68], [70, 30], [88, 62]];

/* ---------- Sparat läge ---------- */
const DEFAULTS = { started: false, found: 0, muted: false, theme: "dark" };
const state = { ...DEFAULTS };
try { Object.assign(state, JSON.parse(localStorage.getItem(KEY))); } catch {}
state.found = Math.max(0, Math.min(TOTAL, Number(state.found) || 0));
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };

let viewing = Math.min(state.found, TOTAL - 1); // vilken skatt som visas
let tab = 0;
let armed = 0; // tidsgräns för dubbeltryck på sista knappen

/* ---------- Ordkontroll ---------- */
// Å/Ä/Ö jämförs som A/O så att alla tangentbord duger.
const normalise = (text) => String(text).normalize("NFD").replace(/\p{M}/gu, "").toUpperCase().replace(/[^A-Z0-9]/g, "");

// Returnerar vilken skatt ordet öppnar, eller -1.
function match(word) {
  const typed = normalise(word);
  if (!typed) return -1;
  if (typed === normalise(HUNT.adultWord)) return state.found;
  return treasures.findIndex((t, i) => i >= state.found && t.words?.some((w) => normalise(w) === typed));
}

/* ---------- Vyer ---------- */
function show(screen) {
  for (const id of ["start", "hunt", "found", "settings", "finale"]) $(id).hidden = id !== screen;
  scrollTo(0, 0);
  if (screen === "hunt") drawMap();
}

function drawMap() {
  drawTerrain($("map"), $("terrain"), state.theme);
}

function renderMap() {
  const points = SPOTS.map(([x, y]) => `${x},${y}`).join(" ");
  $("route").innerHTML = `<polyline points="${points}"/>`;
  $("controls").replaceChildren(...treasures.map((treasure, i) => {
    const done = i < state.found, current = i === state.found;
    const button = el("button", {
      type: "button",
      className: `control${done ? " done" : ""}${current ? " current" : ""}`,
      textContent: i === TOTAL - 1 ? "★" : String(i + 1),
      disabled: !done && !current,
    });
    button.style.left = `${SPOTS[i][0]}%`;
    button.style.top = `${SPOTS[i][1]}%`;
    button.style.setProperty("--accent", treasure.color);
    button.setAttribute("aria-label", `${treasure.title}: ${done ? "hittad" : current ? "pågår" : "låst"}`);
    if (i === viewing) button.setAttribute("aria-current", "step");
    button.addEventListener("click", () => openTreasure(i));
    return button;
  }));
}

function selectTab(index, focus) {
  tab = index;
  const buttons = [...$("tabs").children];
  buttons.forEach((b, i) => {
    b.setAttribute("aria-selected", i === index);
    b.tabIndex = i === index ? 0 : -1;
  });
  if (focus) buttons[index].focus();
  $("panel").setAttribute("aria-labelledby", `tab-${index}`);
  renderClue(treasures[viewing].clues[index], $("panel"));
}

function openTreasure(index) {
  viewing = index;
  const treasure = treasures[index];
  const done = index < state.found, last = index === TOTAL - 1;
  $("hunt").style.setProperty("--accent", treasure.color);
  $("title").textContent = last ? "Sista gömman: skatten!" : `${treasure.title} av ${TOTAL - 1}`;
  $("tabs").replaceChildren(...treasure.clues.map((clue, i) => {
    const button = el("button", { type: "button", id: `tab-${i}`, textContent: clue.tab });
    button.setAttribute("role", "tab");
    button.setAttribute("aria-controls", "panel");
    button.addEventListener("click", () => selectTab(i));
    return button;
  }));
  $("answer").hidden = done || last;
  $("treasure").hidden = done || !last;
  $("back").hidden = !done || state.found >= TOTAL;
  $("message").textContent = done ? "Den här är redan hittad." : "";
  $("word").value = "";
  disarm();
  renderMap();
  selectTab(0);
}

function goHunt() {
  if (state.found >= TOTAL) return finish(false);
  openTreasure(state.found);
  show("hunt");
}

/* ---------- Händelser ---------- */
function foundWord(index, typed) {
  state.found = index + 1;
  save();
  $("found-title").textContent = `Ni hittade skatt ${index + 1}!`;
  $("found-word").textContent = typed;
  $("next").textContent = state.found === TOTAL - 1 ? "Till sista gömman" : "Nästa skatt";
  show("found");
  $("next").focus({ preventScroll: true });
  Effects.success();
}

const PARTY_TITLES = ["Ballongfest!", "Poppa loss!", "Ännu fler ballonger!"];
let parties = 0, popped = 0, swallowClick = false;

function finish(celebrate) {
  parties = popped = 0;
  $("finale-title").textContent = "Ni klarade det!";
  $("finale-text").textContent = "Skatten är er. Vänta in alla och dela godiset mellan alla sju!";
  $("finale-shout").textContent = "GOTT NYTT ÅR!";
  $("party").textContent = "Fira en gång till";
  show("finale");
  if (celebrate) Effects.finale();
}

function disarm() {
  clearTimeout(armed);
  armed = 0;
  $("treasure").textContent = "Vi hittade skatten!";
}

$("answer").addEventListener("submit", (event) => {
  event.preventDefault();
  Effects.unlock();
  const typed = $("word").value.trim();
  const index = match(typed);
  if (index >= 0) {
    $("word").blur();
    foundWord(index, typed.toUpperCase());
  } else {
    $("message").textContent = "Inte riktigt, försök igen!";
    const form = $("answer");
    form.classList.remove("shake");
    void form.offsetWidth; // starta om animationen
    form.classList.add("shake");
    Effects.wrong();
  }
});

$("treasure").addEventListener("click", () => {
  Effects.unlock();
  if (!armed) {
    $("treasure").textContent = "Säkert? Tryck en gång till!";
    armed = setTimeout(disarm, 4000);
    return;
  }
  disarm();
  state.found = TOTAL;
  save();
  finish(true);
});

$("tabs").addEventListener("keydown", (event) => {
  const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!move) return;
  const count = treasures[viewing].clues.length;
  selectTab((tab + move + count) % count, true);
});

$("begin").addEventListener("click", () => {
  Effects.unlock();
  state.started = true;
  save();
  goHunt();
});
$("next").addEventListener("click", goHunt);
$("back").addEventListener("click", goHunt);
$("party").addEventListener("click", () => {
  Effects.unlock();
  $("finale-title").textContent = PARTY_TITLES[parties++ % PARTY_TITLES.length];
  $("finale-text").textContent = "Tryck på ballongerna så smäller de. Dra med fingret i konfettin!";
  $("finale-shout").textContent = `POPPADE: ${popped}`;
  $("party").textContent = "Fler ballonger!";
  Effects.party();
});

// Lek med konfetti och ballonger på sista sidan.
addEventListener("pointerdown", (event) => {
  swallowClick = false;
  if ($("finale").hidden) return;
  Effects.unlock();
  const { clientX: x, clientY: y } = event;
  if (Effects.pop(x, y)) {
    swallowClick = true; // en ballong framför en knapp ska inte trycka på knappen
    $("finale-shout").textContent = `POPPADE: ${++popped}`;
  } else if (!event.target.closest("button")) {
    Effects.push(x, y);
    Effects.burst(x, y, 14, { speed: 8 });
  }
});
addEventListener("pointermove", (event) => {
  if (!$("finale").hidden) Effects.push(event.clientX, event.clientY);
});
addEventListener("click", (event) => {
  if (!swallowClick || !event.detail) return;
  swallowClick = false;
  event.stopPropagation();
  event.preventDefault();
}, true);

$("reset").addEventListener("click", () => {
  if (!confirm("Vill ni verkligen återställa appen? Allt börjar om från början.")) return;
  Object.assign(state, DEFAULTS);
  viewing = 0;
  try { localStorage.removeItem(KEY); } catch {}
  applySettings();
  Effects.stop();
  show("start");
});

// Inställningarna öppnas ovanpå den vy man var på, och stängs tillbaka dit.
let previous = "start";
$("gear").addEventListener("click", () => {
  if (!$("settings").hidden) return;
  previous = ["start", "hunt", "found", "finale"].find((id) => !$(id).hidden) || "start";
  Effects.stop();
  show("settings");
});
$("close").addEventListener("click", () => show(previous));

function applySettings() {
  const dark = state.theme !== "light";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]').content = dark ? "#0f1230" : "#fff8ee";
  $("theme").textContent = dark ? "☀️" : "🌙";
  $("theme").setAttribute("aria-label", dark ? "Byt till ljust tema" : "Byt till mörkt tema");
  $("sound").textContent = state.muted ? "🔇" : "🔊";
  $("sound").setAttribute("aria-label", state.muted ? "Sätt på ljudet" : "Stäng av ljudet");
  Effects.setMuted(state.muted);
}

$("theme").addEventListener("click", () => {
  state.theme = state.theme === "light" ? "dark" : "light";
  save(); applySettings();
  if (!$("hunt").hidden) drawMap();
});
$("sound").addEventListener("click", () => {
  state.muted = !state.muted;
  save(); applySettings(); Effects.unlock();
});

let resizeFrame;
new ResizeObserver(() => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(drawMap);
}).observe($("map"));

applySettings();
if (state.started) goHunt();
else show("start");

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js");
