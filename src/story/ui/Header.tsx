import { useRef } from "react";
import { personal } from "@/data/personal";
import { LogoMark } from "./LogoMark";

const CV = "/Muhammad_Adan_Ghuman.pdf";
const links = ["About", "Experience", "Skills", "Projects", "Contact"].map((label) => ({ label, href: `#${label.toLowerCase()}` }));

export function Header() {
  const menu = useRef<HTMLDetailsElement>(null);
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
      <details ref={menu}>
        <summary>Menu</summary>
        <nav aria-label="Menu" onClick={() => menu.current?.removeAttribute("open")}>
          {links.map(({ label, href }) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
        </nav>
      </details>
    </header>
  );
}
