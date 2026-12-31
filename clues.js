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

  // Vrid på hjulet tills meddelandet går att läsa.
  cipher(clue, box) {
    const size = ALPHABET.length;
    const rotate = (text, by) => [...text.toUpperCase()].map((ch) => {
      const i = ALPHABET.indexOf(ch);
      return i < 0 ? ch : ALPHABET[(i + by + size) % size];
    }).join("");
    const shift = clue.shift || 3;
    const secret = rotate(clue.text, shift);
    let turn = 0;
    const out = el("p", { className: "cipher-text" });
    const count = el("span", { className: "count" });
    const draw = () => {
      out.textContent = rotate(secret, -turn);
      out.classList.toggle("solved", turn === shift);
      count.textContent = `Hjulet: ${turn}`;
    };
    const step = (by) => { turn = (turn + by + size) % size; draw(); };
    const less = el("button", { type: "button", textContent: "◀" });
    const more = el("button", { type: "button", textContent: "▶" });
    less.setAttribute("aria-label", "Vrid bakåt");
    more.setAttribute("aria-label", "Vrid framåt");
    less.addEventListener("click", () => step(-1));
    more.addEventListener("click", () => step(1));
    box.append(el("p", { textContent: "Hemlig kod! Vrid på hjulet tills du kan läsa." }), out,
      el("div", { className: "wheel" }, less, count, more));
    draw();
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
    const status = el("p", { textContent: "Tryck på bokstäverna i rätt ordning." });
    status.setAttribute("role", "status");
    const draw = () => { answer.textContent = word.map((ch, i) => (i < done ? ch : "_")).join(" "); };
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
    const lights = el("button", { type: "button", className: "plain", textContent: "Tänd taklampan" });
    lights.addEventListener("click", () => { dark.hidden = !dark.hidden; });
    box.append(el("p", { textContent: "Det är kolmörkt! Dra med fingret för att lysa." }), area, lights);
  },
};

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ";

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
