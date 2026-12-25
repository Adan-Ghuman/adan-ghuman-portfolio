import { languages } from "@/data/education";
import type { Experience } from "@/types";
import { stops } from "../stops";
import type { Stop } from "../stops";

function Job({ item }: { item: Experience }) {
  return (
    <>
      <div className="who">
        {item.logo && <img src={item.logo} alt="" width={46} height={46} loading="lazy" />}
        <p>
          <b>{item.company}</b>
          {item.type}
        </p>
      </div>
      <h3>{item.role}</h3>
      {item.note && <p className="note">{item.note}</p>}
      <p className="when">
        <span>
          {item.startDate} – {item.endDate}
        </span>
        <span>{item.duration}</span>
        <span>{item.location}</span>
      </p>
      <ul className="bullets">
        {item.bullets.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
      <ul className="tools" aria-label="Technologies">
        {item.skills.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </>
  );
}

function Study({ stop }: { stop: Extract<Stop, { kind: "study" }> }) {
  const { item, place } = stop;
  return (
    <>
      <div className="who">
        <p>
          <b>{item.school}</b>
          Education
        </p>
      </div>
      <h3>{item.degree}</h3>
      <p className="when">
        <span>{item.period}</span>
        <span>{place}</span>
      </p>
      {item.current && (
        <dl className="languages">
          {languages.map(({ name, level }) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{level}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}

export function Journey() {
  return (
    <section id="experience" aria-label="Experience and education">
      <ol className="stops">
        <li className="lead-in">
          <p>Professional Experience</p>
          <h2>From MERN intern to backend engineer on a fintech payments platform.</h2>
        </li>
        {stops.map((stop) => (
          <li key={stop.id} id={`stop-${stop.id}`} data-stop>
            <p className="city">{stop.city}</p>
            {stop.kind === "job" ? <Job item={stop.item} /> : <Study stop={stop} />}
          </li>
        ))}
      </ol>
    </section>
  );
}

/** The bar at the bottom of the screen that shows how far the journey has come. */
export function RouteBar() {
  return (
    <nav className="route-bar" aria-label="Journey stops" data-hud>
      <span className="date" data-date aria-hidden="true" />
      <div className="track" data-track>
        <ol>
          {stops.map((stop) => (
            <li key={stop.id}>
              <a href={`#stop-${stop.id}`} data-tick>
                {stop.city}
              </a>
            </li>
          ))}
        </ol>
        <svg className="vehicle" data-vehicle viewBox="0 0 44 28" aria-hidden="true">
          <path
            className="train"
            fillRule="evenodd"
            d="M2 6h27c6 0 11 6 13 12v3H2zM6 10v5h6v-5zm9 0v5h6v-5zm9 0v5h6v-5zM5 23h7v2H5zm12 0h7v2h-7zm12 0h7v2h-7z"
          />
          <path className="plane" d="M3 5h4l5 7h10L15 2h4l12 10h6c3 0 5 1.5 5 3s-2 3-5 3h-7L18 27h-4l6-9H9L3 14z" />
        </svg>
      </div>
      <span className="caption" data-caption aria-hidden="true" />
    </nav>
  );
}
