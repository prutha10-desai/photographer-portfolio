"use client";

import { useRef, type ReactNode } from "react";
import type { Category } from "@/lib/catalog";
import { BackToTop } from "@/components/exhibition/BackToTop";
import { CategoryLinks } from "./CategoryLinks";

const TOP_LINKS_ID = "cp-cats-top";

interface Props {
  /** "Photo categories" / "Video categories". */
  navLabel: string;
  categories: Category[];
  active: string;
  onSelect: (slug: string) => void;
  fading: boolean;
  /** The polite live line, e.g. "Wildlife, 8 photographs". */
  announce: string;
  /** A modal is open: the page is hidden from assistive tech and the arrow steps aside. */
  covered: boolean;
  children: ReactNode;
}

/**
 * The light layout shared by /photography and /videos: category links, the
 * media list (children) and the back-to-top arrow.
 */
export function CategoryShell({ navLabel, categories, active, onSelect, fading, announce, covered, children }: Props) {
  const sentinel = useRef<HTMLDivElement | null>(null);

  return (
    <div className="cat-page">
      {/* one viewport down: the back-to-top arrow shows once this has scrolled past */}
      <div ref={sentinel} className="cp-sentinel" aria-hidden="true" />

      <main aria-hidden={covered ? true : undefined}>
        <CategoryLinks
          id={TOP_LINKS_ID}
          label={navLabel}
          categories={categories}
          active={active}
          onSelect={onSelect}
        />

        <p className="sr-only" aria-live="polite">
          {announce}
        </p>

        <div className={`cp-list ${fading ? "is-fading" : ""}`}>{children}</div>
      </main>

      {/* the same signature + credit as Home's category index */}
      <footer className="xs qa__muted qa__credit cp-credit" aria-hidden={covered ? true : undefined}>
        <span className="qa__sign">Jainam Bhavsar · Photography &amp; Film</span>
        <span>© Made by Prutha Desai</span>
      </footer>

      <BackToTop
        variant="page"
        label="Back to top"
        hidden={covered}
        sentinel={sentinel}
        focusSelector={`#${TOP_LINKS_ID} button`}
      />
    </div>
  );
}
