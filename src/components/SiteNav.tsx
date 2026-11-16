import { useEffect, useRef } from "react";
import { navigate } from "../hooks/useRoute";
import { RouteLink } from "./RouteLink";

/** How far (px) the page scrolls before the stacked name has fully faded out. */
const NAME_FADE_DISTANCE = 120;

/** Info page navigation: HOME on the left, the stacked name in the middle, CLOSE × (→ home) on the right. Escape also goes home. */
export function SiteNav({ fadeNameOnScroll = false }: { fadeNameOnScroll?: boolean } = {}) {
  const nameRef = useRef<HTMLParagraphElement>(null);

  /* Fade the stacked name out as soon as the visitor starts scrolling down; it returns at the top. */
  useEffect(() => {
    const name = nameRef.current;
    if (!fadeNameOnScroll || !name) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const o = Math.min(1, Math.max(0, 1 - window.scrollY / NAME_FADE_DISTANCE));
      name.style.opacity = String(o);
      name.style.pointerEvents = o < 0.05 ? "none" : "";
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(raf);
    };
  }, [fadeNameOnScroll]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && navigate("home");
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="header header--page">
      <RouteLink to="home" className="link header__page">
        Home
      </RouteLink>
      <p ref={nameRef} className="header__name">
        <RouteLink to="home" className="header__name-btn" aria-label="Jainam Bhavsar — home">
          <span>Jainam</span>
          <span>Bhavsar</span>
        </RouteLink>
      </p>
      <div className="header__right">
        <RouteLink to="home" className="link">
          Close <span className="header__x" aria-hidden="true">×</span>
        </RouteLink>
      </div>
    </header>
  );
}
