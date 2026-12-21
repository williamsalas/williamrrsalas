/** Text for the fish that shouldn't exist. */
const NOISE = "▓▒░█#%&@$?/<>[]=+*01";

/**
 * Replaces the letters after the first `readable` ones. The length and the
 * spaces stay, so the text keeps its place on the page.
 */
export function scramble(text: string, seed: number, readable = 0): string {
  return [...text]
    .map((letter, i) => {
      if (letter === " " || i < readable) return letter;
      return NOISE[(seed * 7 + i * 13 + ((seed * i) % 11)) % NOISE.length];
    })
    .join("");
}

/**
 * Shows broken text, while screen readers still get the real one. Calling it
 * again with the same text only changes what is shown.
 */
export function showScrambled(
  element: HTMLElement,
  text: string,
  seed: number,
  readable = 0,
) {
  const shown = scramble(text, seed, readable);
  const [broken, real] = element.children;
  if (real?.textContent === text) {
    if (broken.textContent !== shown) broken.textContent = shown;
    return;
  }
  const noise = document.createElement("span");
  noise.textContent = shown;
  noise.setAttribute("aria-hidden", "true");
  const truth = document.createElement("span");
  truth.textContent = text;
  truth.className = "visually-hidden";
  element.replaceChildren(noise, truth);
}

const SETTLE_STEP_MS = 70;

/** Lets broken text turn into the real one, letter by letter. */
export function settleText(element: HTMLElement, text: string) {
  // A moment of nothing but noise first
  let step = -8;
  showScrambled(element, text, 1);
  const timer = setInterval(() => {
    step += 1;
    if (step >= text.length || !element.isConnected) {
      clearInterval(timer);
      element.textContent = text;
    } else {
      showScrambled(element, text, step + 9, Math.max(0, step));
    }
  }, SETTLE_STEP_MS);
}
