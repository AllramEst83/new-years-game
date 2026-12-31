"use strict";
/* En byggfunktion per ledtrådstyp. Varje funktion får ledtråden och en tom behållare. */
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

const CLUE_TYPES = {
  text(clue, box) {
    box.append(el("p", { className: "clue-text", textContent: clue.text }));
  },
};

function renderClue(clue, box) {
  const render = CLUE_TYPES[clue.type];
  box.replaceChildren();
  if (render) render(clue, box);
  else box.append(el("p", { textContent: "Den här ledtråden kunde inte visas. Prova en annan flik." }));
}
