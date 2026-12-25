import { personal, socialLinks } from "@/data/personal";
import { FaGithub, FaLinkedinIn } from "react-icons/fa6";
import { LogoMark } from "./LogoMark";

const LOGOS: Record<string, typeof FaGithub> = { GitHub: FaGithub, LinkedIn: FaLinkedinIn };

export function Contact() {
  return (
    <section className="contact" id="contact">
      <h2>
        <span>Let's build</span> <span>something</span> <span>great together</span>
      </h2>
      <p className="lead">
        Based in Siegen and looking for full stack software engineering opportunities in Germany. If you have something worth building, let's talk.
      </p>
      <div className="actions">
        <b>{personal.email}</b>
        <a className="btn filled" href={`mailto:${personal.email}`}>
          Email Me
        </a>
        {socialLinks.map(({ label, url }) => {
          const Logo = LOGOS[label];
          return (
            <a key={label} className="btn logo" href={url} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
              <Logo aria-hidden="true" />
            </a>
          );
        })}
      </div>
      {/* Phones keep this space free for the city. */}
      <div className="stage" data-stage aria-hidden="true" />
    </section>
  );
}

export function Footer() {
  return (
    <footer className="bottom">
      <div>
        <LogoMark />
        <p>
          {personal.name}
          <small>{personal.hero.role}</small>
        </p>
      </div>
      <p>
        © {new Date().getFullYear()} {personal.name}. All rights reserved.
      </p>
    </footer>
  );
}
