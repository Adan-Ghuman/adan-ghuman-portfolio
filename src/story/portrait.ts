import { clamp, ease, range, smooth } from "./math";

const COLUMNS = 88;
const ROWS = 132;
/** Radius of the lens, as a share of the portrait's width. */
const LENS = 0.24;
/** How long the lens stays where a finger left it, in ms. */
const LENS_STAYS = 2500;

const layer = (width: number, height: number) => {
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  return { canvas, g: canvas.getContext("2d", { willReadFrequently: true }) };
};

/** The portrait as lime dots, with a lens that shows the real photo and follows the cursor. */
export const createPortrait = (canvas: HTMLCanvasElement, area: HTMLElement, src: string, start: Promise<void>, signal: AbortSignal) => {
  const g = canvas.getContext("2d");
  const photo = new Image();
  let dots: HTMLCanvasElement | null = null;
  let sharp: HTMLCanvasElement | null = null;
  let lensX = 0.52;
  let lensY = 0.2;
  let target: { x: number; y: number } | null = null;

  const build = () => {
    if (!photo.naturalWidth || !canvas.clientWidth) return;
    const ratio = Math.min(devicePixelRatio, 2);
    const w = Math.round(canvas.clientWidth * ratio);
    const h = Math.round(canvas.clientHeight * ratio);
    if (dots && canvas.width === w && canvas.height === h) return;
    canvas.width = w;
    canvas.height = h;

    const sample = layer(COLUMNS, ROWS);
    const dotted = layer(w, h);
    const real = layer(w, h);
    if (!sample.g || !dotted.g || !real.g) return;
    sample.g.drawImage(photo, 0, 0, COLUMNS, ROWS);
    const pixels = sample.g.getImageData(0, 0, COLUMNS, ROWS).data;

    // A dark silhouette first, so the city does not show through the dots.
    const d = dotted.g;
    d.drawImage(photo, 0, 0, w, h);
    d.globalCompositeOperation = "source-in";
    d.fillStyle = "#060a03";
    d.fillRect(0, 0, w, h);
    d.globalCompositeOperation = "source-over";
    const cell = w / COLUMNS;
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLUMNS; x++) {
        const i = (y * COLUMNS + x) * 4;
        if (pixels[i + 3] < 110) continue;
        const light = Math.pow((pixels[i] * 0.4 + pixels[i + 1] * 0.45 + pixels[i + 2] * 0.15) / 255, 0.75);
        d.fillStyle = `hsl(${84 - light * 4}, ${80 + light * 20}%, ${17 + light * 56}%)`;
        d.beginPath();
        d.arc((x + 0.5) * cell, ((y + 0.5) * h) / ROWS, cell * (0.17 + 0.33 * light), 0, 7);
        d.fill();
      }
    real.g.imageSmoothingQuality = "high";
    real.g.drawImage(photo, 0, 0, w, h);
    dots = dotted.canvas;
    sharp = real.canvas;
  };
  photo.addEventListener("load", build, { signal });
  start.then(() => (photo.src = src));

  area.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") return;
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      target = x < -0.12 || x > 1.12 ? null : { x, y: clamp((e.clientY - r.top) / r.height) };
    },
    { signal },
  );
  area.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && (target = null), { signal });

  // On touch screens a tap calls the lens and a sideways drag moves it. Vertical swipes still
  // scroll the page (touch-action in story.css), and the lens then goes back by itself.
  let letGo = 0;
  const touch = (e: PointerEvent) => {
    if (e.pointerType === "mouse") return;
    clearTimeout(letGo);
    const r = canvas.getBoundingClientRect();
    // The whole lens stays inside the picture, with its four marks.
    const edge = LENS * 1.09;
    const edgeY = (edge * r.width) / r.height;
    target = { x: clamp((e.clientX - r.left) / r.width, edge, 1 - edge), y: clamp((e.clientY - r.top) / r.height, edgeY, 1 - edgeY) };
  };
  const release = (delay: number) => (e: PointerEvent) => {
    if (e.pointerType === "mouse") return;
    clearTimeout(letGo);
    letGo = window.setTimeout(() => (target = null), delay);
  };
  canvas.addEventListener("pointerdown", touch, { signal });
  canvas.addEventListener("pointermove", touch, { signal });
  canvas.addEventListener("pointerup", release(LENS_STAYS), { signal });
  canvas.addEventListener("pointercancel", release(0), { signal });

  /** `shown` runs from 0 to 1 as the portrait is drawn in from the bottom up. */
  const draw = (time: number, shown: number) => {
    if (!g || !dots || !sharp) return;
    const { width: w, height: h } = canvas;
    g.clearRect(0, 0, w, h);
    const k = ease(shown);
    if (!k) return;
    const goal = target ?? { x: 0.5 + Math.sin(time * 0.6) * 0.035, y: 0.19 + Math.sin(time * 0.9) * 0.03 };
    lensX += (goal.x - lensX) * 0.09;
    lensY += (goal.y - lensY) * 0.09;

    const top = h * (1 - k);
    g.save();
    g.beginPath();
    g.rect(0, top, w, h);
    g.clip();
    g.drawImage(dots, 0, 0);
    g.restore();
    if (k < 1) {
      g.fillStyle = "#c0ff40";
      g.fillRect(0, top, w, 3);
    }

    const r = w * LENS * smooth(0.7, 1, shown);
    if (r < 2) return;
    const x = lensX * w;
    const y = lensY * h;
    g.save();
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.clip();
    g.fillStyle = "#0a0f06";
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
    g.drawImage(sharp, 0, 0);
    g.restore();
    g.strokeStyle = "#c0ff40";
    g.lineWidth = w / 260;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.stroke();
    g.beginPath();
    for (const a of range(4)) {
      const c = Math.cos((a * Math.PI) / 2 + 0.78);
      const s = Math.sin((a * Math.PI) / 2 + 0.78);
      g.moveTo(x + c * r, y + s * r);
      g.lineTo(x + c * r * 1.09, y + s * r * 1.09);
    }
    g.stroke();
  };

  return { draw, resize: build };
};
