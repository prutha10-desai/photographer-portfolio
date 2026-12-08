"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { notePageView, writeEntered } from "@/lib/session";
import { INSTAGRAM_URL, MAIL_URL } from "@/lib/contact";

const LINKS = [
  { label: "Videos", href: "/videos" },
  { label: "Photography", href: "/photography" },
];

/**
 * Global navbar.
 * Desktop: VIDEOS · PHOTOGRAPHY on the left, INFO on the right.
 * Tablet / phone (≤ 1024px): the stacked name centred, and a two-line button on the
 * right that turns into an ✕ and opens a full-screen menu with the links stacked.
 * /videos and /photography use the light palette (styles/catpage.css), keep the
 * link groups down to 641px, and their menu adds INSTAGRAM and MAIL at the bottom.
 * The stacked name (a link home) shows only on the exhibition pages, because the home
 * hero already carries the big name. On /info it shows only on phones (≤ 640px, just
 * the menu button); wider screens use the info page's own Home / Close.
 */
export function SiteNav() {
  const pathname = usePathname();
  const onExhibition = pathname === "/videos" || pathname === "/photography";
  /** The light category pages: their menu button only shows ≤ 640px. */
  const light = onExhibition;
  const onInfo = pathname === "/info";
  const [open, setOpen] = useState(false);
  const burgerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => notePageView(), [pathname]);

  // a new page always arrives with the menu closed
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    html.classList.add("menu-open"); // locks page scroll (globals.css)
    // focus the first link once the menu is visible
    const t = window.setTimeout(() => menuRef.current?.querySelector<HTMLElement>("a, button")?.focus(), 60);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        burgerRef.current?.focus();
        return;
      }
      // keep Tab inside the menu and its ✕
      if (e.key !== "Tab" || !menuRef.current || !burgerRef.current) return;
      const items = [burgerRef.current, ...menuRef.current.querySelectorAll<HTMLElement>("a, button")];
      const i = items.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : i === items.length - 1 ? 0 : i + 1;
      e.preventDefault();
      items[next].focus();
    };
    // the menu only exists below 1024px (640px on the light pages): widening the window closes it
    const wide = window.matchMedia(light || onInfo ? "(min-width: 641px)" : "(min-width: 1025px)");
    const onWide = () => wide.matches && setOpen(false);

    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      window.clearTimeout(t);
      html.classList.remove("menu-open");
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open, light, onInfo]);

  const close = () => setOpen(false);
  // the light pages list Photography first in the menu
  const menuLinks = light ? [...LINKS].reverse() : LINKS;

  return (
    <>
      <header className={`nav ${light ? "nav--light" : ""} ${onInfo ? "nav--info" : ""} ${open ? "is-menu-open" : ""}`}>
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
              <Link
                href="/"
                aria-label="Jainam Bhavsar — home"
                onClick={() => {
                  close();
                  writeEntered(false);
                }}
              >
                <span>Jainam</span>
                <span>Bhavsar</span>
              </Link>
            </h1>
          )}
        </div>

        <div className="nav__right xs">
          <Link href="/info" className="link">
            Info
          </Link>
        </div>

        <button
          ref={burgerRef}
          type="button"
          className={`nav__burger ${open ? "is-open" : ""}`}
          aria-expanded={open}
          aria-controls="site-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          <span />
          <span />
        </button>
      </header>

      <div
        id="site-menu"
        ref={menuRef}
        className={`menu ${light ? "menu--light" : ""} ${onInfo ? "menu--info" : ""} ${open ? "is-open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        aria-hidden={!open}
        inert={!open}
      >
        <nav className="menu__links" aria-label="Main">
          {menuLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`menu__link ${pathname === l.href ? "is-current" : ""}`}
              aria-current={pathname === l.href ? "page" : undefined}
              onClick={close}
            >
              {l.label}
            </Link>
          ))}
          <Link
            href="/info"
            className={`menu__link ${onInfo ? "is-current" : ""}`}
            aria-current={onInfo ? "page" : undefined}
            onClick={close}
          >
            Info
          </Link>
          {/* like the name, going home shows the hero again */}
          <Link
            href="/"
            className={`menu__link ${pathname === "/" ? "is-current" : ""}`}
            aria-current={pathname === "/" ? "page" : undefined}
            onClick={() => {
              close();
              writeEntered(false);
            }}
          >
            Home
          </Link>
        </nav>
        {light ? (
          <div className="menu__social">
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" onClick={close}>
              Instagram
            </a>
            <a href={MAIL_URL} onClick={close}>
              Mail
            </a>
          </div>
        ) : (
          <span className="menu__dot" aria-hidden="true" />
        )}
      </div>
    </>
  );
}
