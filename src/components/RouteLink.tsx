import type { AnchorHTMLAttributes, MouseEvent } from "react";
import { navigate, routeHref, type Route } from "../hooks/useRoute";

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { to: Route };

/** A real link (middle-click / new tab still work) that switches pages in place. */
export function RouteLink({ to, onClick, ...rest }: Props) {
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
  };
  return <a href={routeHref(to)} onClick={handle} {...rest} />;
}
