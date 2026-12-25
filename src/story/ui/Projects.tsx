import { useRef, useState } from "react";
import type { TouchEvent } from "react";
import { projects } from "@/data/projects";
import type { Project } from "@/types";

const DETAILS = ["Overview", "Problem", "Approach", "Tradeoff", "Stack"] as const;
type Detail = (typeof DETAILS)[number];

function DetailText({ project, detail }: { project: Project; detail: Detail }) {
  if (detail === "Stack")
    return (
      <ul className="tools">
        {project.tech.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    );
  const text = { Overview: project.description, Problem: project.problem, Approach: project.approach, Tradeoff: project.tradeoff }[detail];
  return <p>{text}</p>;
}

function LiveLink({ project }: { project: Project }) {
  if (!project.link) return null;
  return (
    <a href={project.link} target="_blank" rel="noopener noreferrer" aria-label={`${project.title} live site`}>
      Live site ↗
    </a>
  );
}

/** The previews are all 3:2, and so is every frame they are shown in, so nothing is cut off. */
function Preview({ project, alt = "" }: { project: Project; alt?: string }) {
  return <img src={project.image} alt={alt} width={1200} height={800} loading="lazy" />;
}

/** How far a finger has to move across the screen to change the project, in pixels. */
const SWIPE = 45;

/** A console with one screen, and a cartridge for each project that plugs into it. */
export function Projects() {
  const [index, setIndex] = useState(0);
  const [detail, setDetail] = useState<Detail | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const project = projects[index];

  const insert = (i: number) => {
    setIndex((i + projects.length) % projects.length);
    setDetail(null);
  };
  const onTouchEnd = (e: TouchEvent) => {
    if (!touch.current) return;
    const dx = e.changedTouches[0].clientX - touch.current.x;
    const dy = e.changedTouches[0].clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy) * 1.5) insert(index + (dx < 0 ? 1 : -1));
  };

  return (
    <section className="sheet" id="projects">
      <h2>Featured Projects</h2>
      <p className="lead">Full-stack applications, with the problem, the approach and the tradeoffs behind each one.</p>
      <div className="deck">
        <div className="console">
          <div
            className="screen"
            key={`${project.id}-${detail}`}
            aria-live="polite"
            onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
            onTouchEnd={onTouchEnd}
          >
            {detail ? (
              <div className="reading" tabIndex={0} role="region" aria-label={`${project.title}: ${detail}`}>
                <h4>{detail}</h4>
                <DetailText project={project} detail={detail} />
              </div>
            ) : (
              <Preview project={project} alt={`${project.title} preview`} />
            )}
          </div>
          <p className="now-playing">
            <b>{project.title}</b>
            {project.subtitle}
          </p>
          <div className="controls">
            {[null, ...DETAILS].map((d) => (
              <button key={d ?? "Preview"} type="button" aria-pressed={d === detail} onClick={() => setDetail(d)}>
                {d ?? "Preview"}
              </button>
            ))}
            <LiveLink project={project} />
          </div>
        </div>
        <div className="cartridges">
          {projects.map((p, i) => (
            <button key={p.id} type="button" className="cartridge" aria-pressed={i === index} onClick={() => insert(i)}>
              <Preview project={p} />
              <span>
                <b>{p.title}</b>
                <small>{p.subtitle}</small>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
