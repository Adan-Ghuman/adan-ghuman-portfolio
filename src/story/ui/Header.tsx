import { personal } from "@/data/personal";
import { links } from "./links";
import { LogoMark } from "./LogoMark";

const CV = "/Muhammad_Adan_Ghuman.pdf";

export function Header() {
  return (
    <header className="top" data-header>
      <a href="#about" className="home" aria-label={`${personal.name}, back to top`}>
        <LogoMark />
      </a>
      <nav aria-label="Main" data-nav>
        {links.map(({ label, href }) => (
          <a key={href} href={href}>
            {label}
          </a>
        ))}
      </nav>
      <a className="btn" href={CV} download>
        Download CV
      </a>
    </header>
  );
}
