import { useEffect, useState } from "react";

/**
 * Tiny hash router — no library.
 *   /               → home (horizontal gallery)
 *   /#videos        → Videos exhibition
 *   /#photography   → Photography exhibition
 *   /#info          → Info page
 * Works on any static host; back / forward and direct links work.
 */
export type Route = "home" | "videos" | "photography" | "info";

const PAGES: Route[] = ["videos", "photography", "info"];
const HOME_URL = import.meta.env.BASE_URL;
const EVENT = "routechange";

export function readRoute(): Route {
  const h = window.location.hash.replace(/^#\/?/, "").toLowerCase();
  return (PAGES as string[]).includes(h) ? (h as Route) : "home";
}

export function routeHref(route: Route): string {
  return route === "home" ? HOME_URL : `#${route}`;
}

export function navigate(route: Route) {
  if (readRoute() === route) return;
  window.history.pushState(null, "", route === "home" ? HOME_URL + window.location.search : `#${route}`);
  window.dispatchEvent(new Event(EVENT));
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(readRoute);
  useEffect(() => {
    const on = () => setRoute(readRoute());
    window.addEventListener("hashchange", on);
    window.addEventListener("popstate", on);
    window.addEventListener(EVENT, on);
    return () => {
      window.removeEventListener("hashchange", on);
      window.removeEventListener("popstate", on);
      window.removeEventListener(EVENT, on);
    };
  }, []);
  return route;
}
