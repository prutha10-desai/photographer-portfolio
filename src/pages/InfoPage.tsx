import { useEffect, type MouseEvent } from "react";
import { useSmoothScroll } from "../hooks/useSmoothScroll";
import { SiteNav } from "../components/SiteNav";
import { MediaImage } from "../components/MediaImage";
import JBMark from "../components/JBMark";

/**
 * ─────────────────────────────────────────────────────────────────────────
 *  ABOUT / CONTACT DETAILS — edit here.
 *  Portrait goes in public/media/info/portrait.jpg (portrait 4:5, ~1200×1500).
 * ─────────────────────────────────────────────────────────────────────────
 */
const INFO = {
  portrait: "/media/info/portrait.jpg",
  description:
    "Jainam Bhavsar is a creative photographer, graphic designer, and video editor with over 6 years of hands-on visual storytelling experience. Currently working full-time at Front Door Media Production in Gandhinagar, he specializes in wildlife, astrophotography, portrait, pre-wedding, and commercial product shoots. He handles the entire creative pipeline—from shoot planning, composition, and lighting to post-production using tools like Adobe Photoshop, Lightroom, and CapCut. In addition to photography, he designs brand assets including logos, posters, and merchandise. He combines technical precision with artistic flair to deliver impactful, high-quality visuals tailored to client needs.",
  name: "Jainam Bhavsar",
  tagline: "I was CREATED to CREATE.",
  email: "bhavsarjainam1310@gmail.com",
  /** Shown on the page. */
  phoneDisplay: "+91 80000 76049",
  /** Country code + number, digits only — used for the call and WhatsApp links. */
  phone: "918000076049",
  instagram: "thatboiiijnm",
};

const links = {
  mail: `mailto:${INFO.email}`,
  tel: `tel:+${INFO.phone}`,
  whatsapp: `https://wa.me/${INFO.phone}`,
  instagram: `https://www.instagram.com/${INFO.instagram}/`,
  gmail: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(INFO.email)}`,
};

/**
 * Phones: the mailto link opens the visitor's mail app.
 * Computers: open a Gmail compose window in a new tab instead (many have no mail app set up).
 */
function composeEmail(e: MouseEvent<HTMLAnchorElement>) {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (window.matchMedia("(pointer: coarse)").matches) return;
  e.preventDefault();
  window.open(links.gmail, "_blank", "noopener,noreferrer");
}

function Arrow() {
  return (
    <svg className="chat__arrow" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4 12 12 4M5.5 4H12v6.5" fill="none" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  );
}

export function InfoPage() {
  useSmoothScroll();

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "Info — Jainam Bhavsar";
  }, []);

  return (
    <div className="page about">
      <SiteNav fadeNameOnScroll />

      <main className="about__main">
        <div className="about__portrait">
          <MediaImage src={INFO.portrait} alt={`Portrait of ${INFO.name}`} seed="portrait" tone="#8B7B66" eager />
        </div>

        <p className="about__desc">{INFO.description}</p>

        {/* JB monogram — uses the text colour, so it switches with light/dark theme */}
        <JBMark className="about__mark" size={96} title="" />

        <h1 className="about__name">
          {INFO.name}
        </h1>

        <p className="about__tagline">“{INFO.tagline}”</p>

        <section className="about__contact" aria-label="Contact">
          <dl className="about__details">
            <div>
              <dt>Email</dt>
              <dd>
                <a href={links.mail} onClick={composeEmail}>
                  {INFO.email}
                </a>
              </dd>
            </div>
            <div>
              <dt>Instagram</dt>
              <dd>
                <a href={links.instagram} target="_blank" rel="noreferrer">
                  @{INFO.instagram}
                </a>
              </dd>
            </div>
            <div>
              <dt>Contact no.</dt>
              <dd>
                <a href={links.tel}>{INFO.phoneDisplay}</a>
              </dd>
            </div>
          </dl>

          <div className="chat">
            <p className="chat__title">Let’s chat</p>
            <a className="chat__box" href={links.whatsapp} target="_blank" rel="noreferrer">
              <span>
                <span className="chat__label">WhatsApp</span>
                <span className="chat__hint">Send a message</span>
              </span>
              <Arrow />
            </a>
            <a className="chat__box" href={links.mail} onClick={composeEmail}>
              <span>
                <span className="chat__label">Email</span>
                <span className="chat__hint">Write an email</span>
              </span>
              <Arrow />
            </a>
          </div>
        </section>
      </main>

      <footer className="about__footer">© Made by Prutha Desai +91 9510211654 </footer>
    </div>
  );
}
