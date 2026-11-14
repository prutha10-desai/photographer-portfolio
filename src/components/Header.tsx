import type { Theme } from "../hooks/useTheme";
import { Link, ROUTES } from "../router";

interface Props {
  theme: Theme;
  onToggleTheme: () => void;
}

/** Home page header. Videos and Photography both open the Videos & Photography page. */
export function Header({ theme, onToggleTheme }: Props) {
  return (
    <header className="header">
      <nav className="header__nav" aria-label="Work">
        <Link to={ROUTES.work} className="link">
          Videos
        </Link>
        <Link to={ROUTES.work} className="link">
          Photography
        </Link>
      </nav>

      <h1 className="header__name">
        <span className="header__name-btn" aria-label="Jainam Bhavsar">
          <span>Jainam</span>
          <span>Bhavsar</span>
        </span>
      </h1>

      <div className="header__right">
        <Link to={ROUTES.info} className="link">
          Info
        </Link>
        <button
          type="button"
          className="theme-dot"
          onClick={onToggleTheme}
          aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
          title={theme === "light" ? "Dark theme" : "Light theme"}
        />
      </div>
    </header>
  );
}
