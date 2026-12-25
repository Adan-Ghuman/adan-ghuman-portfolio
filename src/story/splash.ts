import { greetings } from "./glyphs";
import { clamp, mix, range } from "./math";

/** When each greeting starts, in ms. The last entry is when the dots fly to the name. */
const STARTS = [0, 1200, 2350, 3500];
const TO_NAME = greetings.length;
const SEEN_KEY = "portfolio-intro-seen";

/** The dots wait for heavy work, but never longer than this, in ms. */
const LONGEST_WAIT = 2000;

export interface Splash {
  /** Draws the next frame. */
  draw: (dt: number) => void;
  /** Resolves once the dots stand still, so work that blocks the page is not seen as a stutter. */
  atRest: Promise<void>;
  /** Keeps the dots where they are until `work` is done. */
  waitFor: (work: Promise<unknown>) => void;
}

interface SplashParts {
  screen: HTMLElement;
  canvas: HTMLCanvasElement;
  label: HTMLElement;
  /** The squares of the name in the opening, where the dots land. */
  cells: Element[];
  signal: AbortSignal;
  /** The page may show itself now. */
  onOpen: () => void;
  /** The dots have landed and the real name takes over. */
  onLanded: () => void;
}

const seenBefore = () => {
  try {
    return sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
};

const remember = () => {
  try {
    sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    // Storage can be blocked (private mode); the intro then plays again next time.
  }
};

/** Plays once per visit, and never when it would be in the way. */
export const shouldPlaySplash = (calm: boolean) => !calm && !location.hash && scrollY < 50 && !seenBefore();

/**
 * One set of dots says hello in Urdu, English and German, then flies down and
 * becomes the name.
 */
export const createSplash = ({ screen, canvas, label, cells, signal, onOpen, onLanded }: SplashParts): Splash => {
  const g = canvas.getContext("2d");
  const words = greetings.map(({ language, word }) => ({
    language,
    ...word,
    dots: [...word.dots].sort((a, b) => a[0] - b[0] || a[1] - b[1]),
  }));
  const count = Math.max(cells.length, ...words.map((w) => w.dots.length));
  const chance = range(count).map(() => [Math.random(), Math.random(), Math.random()]);
  const pointer = { x: -999, y: -999 };
  let clock = 0;
  /** The first frames of a page are uneven; the dots start once two in a row were on time. */
  let steady = 0;
  let settling = 0;
  let waiting = false;
  let waited = 0;
  let rested = () => {};
  const atRest = new Promise<void>((done) => (rested = done));
  let opened = false;
  let finished = false;
  let home: number[][] = [];
  let homeScroll = 0;

  const open = () => {
    if (opened) return;
    opened = true;
    remember();
    onOpen();
    homeScroll = scrollY;
    home = cells
      .map((c) => c.getBoundingClientRect())
      .map((b) => [b.left + b.width / 2, b.top + b.height / 2, b.width])
      .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  };
  const skip = () => {
    clock = Math.max(clock, STARTS[TO_NAME]);
    steady = 2;
    waiting = false;
  };
  screen.addEventListener("click", skip, { signal });
  screen.addEventListener("wheel", skip, { passive: true, signal });
  screen.addEventListener("touchmove", skip, { passive: true, signal });
  screen.addEventListener("pointermove", (e) => Object.assign(pointer, { x: e.clientX, y: e.clientY }), { signal });
  addEventListener("keydown", (e) => !opened && e.key !== "Tab" && e.key !== "Shift" && skip(), { signal });

  /** Where dot `k` belongs in a phase: x, y and size. */
  const spot = (phase: number, k: number): number[] => {
    if (phase < 0) return [chance[k][0] * innerWidth, chance[k][1] * innerHeight, 3];
    if (phase === TO_NAME) {
      const [x, y, size] = home[Math.floor((k * home.length) / count)];
      return [x, y - scrollY + homeScroll, size];
    }
    const { columns, rows, dots } = words[phase];
    const size = Math.min((innerWidth * 0.8) / columns, (innerHeight * 0.36) / rows, 17);
    const [x, y] = dots[Math.floor((k * dots.length) / count)];
    return [innerWidth / 2 + (x - columns / 2 + 0.5) * size, innerHeight * 0.46 + (y - rows / 2 + 0.5) * size, size * 0.84];
  };

  const draw = (dt: number) => {
    if (finished || !g) return;
    if (steady < 2) {
      steady = dt < 25 ? steady + 1 : 0;
      settling += dt;
      if (settling > 500) steady = 2;
      return;
    }
    if (waiting && (waited += dt) > LONGEST_WAIT) waiting = false;
    // A late frame slows the dots down instead of making them jump.
    if (!waiting) clock += Math.min(dt, 34);
    const ratio = Math.min(devicePixelRatio, 2);
    const w = Math.round(innerWidth * ratio);
    const h = Math.round(innerHeight * ratio);
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, innerWidth, innerHeight);

    const phase = STARTS.filter((start) => clock >= start).length - 1;
    const landing = phase === TO_NAME;
    if (landing) open();
    const duration = landing ? 720 : 460;
    const stagger = landing ? 360 : 230;
    const since = clock - STARTS[phase];
    if (!landing && since > duration + stagger) rested();

    // The label changes only once most dots have reached the new word.
    const readable = !landing && since > (phase ? 280 : 420) && STARTS[phase + 1] - clock > 60;
    if (readable && label.textContent !== words[phase].language) label.textContent = words[phase].language;
    label.style.opacity = readable ? "1" : "0";

    for (let k = 0; k < count; k++) {
      const t = clamp((since - (chance[k][2] * 0.45 + (k / count) * 0.55) * stagger) / duration);
      const e = 1 - Math.pow(1 - t, 3);
      const a = spot(phase - 1, k);
      const b = spot(phase, k);
      let x = mix(a[0], b[0], e);
      let y = mix(a[1], b[1], e) - Math.sin(t * Math.PI) * (landing ? -30 : 26) * (chance[k][0] - 0.3);
      const size = mix(a[2], b[2], e);
      if (!landing) {
        // Dots step aside for the cursor.
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 110) {
          const push = ((110 - distance) * 0.45) / (distance || 1);
          x += dx * push;
          y += dy * push;
        }
      }
      g.fillStyle = t > 0 && t < 1 ? "#eaffc2" : "#c0ff40";
      g.globalAlpha = phase ? 1 : Math.min(1, t * 3);
      g.fillRect(x - size / 2, y - size / 2, size, size);
    }
    g.globalAlpha = 1;
    if (landing && since > duration + stagger + 40) {
      finished = true;
      onLanded();
      // Anything that was still waiting after a skipped intro starts now.
      rested();
    }
  };

  const waitFor = (work: Promise<unknown>) => {
    if (opened) return;
    waiting = true;
    const go = () => (waiting = false);
    work.then(go, go);
  };
  return { draw, atRest, waitFor };
};
