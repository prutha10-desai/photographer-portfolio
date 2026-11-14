import { useEffect, useMemo } from "react";
import { work } from "../data/work";
import { useSmoothScroll } from "../hooks/useSmoothScroll";
import { SiteNav } from "../components/SiteNav";
import { WorkPiece } from "../components/WorkPiece";

/** Every video edit, reel and photograph, one after another in a single scroll. */
export function WorkPage() {
  const items = useMemo(() => work.filter((w) => !w.hidden), []);
  useSmoothScroll();

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "Videos & Photography — Jainam Bhavsar";
  }, []);

  return (
    <div className="page work">
      <SiteNav title="Videos & Photography" />

      <main>
        <p className="work__intro">Edits, reels and photographs.</p>

        {items.length === 0 ? (
          <p className="gallery__empty work__empty">Nothing here yet</p>
        ) : (
          <div className="work__list">
            {items.map((item, i) => (
              <WorkPiece key={item.id} item={item} index={i} />
            ))}
          </div>
        )}

        <div className="work__end">
          <button type="button" className="link" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            Back to top
          </button>
        </div>
      </main>
    </div>
  );
}
