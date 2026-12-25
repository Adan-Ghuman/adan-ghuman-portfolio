import { stats } from "@/data/stats";

/** Each number pours light into one of the three shapes of the logo; director.ts drives it. */
export function Numbers() {
  return (
    <section className="numbers" id="numbers" aria-label="In numbers">
      <ul data-numbers>
        {stats.map(({ value, label }) => (
          <li key={label} data-number={value}>
            <span className="sr-only">{value}</span>
            <b data-digits aria-hidden="true">
              {value}
            </b>
            <p>{label}</p>
            <i aria-hidden="true" />
          </li>
        ))}
      </ul>
    </section>
  );
}
