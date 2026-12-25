import { personal, socialLinks } from "@/data/personal";
import { LogoMark } from "./LogoMark";

export function Contact() {
  return (
    <section className="contact" id="contact">
      <h2>
        <span>Let's build</span> <span>something</span> <span>great together</span>
      </h2>
      <p className="lead">
        Based in Siegen and looking for software engineering opportunities in Germany. If you have something worth building, let's talk.
      </p>
      <div className="actions">
        <b>{personal.email}</b>
        <a className="btn filled" href={`mailto:${personal.email}`}>
          Email Me
        </a>
        {socialLinks.map(({ label, url }) => (
          <a key={label} className="btn" href={url} target="_blank" rel="noopener noreferrer">
            {label}
          </a>
        ))}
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
