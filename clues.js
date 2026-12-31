"use strict";
/* En byggfunktion per ledtrådstyp. Varje funktion får ledtråden och en tom behållare. */
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

const CLUE_TYPES = {
  text(clue, box) {
    addText(clue, box);
  },

  image(clue, box) {
    const img = el("img", { src: clue.src, alt: clue.alt || "Ledtrådsbild" });
    const button = el("button", { type: "button", className: "photo" }, img);
    button.setAttribute("aria-label", "Förstora bilden");
    button.addEventListener("click", () => {
      const dialog = el("dialog", { className: "lightbox" }, el("img", { src: clue.src, alt: img.alt }));
      dialog.addEventListener("click", () => dialog.close());
      dialog.addEventListener("close", () => dialog.remove());
      document.body.append(dialog);
      dialog.showModal();
    });
    img.addEventListener("error", () => missing(button));
    box.append(button);
    addText(clue, box);
  },

  video(clue, box) { media("video", clue, box); },
  audio(clue, box) { media("audio", clue, box); },

  // Snurra på kodhjulet tills meddelandet går att läsa.
  cipher(clue, box) {
    const size = ALPHABET.length;
    const rotate = (text, by) => [...text.toUpperCase()].map((ch) => {
      const i = ALPHABET.indexOf(ch);
      return i < 0 ? ch : ALPHABET[(i + by + size) % size];
    }).join("");
    const shift = clue.shift || 3;
    const secret = rotate(clue.text, shift);
    const out = el("p", { className: "cipher-text" });
    const wheel = codeWheel((turn, settled) => {
      setLetters(out, rotate(secret, -turn));
      out.classList.toggle("solved", turn === shift);
      if (settled && turn === shift) Effects.solved();
    });
    box.append(el("p", { textContent: "Hemlig kod! Snurra på hjulet tills du kan läsa." }), out, wheel);
  },

  // Tryck på bokstäverna i rätt ordning.
  scramble(clue, box) {
    const word = [...clue.word.toUpperCase()];
    const order = word.map((_, i) => i);
    do {
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
    } while (word.length > 1 && order.map((i) => word[i]).join("") === word.join(""));

    let done = 0;
    const answer = el("p", { className: "cipher-text" });
    const status = el("p", { className: "status", textContent: "Tryck på bokstäverna i rätt ordning." });
    status.setAttribute("role", "status");
    const draw = () => { setLetters(answer, word.map((ch, i) => (i < done ? ch : "_")).join("")); };
    const letters = order.map((i) => {
      const button = el("button", { type: "button", textContent: word[i] });
      button.addEventListener("click", () => {
        if (word[i] !== word[done]) {
          button.classList.remove("shake");
          void button.offsetWidth;
          button.classList.add("shake");
          return;
        }
        button.disabled = true;
        done++;
        draw();
        if (done === word.length) {
          answer.classList.add("solved");
          status.textContent = clue.reward || "Rätt!";
        }
      });
      return button;
    });
    box.append(status, answer, el("div", { className: "letters" }, ...letters));
    draw();
  },

  // Allt är svart tills man lyser med fingret.
  flashlight(clue, box) {
    const content = clue.src
      ? el("img", { src: clue.src, alt: clue.alt || "Gömd bild" })
      : el("p", { textContent: clue.text });
    const dark = el("div", { className: "dark" });
    const area = el("div", { className: "torch" }, content, dark);
    const move = (event) => {
      const rect = area.getBoundingClientRect();
      dark.style.setProperty("--x", `${event.clientX - rect.left}px`);
      dark.style.setProperty("--y", `${event.clientY - rect.top}px`);
    };
    area.addEventListener("pointerdown", move);
    area.addEventListener("pointermove", move);
    if (clue.src) content.addEventListener("error", () => missing(area));
    box.append(el("p", { textContent: "Det är kolmörkt! Dra med fingret för att lysa." }), area);
    if (clue.src) addText(clue, box);
  },
};

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ";

// Ett hjul med alfabetet som går att snurra med fingret eller piltangenterna.
function codeWheel(onTurn) {
  const size = ALPHABET.length, step = 360 / size;
  const ring = (radius, name) => [...ALPHABET].map((ch, i) =>
    `<text class="${name}" transform="rotate(${i * step}) translate(0 ${-radius})">${ch}</text>`).join("");
  const wheel = el("div", { className: "wheel", tabIndex: 0 });
  wheel.innerHTML = `<svg viewBox="-150 -150 300 300" aria-hidden="true">
    <g class="rotor"><circle class="inner" r="148"/>${ring(128, "inner-letter")}
      <circle class="hub" r="100"/>
      ${[0, 60, 120, 180, 240, 300].map((d) => `<circle class="grip" cx="0" cy="-74" r="12" transform="rotate(${d})"/>`).join("")}
    </g>
    <text class="count" y="2"></text>
  </svg>`;
  wheel.setAttribute("role", "slider");
  wheel.setAttribute("aria-label", "Kodhjulet");
  wheel.setAttribute("aria-valuemin", "0");
  wheel.setAttribute("aria-valuemax", String(size - 1));

  const rotor = wheel.querySelector(".rotor"), count = wheel.querySelector(".count");
  let angle = 0, turn = -1, frame = 0, held = null, lastAngle = 0, lastTime = 0, speed = 0;

  function draw(settled) {
    rotor.setAttribute("transform", `rotate(${angle})`);
    const next = ((Math.round(angle / step) % size) + size) % size;
    const changed = next !== turn;
    if (changed && turn >= 0) Effects.click();
    turn = next;
    count.textContent = turn;
    wheel.setAttribute("aria-valuenow", String(turn));
    if (changed || settled) onTurn(turn, settled);
  }
  function settle() {
    angle = Math.round(angle / step) * step;
    draw(true);
  }
  // Hjulet fortsätter snurra en stund efter en knuff.
  function coast(before) {
    frame = requestAnimationFrame((now) => {
      if (!wheel.isConnected) return;
      const passed = Math.max(0, Math.min(now - before, 40));
      angle += speed * passed;
      speed *= 0.994 ** passed;
      if (Math.abs(speed) < 0.02) return settle();
      draw();
      coast(now);
    });
  }
  const pointerAngle = (event) => {
    const r = wheel.getBoundingClientRect();
    return Math.atan2(event.clientY - r.top - r.height / 2, event.clientX - r.left - r.width / 2) * 180 / Math.PI;
  };

  wheel.addEventListener("pointerdown", (event) => {
    Effects.unlock();
    cancelAnimationFrame(frame);
    held = event.pointerId;
    wheel.setPointerCapture(held);
    lastAngle = pointerAngle(event); lastTime = event.timeStamp; speed = 0;
  });
  wheel.addEventListener("pointermove", (event) => {
    if (event.pointerId !== held) return;
    const now = pointerAngle(event);
    const moved = ((now - lastAngle + 540) % 360) - 180;
    speed = moved / Math.max(event.timeStamp - lastTime, 8);
    lastAngle = now; lastTime = event.timeStamp;
    angle += moved;
    draw();
  });
  const release = (event) => {
    if (event.pointerId !== held) return;
    held = null;
    speed = Math.max(-1, Math.min(1, speed));
    if (event.type === "pointerup" && event.timeStamp - lastTime < 80 && Math.abs(speed) > 0.15) coast(performance.now());
    else settle();
  };
  wheel.addEventListener("pointerup", release);
  wheel.addEventListener("pointercancel", release);
  wheel.addEventListener("keydown", (event) => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    cancelAnimationFrame(frame);
    angle += by * step;
    settle();
  });
  draw();
  return wheel;
}

// Varje bokstav får en lika bred plats, så att raderna inte bryts om när texten ändras.
function setLetters(node, text) {
  node.setAttribute("role", "img");
  node.setAttribute("aria-label", text);
  node.replaceChildren(...text.split(" ").flatMap((word, i) => [
    ...(i ? [" "] : []),
    el("span", { className: "word" }, ...[...word].map((ch) => el("span", { className: "letter", textContent: ch }))),
  ]));
}

function addText(clue, box) {
  if (clue.text) box.append(el("p", { className: "clue-text", textContent: clue.text }));
}

function missing(node) {
  node.replaceWith(el("p", { className: "missing", textContent: "Filen kunde inte laddas. Prova en annan flik." }));
}

function media(tag, clue, box) {
  const player = el(tag, { src: clue.src, controls: true, preload: "metadata" });
  player.setAttribute("playsinline", "");
  player.addEventListener("error", () => missing(player));
  box.append(player);
  addText(clue, box);
}

function renderClue(clue, box) {
  const render = CLUE_TYPES[clue.type];
  box.replaceChildren();
  if (render) render(clue, box);
  else box.append(el("p", { textContent: "Den här ledtråden kunde inte visas. Prova en annan flik." }));
}
