"use client";

import type { RefObject } from "react";

export interface RailMark {
  /** Short label on the rail: "In", "01" … "Out". */
  label: string;
  /** Spoken name, used as "Go to {title}". */
  title: string;
}

interface Props {
  marks: RailMark[];
  current: number;
  onSelect: (i: number) => void;
  /** From useReel: each mark is measured once (on mount and resize). */
  markRef: (i: number) => (el: HTMLElement | null) => void;
  /** From useReel: the playhead dot, moved every frame with the reel. */
  dotRef: RefObject<HTMLSpanElement | null>;
}

/** Vertical position marker for the Film Reel, on the right edge. */
export function ReelRail({ marks, current, onSelect, markRef, dotRef }: Props) {
  return (
    <nav className="reel-rail" aria-label="Reel position">
      {marks.map((m, i) => (
        <button
          key={i}
          ref={markRef(i)}
          type="button"
          className={`reel-rail__mark ${i === current ? "is-current" : ""}`}
          aria-label={`Go to ${m.title}`}
          aria-current={i === current ? "true" : undefined}
          onClick={() => onSelect(i)}
        >
          <span className="reel-rail__label" aria-hidden="true">
            {m.label}
          </span>
          <span className="reel-rail__line" aria-hidden="true" />
        </button>
      ))}
      <span ref={dotRef} className="reel-rail__dot" aria-hidden="true" />
    </nav>
  );
}
