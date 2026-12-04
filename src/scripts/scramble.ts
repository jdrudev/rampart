// Glyph scramble: text dissolves through symbols into its target, character by character.
const GLYPHS = '!<>-_\\/[]{}=+*^?#01';

interface Timing {
  /** Latest frame a character may start scrambling on. */
  maxStart?: number;
  /** Shortest scramble per character, in frames. */
  minLength?: number;
  /** Random extra frames added to each character's scramble. */
  spread?: number;
  /** Show glyphs (not the old text) before a character starts. */
  fromNoise?: boolean;
}

const running = new WeakMap<HTMLElement, number>();
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const pick = (max: number) => Math.floor(Math.random() * max);

function glyph() {
  const span = document.createElement('span');
  span.className = `glyph g${1 + pick(5)}`;
  span.style.transform = `translateY(${((Math.random() - 0.5) * 0.16).toFixed(3)}em)`;
  span.textContent = GLYPHS[pick(GLYPHS.length)];
  return span;
}

/** Resolves once the text has settled, or straight away if motion is reduced or a newer scramble takes over. */
export function scrambleTo(el: HTMLElement, next: string, from = el.textContent ?? '', timing: Timing = {}): Promise<void> {
  const { maxStart = 10, minLength = 8, spread = 14, fromNoise = false } = timing;
  if (reduceMotion.matches) {
    el.textContent = next;
    return Promise.resolve();
  }
  // A newer scramble on the same element cancels this one.
  const token = (running.get(el) ?? 0) + 1;
  running.set(el, token);

  const steps = Array.from({ length: Math.max(from.length, next.length) }, (_, i) => {
    const start = pick(maxStart);
    return { from: from[i] ?? '', to: next[i] ?? '', start, end: start + minLength + pick(spread) };
  });
  let frame = 0;
  return new Promise((resolve) => {
    const tick = () => {
      if (running.get(el) !== token) return resolve();
      let settled = 0;
      el.replaceChildren(...steps.map(({ from, to, start, end }) => {
        if (frame >= end) { settled += 1; return to; }
        if (to === ' ' && (from === ' ' || fromNoise)) return ' ';
        if (frame < start && !fromNoise) return from;
        return glyph();
      }));
      frame += 1;
      if (settled < steps.length) requestAnimationFrame(tick);
      else { el.textContent = next; resolve(); }
    };
    tick();
  });
}

/** Decode an element's own text out of glyph noise. */
export function decode(el: HTMLElement): Promise<void> {
  const text = el.textContent ?? '';
  return scrambleTo(el, text, text, { maxStart: 18, minLength: 10, spread: 22, fromNoise: true });
}

/** Briefly scramble `target` inside each trigger when it's hovered or focused. */
export function scrambleOnHover(triggers: Iterable<HTMLElement>, target: string) {
  for (const trigger of triggers) {
    const el = trigger.querySelector<HTMLElement>(target);
    if (!el) continue;
    const text = el.textContent ?? '';
    const run = () => scrambleTo(el, text, text, { maxStart: 6, minLength: 4, spread: 10 });
    trigger.addEventListener('pointerenter', run);
    trigger.addEventListener('focus', run);
  }
}
