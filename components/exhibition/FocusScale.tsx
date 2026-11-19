import type { RefObject } from "react";

const MARKS = ["∞", "10", "5", "3", "2", "1.5", "1 m"];

interface Props {
  /** From useRack: a full-width track moved with translateX, so the needle never triggers layout. */
  trackRef: RefObject<HTMLSpanElement | null>;
}

/** Lens-style focus-distance scale for Rack Focus: racks out to ∞ and back in with each pull. */
export function FocusScale({ trackRef }: Props) {
  return (
    <div className="focus-scale" aria-hidden="true">
      <div className="ticks">
        {MARKS.map((m) => (
          <span key={m}>{m}</span>
        ))}
      </div>
      <div className="rule" />
      <span ref={trackRef} className="focus-scale__track">
        <i className="needle" />
      </span>
    </div>
  );
}
