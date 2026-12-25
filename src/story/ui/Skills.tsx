import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { skillGroups } from "@/data/skills";

const PRESS_MS = 170;

/** The skills as a keyboard: one row per group, with the group's name on the row's coloured key. */
export function Skills() {
  const board = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const e = board.current;
    if (!e) return;
    const stopper = new AbortController();
    const { signal } = stopper;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        e.classList.add("typed");
        seen.disconnect();
      },
      { threshold: 0.25 },
    );
    seen.observe(e);

    // Typing a letter presses every skill that starts with it.
    let onScreen = false;
    const watching = new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting));
    watching.observe(e);
    addEventListener(
      "keydown",
      (event) => {
        if (!onScreen || event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.key.length !== 1) return;
        const letter = event.key.toLowerCase();
        for (const key of e.querySelectorAll<HTMLElement>("[data-letter]")) {
          if (key.dataset.letter !== letter) continue;
          key.classList.add("down");
          setTimeout(() => key.classList.remove("down"), PRESS_MS);
        }
      },
      { signal },
    );
    return () => {
      stopper.abort();
      seen.disconnect();
      watching.disconnect();
    };
  }, []);

  return (
    <section className="sheet" id="skills">
      <h2>Skills &amp; Tools</h2>
      <p className="keyboard-hint" aria-hidden="true">
        Type a letter to press its keys.
      </p>
      <div className="keyboard" ref={board}>
        {skillGroups.map(({ title, skills }, row) => (
          <div key={title} className="row" style={{ "--row": row } as CSSProperties}>
            <h3 className="key accent">{title}</h3>
            <ul>
              {skills.map((skill, i) => (
                <li key={skill} className="key" data-letter={skill[0].toLowerCase()} style={{ "--i": i + 1 } as CSSProperties}>
                  {skill}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
