"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { INDEX_EVENT, notePageView, writeEntered } from "@/lib/session";

const LINKS = [
  { label: "Videos", href: "/videos" },
  { label: "Photography", href: "/photography" },
];

/**
 * Global navbar: VIDEOS · PHOTOGRAPHY on the left, INFO on the right.
 * The stacked name (a link home) shows only on the exhibition pages, because
 * the home hero already carries the big name. Hidden on /info, which has its own Close.
 */
export function SiteNav() {
  const pathname = usePathname();
  const onExhibition = pathname === "/videos" || pathname === "/photography";

  useEffect(() => notePageView(), [pathname]);

  if (pathname === "/info") return null;

  return (
    <header className="nav">
      <nav className="nav__left xs" aria-label="Work">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`link ${pathname === l.href ? "is-current" : ""}`}
            aria-current={pathname === l.href ? "page" : undefined}
          >
            {l.label}
          </Link>
        ))}
      </nav>

      <div className="nav__mid">
        {onExhibition && (
          // keyed so the name fades in again on each exhibition
          <h1 className="nav__name" key={pathname}>
            {/* going home from the name shows the hero again */}
            <Link href="/" aria-label="Jainam Bhavsar — home" onClick={() => writeEntered(false)}>
              <span>Jainam</span>
              <span>Bhavsar</span>
            </Link>
          </h1>
        )}
      </div>

      <div className="nav__right xs">
        {onExhibition && (
          <button
            type="button"
            className="link"
            aria-haspopup="dialog"
            onClick={() => window.dispatchEvent(new Event(INDEX_EVENT))}
          >
            Index
          </button>
        )}
        <Link href="/info" className="link">
          Info
        </Link>
      </div>
    </header>
  );
}
