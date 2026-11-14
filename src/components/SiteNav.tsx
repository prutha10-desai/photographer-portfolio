import { useEffect } from "react";
import { Link, navigate, ROUTES } from "../router";

interface Props {
  /** Text on the left. Ignored when `homeLink` is set. */
  title?: string;
  /** Show a "Home" link on the left instead of the page name. */
  homeLink?: boolean;
  /** Show JAINAM BHAVSAR in the middle (default true). */
  showName?: boolean;
}

/**
 * Global navigation for inner pages: left label · name in the middle · CLOSE (→ home).
 * Escape also returns home.
 */
export function SiteNav({ title, homeLink = false, showName = true }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && navigate(ROUTES.home);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="header header--page">
      {homeLink ? (
        <Link to={ROUTES.home} className="link header__page">
          Home
        </Link>
      ) : (
        <p className="header__page">{title}</p>
      )}

      {showName ? (
        <h1 className="header__name">
          <Link to={ROUTES.home} className="header__name-btn" aria-label="Jainam Bhavsar — home">
            <span>Jainam</span>
            <span>Bhavsar</span>
          </Link>
        </h1>
      ) : (
        <span />
      )}

      <div className="header__right">
        <Link to={ROUTES.home} className="link">
          Close <span className="header__x" aria-hidden="true">×</span>
        </Link>
      </div>
    </header>
  );
}
