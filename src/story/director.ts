import myPhoto from "@/assets/my_pic.webp";
import { clamp, ease, mix, smooth } from "./math";
import { createPortrait } from "./portrait";
import { SCENE, numberProgress } from "./scene";
import { createSplash, shouldPlaySplash } from "./splash";
import { stops } from "./stops";
import type { World } from "./world";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Scroll range in which a scene rests, on both sides of its number. */
const REST = 0.05;

const need = <T extends Element = HTMLElement>(selector: string) => {
  const e = document.querySelector<T>(selector);
  if (!e) throw new Error(`Story element ${selector} is missing`);
  return e;
};
const bounds = (e: Element) => {
  const r = e.getBoundingClientRect();
  return { top: r.top + scrollY, bottom: r.bottom + scrollY };
};

/**
 * Runs the page: turns scroll into a scene, feeds it to the 3D city and updates the
 * few elements that change every frame. React renders the content once and is not
 * involved after that, which keeps scrolling at full speed.
 */
export const startStory = () => {
  const stopper = new AbortController();
  const { signal } = stopper;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;

  const header = need("[data-header]");
  const main = need("main");
  const opening = need("#about");
  const total = need("#numbers");
  const contact = need("#contact");
  const canvas = need<HTMLCanvasElement>("[data-world]");
  const splashScreen = need("[data-splash]");
  const splashDots = need<HTMLCanvasElement>("[data-splash-dots]");
  const hud = need("[data-hud]");
  const track = need("[data-track]");
  const vehicle = need("[data-vehicle]");
  const caption = need("[data-caption]");
  const date = need("[data-date]");
  const cells = [...document.querySelectorAll<SVGRectElement>("[data-name] rect")];
  const panels = [...document.querySelectorAll<HTMLElement>("[data-stop]")];
  const ticks = [...document.querySelectorAll<HTMLElement>("[data-tick]")];
  const navLinks = [...document.querySelectorAll<HTMLAnchorElement>("[data-nav] a")];
  const sections = navLinks.map((a) => need(a.getAttribute("href") ?? "main"));
  const numbers = [...document.querySelectorAll<HTMLElement>("[data-number]")].map((e) => {
    const digits = e.querySelector<HTMLElement>("[data-digits]");
    const value = e.dataset.number ?? "";
    return { e, digits, value, amount: parseInt(value, 10), suffix: value.replace(/^\d+/, "") };
  });

  /* ---------- scroll to scene ---------- */

  let viewport = 1;
  /** For each scene, the scroll range in which it rests. */
  let rests: { from: number; to: number }[] = [];
  let storyEnd = 0;
  let journeyStart = 0;
  let wanted: number = SCENE.opening;
  let current: number = SCENE.opening;
  let progress = 0;
  let visible = true;
  let nameSpots: { cell: SVGRectElement; x: number; y: number; reach: number }[] = [];

  const seek = () => {
    const y = scrollY;
    let scene: number = SCENE.numbers + REST;
    for (let i = 0; i < rests.length; i++) {
      const { from, to } = rests[i];
      if (y < from) {
        const before = rests[i - 1].to;
        scene = i - 2 + REST + clamp((y - before) / (from - before)) * (1 - 2 * REST);
        break;
      }
      if (y <= to) {
        scene = i - 1 - REST + 2 * REST * clamp((y - from) / Math.max(1, to - from));
        break;
      }
    }
    const last = rests[rests.length - 1];
    progress = clamp((y - last.from) / (last.to - last.from));
    const atContact = y + viewport > bounds(contact).top;
    // The city is hidden behind the solid sections, so it is not drawn there.
    visible = y < storyEnd || atContact;
    wanted = atContact && y >= storyEnd ? SCENE.contact : clamp(scene, SCENE.opening, SCENE.numbers + REST);
    if (calm && wanted < SCENE.contact) wanted = Math.round(wanted);
  };

  let world: World | null = null;
  const portrait = createPortrait(need<HTMLCanvasElement>("[data-portrait]"), opening, myPhoto, signal);

  const numberList = need("[data-number]");
  const stage = need("[data-stage]");
  const footer = need("footer");
  let panelBounds: number[] = [];

  const measure = () => {
    viewport = innerHeight;
    const footerHeight = footer.offsetHeight;
    world?.resize({
      header: header.offsetHeight,
      routeBar: hud.offsetHeight,
      panelRight: panels[0].getBoundingClientRect().right,
      // The numbers are pinned to the bottom of the screen on phones.
      numbersTop: viewport - (bounds(numberList.parentElement ?? total).bottom - bounds(numberList).top),
      contactTop: viewport - footerHeight - stage.offsetHeight,
      contactBottom: viewport - footerHeight,
    });
    panelBounds = panels.map((p) => bounds(p).top);
    portrait.resize();
    const open = bounds(opening).bottom;
    const t = bounds(total);
    rests = [
      { from: 0, to: Math.max(0, open - viewport) + viewport * 0.2 },
      ...panels.map((p) => {
        const b = bounds(p);
        return { from: b.top - viewport * 0.7, to: b.bottom - viewport * 0.45 };
      }),
      { from: t.top - viewport * 0.05, to: t.bottom - viewport },
    ];
    storyEnd = t.bottom;
    journeyStart = open;
    nameSpots = cells.map((cell) => {
      const b = cell.getBoundingClientRect();
      return { cell, x: b.left + b.width / 2, y: b.top + b.height / 2 + scrollY, reach: (b.width * 2.6) ** 2 };
    });
    seek();
    current = wanted;
  };

  /* ---------- opening ---------- */

  let openedAt = Infinity;
  const reveal = () => root.classList.add("name-lit");
  let drawSplash: ((dt: number) => void) | null = null;
  if (shouldPlaySplash(calm)) {
    root.classList.add("intro");
    header.inert = main.inert = true;
    drawSplash = createSplash({
      screen: splashScreen,
      canvas: splashDots,
      label: need("[data-splash-label]"),
      cells,
      signal,
      onOpen: () => {
        openedAt = performance.now();
        root.classList.remove("intro");
        splashScreen.classList.add("gone");
        header.inert = main.inert = false;
      },
      onLanded: () => {
        reveal();
        splashDots.hidden = true;
        drawSplash = null;
      },
    });
  } else {
    openedAt = -Infinity;
    splashScreen.hidden = splashDots.hidden = true;
    reveal();
  }

  opening.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") return;
      for (const s of nameSpots) s.cell.classList.toggle("near", (s.x - e.clientX) ** 2 + (s.y - e.pageY) ** 2 < s.reach);
    },
    { signal },
  );
  opening.addEventListener("pointerleave", () => cells.forEach((c) => c.classList.remove("near")), { signal });

  /* ---------- every frame ---------- */

  const drawInterface = () => {
    const at = clamp(current, 0, SCENE.lastStop);
    const leg = Math.min(SCENE.lastStop - 1, Math.floor(at));
    const travelled = ease(clamp((at - leg - REST) / (1 - 2 * REST)));
    const month = Math.round(mix(stops[leg].month, stops[leg + 1].month, travelled));
    date.textContent = `${MONTHS[month % 12]} ${Math.floor(month / 12)}`;
    hud.classList.toggle("on", scrollY > journeyStart - viewport * 0.5 && current < 5.5 && current > -0.9);
    track.style.setProperty("--p", String(clamp((leg + travelled) / SCENE.lastStop)));
    vehicle.classList.toggle("flying", current > SCENE.lastStop - 1 + 0.06);

    const closest = Math.round(at);
    ticks.forEach((tick, i) => tick.classList.toggle("on", i === closest));
    const near = Math.abs(current - closest) < 0.32;
    if (near) caption.textContent = stops[closest].landmark;
    caption.style.opacity = near ? "1" : "0";

    total.style.setProperty("--shade", String(smooth(5.7, 5.95, current)));
    const arrived = current > 5.8;
    numbers.forEach(({ e, digits, value, amount, suffix }, i) => {
      // The first number starts as soon as the logo is in view, the others follow with the scroll.
      const poured = calm ? 1 : arrived ? numberProgress(i, progress) : 0;
      e.style.setProperty("--in", String(calm ? 1 : i === 0 ? smooth(5.8, 5.95, current) : clamp(poured * 6)));
      e.style.setProperty("--poured", String(poured));
      const text = poured >= 1 ? value : `${Math.round(amount * ease(poured))}${suffix && poured > 0.98 ? suffix : ""}`;
      if (digits && digits.textContent !== text) digits.textContent = text;
    });

    header.classList.toggle("solid", scrollY > viewport * 0.55);
    let section = 0;
    sections.forEach((s, i) => {
      if (s.getBoundingClientRect().top < viewport * 0.45) section = i;
    });
    navLinks.forEach((a, i) => a.classList.toggle("on", i === section));
  };

  let handle = 0;
  let last = performance.now();
  let worldReadyAt = Infinity;
  const loop = (now: number) => {
    handle = requestAnimationFrame(loop);
    const dt = Math.min(200, Math.max(0, now - last));
    last = now;
    drawSplash?.(dt);
    if (wanted >= 6.5 || current >= 6.5) current = wanted;
    else current += (wanted - current) * (1 - Math.exp(-dt / 170));

    if (world && visible) {
      const since = now - Math.max(openedAt, worldReadyAt);
      world.frame({
        time: now / 1000,
        scene: current,
        numbers: calm ? 1 : progress,
        intro: clamp((since - 100) / 2300),
        power: clamp(since * 0.11, 0, 460),
        panelTops: panelBounds.map((top) => top - scrollY),
      });
    }
    if (scrollY < viewport * 1.3) portrait.draw(now / 1000, clamp((now - openedAt - 300) / 1400));
    drawInterface();
  };

  // The browser can look for the linked section before React has drawn it, and the
  // fonts move it once more, so direct links are followed here, until the visitor scrolls.
  const linked = scrollY < 50 && location.hash ? document.getElementById(location.hash.slice(1)) : null;
  let landedAt = scrollY;
  const followLink = () => {
    if (!linked || Math.abs(scrollY - landedAt) > 2) return;
    linked.scrollIntoView({ behavior: "instant" });
    landedAt = scrollY;
  };

  followLink();
  measure();
  addEventListener("scroll", seek, { passive: true, signal });
  const sizes = new ResizeObserver(measure);
  sizes.observe(document.body);
  document.fonts.ready.then(() => {
    if (signal.aborted) return;
    followLink();
    measure();
  });
  handle = requestAnimationFrame(loop);

  // three.js is large, so it loads on its own while the splash plays.
  import("./world")
    .then(({ createWorld }) => createWorld(canvas, signal))
    .then((built) => {
      if (!built) return;
      world = built;
      worldReadyAt = calm ? -Infinity : performance.now();
      canvas.classList.add("ready");
      measure();
    })
    .catch((error: unknown) => {
      console.warn("The 3D city could not start; the page continues without it.", error);
      root.classList.add("no-world");
    });

  return () => {
    stopper.abort();
    cancelAnimationFrame(handle);
    sizes.disconnect();
    world?.dispose();
    root.classList.remove("intro", "name-lit", "no-world");
    header.inert = main.inert = false;
    splashScreen.hidden = splashDots.hidden = false;
    splashScreen.classList.remove("gone");
  };
};
