"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Project } from "@/types/project";
import { readEntered, writeEntered } from "@/lib/session";
import { ContactSheetHero, type HeroHandle } from "./ContactSheetHero";
import { SalonWall, COLUMN, type SalonHandle } from "./SalonWall";
import { ProjectModal } from "./ProjectModal";

/**
 * Home. Holds the two scenes, the Contact Sheet hero and the Salon Wall, both
 * mounted all the time, and plays the "Depth Lift" between them with the Web
 * Animations API:
 *
 *   enter  the hero tips back and away upward while every frame rises from
 *          below in 3D and lands in its slot, bottom row first, then its
 *          picture light comes on.
 *   back   the mirror: the wall tips away downward and the hero pieces drop
 *          in from above, top first.
 *
 * Nothing here re-renders during the move; React only learns the result.
 */
type Mode = "hero" | "gallery";
/** What asked for the move. Wheel input gets an extra quiet period afterwards. */
export type Via = "wheel" | "other";

const EASE_IN_OUT = "cubic-bezier(.76,0,.24,1)";
const EASE_OUT = "cubic-bezier(.16,1,.3,1)";
const STILL = "(prefers-reduced-motion: reduce)";
/** Trackpad inertia keeps sending wheel events after a move; ignore them this long. */
const WHEEL_QUIET_MS = 600;
/** Frame entrance: first delay, stagger between frames, and the cap on the whole stagger. */
const FRAME_DELAY = 260;
const FRAME_STEP = 65;
const MAX_STAGGER = 700;

const noSubscription = () => () => {};

export function HomeStage({ projects }: { projects: Project[] }) {
  // a visitor who already entered during this session goes straight to the wall, with no animation
  const remembered = useSyncExternalStore(noSubscription, readEntered, () => false);
  const [moved, setMoved] = useState<Mode | null>(null);
  const mode: Mode = moved ?? (remembered ? "gallery" : "hero");

  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<Project | null>(null);

  const heroRef = useRef<HeroHandle | null>(null);
  const wallRef = useRef<SalonHandle | null>(null);
  const busyRef = useRef(false);
  const quietUntil = useRef(0);
  const anims = useRef<Animation[]>([]);

  // the boot script's flag hides the hero before React starts; drop it once the wall is really showing
  useEffect(() => {
    if (mode === "gallery" || !readEntered()) delete document.documentElement.dataset.entered;
  }, [mode]);

  // leaving the page mid-move: stop everything (the pending move then gives up quietly)
  useEffect(() => () => anims.current.forEach((a) => a.cancel()), []);

  const move = useCallback(async (dir: 1 | -1) => {
    const hero = heroRef.current;
    const wall = wallRef.current;
    const heroEl = hero?.root();
    const parts = wall?.parts();
    if (!hero || !wall || !heroEl || !parts) return;
    const wallEl = parts.root;

    busyRef.current = true;
    setBusy(true);
    writeEntered(dir === 1);

    const incoming = dir === 1 ? wallEl : heroEl;
    const outgoing = dir === 1 ? heroEl : wallEl;
    const created: Animation[] = [];
    anims.current = created;
    const play = (el: Element, kf: Keyframe[], o: KeyframeAnimationOptions) => {
      const a = el.animate(kf, { fill: "both", ...o });
      created.push(a);
      return a.finished;
    };
    const hinted: HTMLElement[] = [];
    const hint = (el: HTMLElement) => {
      el.style.willChange = "transform, opacity";
      hinted.push(el);
    };
    const still = window.matchMedia(STILL).matches;
    // small-viewport units, so the mobile address bar can't make the distance jump
    const vh = CSS.supports("height", "1svh") ? "svh" : "vh";
    const jobs: Promise<unknown>[] = [];

    // the incoming scene shows from the very first frame, on top during the move
    incoming.dataset.hidden = "false";
    incoming.style.zIndex = "2";

    if (still) {
      // reduced motion: a plain crossfade, lights already on
      jobs.push(play(outgoing, [{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: "ease" }));
      jobs.push(play(incoming, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: "ease" }));
    } else if (dir === 1) {
      // 1 · the hero tips back and away into the dark, upward
      heroEl.style.transformOrigin = "50% 0%";
      hint(heroEl);
      jobs.push(
        play(
          heroEl,
          [
            { transform: "none", opacity: 1 },
            { transform: `translateY(-22${vh}) translateZ(-460px) rotateX(26deg)`, opacity: 0 },
          ],
          { duration: 1200, easing: EASE_IN_OUT },
        ),
      );

      // 2 · the wall (and its shading) fades up behind the frames
      parts.layers.forEach((el) =>
        jobs.push(play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 800, delay: 350, easing: "ease" })),
      );

      // 3 · the frames on screen rise from below, bottom row first, rippling left → right
      parts.scroller.scrollTop = 0;
      const column = window.matchMedia(COLUMN).matches;
      const view = window.innerHeight;
      const frames = parts.slots
        .map((slot) => ({
          slot,
          inner: slot.querySelector<HTMLElement>(".salon-slot__in"),
          light: slot.querySelector<HTMLElement>(".light"),
          rect: slot.getBoundingClientRect(),
          order: Number(slot.dataset.order) || 0,
        }))
        .filter((f) => f.inner && f.rect.top < view && f.rect.bottom > 0)
        .sort((a, b) => (column ? b.rect.top - a.rect.top : b.order - a.order));

      // the vanishing point sits in the middle of the screen, wherever the wall starts
      const box = parts.wall.getBoundingClientRect();
      parts.wall.style.perspectiveOrigin = `${window.innerWidth / 2 - box.left}px ${view / 2 - box.top}px`;

      const step = frames.length > 1 ? Math.min(FRAME_STEP, MAX_STAGGER / (frames.length - 1)) : 0;
      frames.forEach(({ slot, inner, light }, i) => {
        if (!inner) return;
        // in the column, these have landed: the scroll hang-in must not replay on them
        slot.classList.add("is-in", "is-landed");
        hint(inner);
        const delay = FRAME_DELAY + i * step;
        jobs.push(
          play(
            inner,
            [
              { transform: `translateY(62${vh}) rotateX(-38deg) translateZ(-160px)`, opacity: 0 },
              { opacity: 1, offset: 0.3 },
              { transform: "none", opacity: 1 },
            ],
            { duration: 1300, delay, easing: EASE_OUT },
          ),
        );
        // 4 · its picture light switches on once it has settled
        if (light) {
          jobs.push(play(light, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: delay + 850, easing: "ease" }));
        }
      });

      // 5 · the bottom bar
      if (parts.bar) {
        jobs.push(
          play(
            parts.bar,
            [
              { opacity: 0, transform: "translateY(20px)" },
              { opacity: 1, transform: "none" },
            ],
            { duration: 800, delay: 610, easing: EASE_OUT },
          ),
        );
      }
    } else {
      // 1 · the wall tips away downward
      wallEl.style.transformOrigin = "50% 100%";
      hint(wallEl);
      jobs.push(
        play(
          wallEl,
          [
            { transform: "none", opacity: 1 },
            { transform: `translateY(22${vh}) translateZ(-460px) rotateX(-26deg)`, opacity: 0 },
          ],
          { duration: 1200, easing: EASE_IN_OUT },
        ),
      );
      // 2 · the hero pieces drop in from above, top first
      hero.pieces().forEach((el, i) => {
        hint(el);
        jobs.push(
          play(
            el,
            [
              { transform: `translateY(-40${vh})`, opacity: 0 },
              { transform: "none", opacity: 1 },
            ],
            { duration: 1200, delay: 260 + i * 70, easing: EASE_OUT },
          ),
        );
      });
    }

    try {
      await Promise.all(jobs);
    } catch {
      return; // cancelled: the page is going away
    }

    // swap the scenes for good, then let go of every animation made here (never the CSS ones),
    // so hover, parallax and the strip slide own their transforms again
    outgoing.dataset.hidden = "true";
    outgoing.inert = true;
    incoming.inert = false;
    created.forEach((a) => a.cancel());
    anims.current = [];
    for (const el of [heroEl, wallEl]) {
      el.style.transform = "";
      el.style.transformOrigin = "";
      el.style.zIndex = "";
    }
    parts.wall.style.perspectiveOrigin = "";
    hinted.forEach((el) => (el.style.willChange = ""));

    quietUntil.current = performance.now() + WHEEL_QUIET_MS;
    busyRef.current = false;
    setBusy(false);
    setMoved(dir === 1 ? "gallery" : "hero");
    if (dir === 1) wall.focusFirst();
    else hero.focusEnter();
  }, []);

  const allowed = (via: Via) =>
    !busyRef.current && !open && !(via === "wheel" && performance.now() < quietUntil.current);

  const enter = (via: Via = "other") => {
    if (mode === "hero" && allowed(via)) void move(1);
  };
  const back = (via: Via = "other") => {
    if (mode === "gallery" && allowed(via)) void move(-1);
  };

  const closeProject = useCallback(() => setOpen(null), []);

  return (
    <>
      <main className="app home stage" data-busy={busy || undefined} aria-hidden={open ? true : undefined}>
        <ContactSheetHero
          ref={heroRef}
          projects={projects}
          hidden={mode !== "hero"}
          active={mode === "hero" && !busy && !open}
          onEnter={enter}
        />
        <SalonWall
          ref={wallRef}
          projects={projects}
          hidden={mode !== "gallery"}
          enabled={mode === "gallery" && !busy && !open}
          busy={busy}
          onOpen={setOpen}
          onBack={back}
        />
      </main>

      <ProjectModal project={open} onClose={closeProject} />
    </>
  );
}
