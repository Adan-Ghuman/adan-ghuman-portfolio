import { personal } from "@/data/personal";
import { ledWord } from "../glyphs";

const facts = [
  ["Role", "Full Stack Software Engineer"],
  ["Focus", "End-to-end products"],
  ["Stack", "TypeScript, React, Rails, Python"],
  ["Covers", "Frontend, backend, data, cloud"],
  ["Builds", "Web apps, mobile apps, APIs"],
  ["Studying", "MSc Quantum Science"],
  ["Principle", "Ship fast. Scale smart. Refactor intentionally."],
];

const lines = ["M. Adan", "Ghuman"].map((text) => ({ text, ...ledWord(text) }));

function LedName() {
  return (
    <span className="led-name" data-name aria-hidden="true">
      {lines.map(({ text, columns, rows, dots }) => (
        <svg key={text} viewBox={`0 0 ${columns * 10} ${rows * 10}`}>
          {dots.map(([x, y]) => (
            <rect key={`${x}-${y}`} x={x * 10 + 0.7} y={y * 10 + 0.7} width="8.6" height="8.6" rx="1" />
          ))}
        </svg>
      ))}
    </span>
  );
}

export function Opening() {
  return (
    <section className="opening" id="about">
      <canvas className="portrait" data-portrait role="img" aria-label={`Portrait of ${personal.name}`} />
      <h1>
        <small>Hi, I'm</small>{" "}
        <span className="sr-only">{personal.name}</span>
        <LedName />
      </h1>
      <div className="intro-card">
        <p>Full stack software engineer in Siegen, Germany. I build complete products, from interface to servers, data and deployment.</p>
        <div className="actions">
          <a className="btn filled" href="#projects">
            View My Work
          </a>
          <a className="btn" href="#contact">
            Contact Me
          </a>
        </div>
      </div>
      <dl className="facts">
        {facts.map(([term, detail]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
