"use client";

import { ALL, type Category } from "@/lib/catalog";

interface Props {
  label: string;
  categories: Category[];
  active: string;
  onSelect: (slug: string) => void;
  id?: string;
}

/** ALL plus one button per category in one row (scrolls sideways when it doesn't fit); the active one is underlined and aria-pressed. */
export function CategoryLinks({ label, categories, active, onSelect, id }: Props) {
  const items: Category[] = [{ slug: ALL, label: "All" }, ...categories];
  return (
    <nav className="cp-cats cp-cats--top" aria-label={label} id={id}>
      <div className="cp-cats__row">
        {items.map((c) => (
          <button
            key={c.slug}
            type="button"
            className="cp-cat"
            aria-pressed={active === c.slug}
            onClick={() => onSelect(c.slug)}
          >
            {c.label}
          </button>
        ))}
      </div>
    </nav>
  );
}
