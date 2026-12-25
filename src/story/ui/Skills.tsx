import { useEffect, useRef } from "react";
import { skillGroups } from "@/data/skills";
import { clamp } from "../math";
import { TrainPath } from "./TrainPath";

/** Runs the trains: they follow the scroll, and come to the skill under the cursor. */
const runTrains = (board: HTMLElement, signal: AbortSignal) => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lines = [...board.querySelectorAll<HTMLElement>("[data-line]")].map((line) => ({
    line,
    stops: [...line.querySelectorAll<HTMLElement>("li")].map((e) => ({ e, at: 0 })),
    scrolled: 0,
    called: null as number | null,
  }));

  const place = ({ line, stops, scrolled, called }: (typeof lines)[number]) => {
    const p = called ?? scrolled;
    line.style.setProperty("--p", String(p));
    stops.forEach(({ e, at }) => e.classList.toggle("on", p >= at - 0.001));
  };

  const follow = () => {
    const box = board.getBoundingClientRect();
    if (box.top > innerHeight || box.bottom < 0) return;
    const whole = (innerHeight - box.top) / (innerHeight * 0.9);
    lines.forEach((l, i) => {
      // One after another where all lines are in view at once, otherwise each when it comes up.
      l.scrolled = calm
        ? 1
        : clamp(
            box.height < innerHeight
              ? (whole - i * 0.05) / 0.48
              : (innerHeight * 0.9 - l.line.getBoundingClientRect().top) / (innerHeight * 0.5),
          );
      place(l);
    });
  };

  const measure = () => {
    lines.forEach(({ stops }) => {
      const list = stops[0].e.parentElement;
      if (!list) return;
      const upright = stops.length > 1 && stops[0].e.offsetLeft === stops[1].e.offsetLeft;
      for (const stop of stops) stop.at = upright ? stop.e.offsetTop / list.offsetHeight : stop.e.offsetLeft / list.offsetWidth;
    });
    follow();
  };

  lines.forEach((l) =>
    l.stops.forEach((stop) => {
      const call = (at: number | null) => (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        l.called = at === null ? null : stop.at;
        place(l);
      };
      stop.e.addEventListener("pointerenter", call(0), { signal });
      stop.e.addEventListener("pointerleave", call(null), { signal });
    }),
  );
  addEventListener("scroll", follow, { passive: true, signal });
  const sizes = new ResizeObserver(measure);
  sizes.observe(board);
  signal.addEventListener("abort", () => sizes.disconnect());
};

/** The skills as a network map: one line per group, one stop per skill, in the style of the route bar. */
export function Skills() {
  const board = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stopper = new AbortController();
    if (board.current) runTrains(board.current, stopper.signal);
    return () => stopper.abort();
  }, []);

  return (
    <section className="sheet" id="skills">
      <h2>Skills &amp; Tools</h2>
      <div className="network" ref={board}>
        {skillGroups.map(({ title, skills }) => (
          <div key={title} className="line" data-line>
            <h3>{title}</h3>
            <div className="rail">
              <ul>
                {skills.map((skill) => (
                  <li key={skill}>{skill}</li>
                ))}
              </ul>
              <svg className="engine" viewBox="0 0 44 28" aria-hidden="true">
                <TrainPath />
              </svg>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
