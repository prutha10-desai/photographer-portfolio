import { useEffect, useState, type AnchorHTMLAttributes, type MouseEvent } from "react";

/**
 * Tiny client-side router — no extra dependency.
 * Pages are plain paths ("/", "/work"); the browser's back / forward buttons work.
 */
export const ROUTES = {
  home: "/",
  work: "/work",
  info: "/info",
} as const;

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

function currentPath(): string {
  let p = window.location.pathname;
  if (BASE && p.startsWith(BASE)) p = p.slice(BASE.length);
  return p.replace(/\/+$/, "") || "/";
}

export function navigate(to: string) {
  if (currentPath() === to) return;
  window.history.pushState(null, "", BASE + to);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

/** The current path; re-renders on navigation. */
export function usePath(): string {
  const [path, setPath] = useState(currentPath);
  useEffect(() => {
    const on = () => setPath(currentPath());
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, []);
  return path;
}

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { to: string };

/** A real <a> (so middle-click / "open in new tab" work) that navigates in place. */
export function Link({ to, onClick, ...rest }: LinkProps) {
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
  };
  return <a href={BASE + to} onClick={handle} {...rest} />;
}
