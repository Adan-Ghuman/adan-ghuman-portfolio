import { links } from "./links";

/** Icons on a 9 x 9 grid of lights, like the lettering of the page. */
const ICONS: Record<string, string[]> = {
  About: ["...###...", "..#####..", "..#####..", "..#####..", "...###...", ".........", ".#######.", "#########", "#########"],
  Experience: ["#######..", "########.", "#..#..##.", "#..#..###", "#########", "#########", ".........", ".##..##..", ".##..##.."],
  Skills: ["#########", "#.......#", "#.#.#.#.#", "#.......#", "#.#.#.#.#", "#.......#", "#.#####.#", "#.......#", "#########"],
  Projects: ["#########", "#.......#", "#.......#", "#.......#", "#.......#", "#########", ".........", ".#.#.#.#.", ".#.#.#.#."],
  Contact: [".........", "#########", "##.....##", "#.#...#.#", "#..#.#..#", "#...#...#", "#.......#", "#########", "........."],
};

function LightIcon({ rows }: { rows: string[] }) {
  return (
    <svg viewBox="0 0 9 9" aria-hidden="true">
      {rows.flatMap((row, y) =>
        [...row].map((cell, x) => cell === "#" && <rect key={`${x}-${y}`} x={x + 0.06} y={y + 0.06} width="0.88" height="0.88" />),
      )}
    </svg>
  );
}

/** The menu on phones and small tablets, always within reach of the thumb. */
export function BottomBar() {
  return (
    <nav className="bottom-bar" aria-label="Main" data-nav data-bottom-bar>
      <div className="dock">
      {links.map(({ label, href }) => (
        <a key={href} href={href}>
          <LightIcon rows={ICONS[label]} />
          <span>{label}</span>
        </a>
      ))}
      </div>
    </nav>
  );
}
