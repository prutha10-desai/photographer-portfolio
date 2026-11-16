import type { ProjectType } from "../types/project";
import type { Theme } from "../hooks/useTheme";
import type { Route } from "../hooks/useRoute";
import { RouteLink } from "./RouteLink";

interface Props {
  /** Exhibition currently open (underlines its link). */
  current?: ProjectType;
  theme: Theme;
  onToggleTheme: () => void;
  /** When given, an INDEX link appears before INFO (exhibition pages). */
  onIndex?: () => void;
  indexOpen?: boolean;
}

const LINKS: { label: string; type: ProjectType; to: Route }[] = [
  { label: "Videos", type: "video", to: "videos" },
  { label: "Photography", type: "photography", to: "photography" },
];

/** Site header: VIDEOS · PHOTOGRAPHY, the stacked name (home), INDEX (exhibitions only), INFO and the theme dot. */
export function Header({ current, theme, onToggleTheme, onIndex, indexOpen }: Props) {
  return (
    <header className="header">
      <nav className="header__nav" aria-label="Work">
        {LINKS.map((l) => (
          <RouteLink
            key={l.to}
            to={l.to}
            className={`link ${current === l.type ? "is-current" : ""}`}
            aria-current={current === l.type ? "page" : undefined}
          >
            {l.label}
          </RouteLink>
        ))}
      </nav>

      <h1 className="header__name">
        <RouteLink to="home" className="header__name-btn" aria-label="Jainam Bhavsar — home">
          <span>Jainam</span>
          <span>Bhavsar</span>
        </RouteLink>
      </h1>

      <div className="header__right">
        {onIndex && (
          <button type="button" className="link" onClick={onIndex} aria-haspopup="dialog" aria-expanded={!!indexOpen}>
            Index
          </button>
        )}
        <RouteLink to="info" className="link">
          Info
        </RouteLink>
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
