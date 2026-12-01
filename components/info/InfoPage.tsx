"use client";

import { useCallback, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import JBMark from "@/components/JBMark";
import { info } from "@/data/info";
import { cameFromInside } from "@/lib/session";
import { Darkroom } from "./Darkroom";
import { WhatsAppLink } from "./WhatsAppLink";

/**
 * Info page: a scrolling column (mark → portrait → bio → name → quote →
 * contact → footer) over the fixed Darkroom background. Scroll effects are
 * written to CSS variables from a rAF, so nothing re-renders after mount.
 */
export function InfoPage() {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const portraitRef = useRef<HTMLImageElement | null>(null);
  const layerRef = useRef<HTMLDivElement | null>(null);
  const nameRef = useRef<HTMLHeadingElement | null>(null);

  /** Back to where the visitor came from; home when they landed here directly. */
  const close = useCallback(() => {
    if (cameFromInside()) router.back();
    else router.push("/");
  }, [router]);

  // Escape closes the page, like the Close link.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  // Scroll: nav gradient, hint, and the polaroids dimming once the portrait has gone.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let raf = 0;
    const paint = () => {
      raf = 0;
      const y = window.scrollY;
      const vh = window.innerHeight;
      root.style.setProperty("--nav-a", Math.min(1, y / 200).toFixed(3));
      root.classList.toggle("is-scrolled", y > 40);
      const bottom = portraitRef.current?.getBoundingClientRect().bottom ?? vh;
      const t = Math.min(1, Math.max(0, (0.55 * vh - bottom) / (0.35 * vh)));
      layerRef.current?.style.setProperty("--dim", (1 - 0.7 * t).toFixed(3));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Everything below the bio rises in as it enters the viewport (once).
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      },
      { threshold: 0.12 },
    );
    root.querySelectorAll(".info-reveal").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Fit the big name on one line: shrink in 4% steps until it fits (not when stacked).
  useEffect(() => {
    const el = nameRef.current;
    if (!el) return;
    const stacked = window.matchMedia("(max-width: 760px)");
    // Reduced motion gives every property a 0.01ms transition (globals.css), so the words would
    // still report their old size while being measured and the name would shrink to nothing.
    el.querySelectorAll("span").forEach((s) => s.style.setProperty("transition", "none", "important"));
    let raf = 0;
    // scrollWidth never drops below clientWidth, so measure the text itself (+ its left padding)
    const range = document.createRange();
    const textWidth = () => {
      range.selectNodeContents(el);
      return range.getBoundingClientRect().width + parseFloat(getComputedStyle(el).paddingLeft);
    };
    const fit = () => {
      el.style.fontSize = "";
      if (stacked.matches) return;
      let size = parseFloat(getComputedStyle(el).fontSize);
      for (let i = 0; i < 60 && textWidth() > el.clientWidth - 8 && size > 12; i++) {
        size *= 0.96;
        el.style.fontSize = `${size.toFixed(2)}px`;
      }
    };
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(fit);
    };
    fit();
    let alive = true;
    document.fonts?.ready.then(() => alive && fit());
    window.addEventListener("resize", schedule);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  const [first, ...rest] = info.name.split(" ");

  return (
    <div className="info" ref={rootRef}>
      {/* without JS nothing would reveal the lower sections */}
      <noscript>
        <style>{`.info-reveal{opacity:1!important;transform:none!important}`}</style>
      </noscript>

      <Darkroom portraitRef={portraitRef} layerRef={layerRef} />

      <header className="info__nav">
        <Link href="/" className="xs link">
          Home
        </Link>
        {/* a real link, so it also works before the page is interactive */}
        <Link
          href="/"
          className="xs link"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            close();
          }}
        >
          Close ×
        </Link>
      </header>

      <main className="info__main" role="main" aria-label="About Jainam Bhavsar">
        <Link href="/" className="info__mark info-rise" aria-label="Jainam Bhavsar — home">
          <JBMark className="info__mark-svg" title="" />
        </Link>

        <div className="info__portrait info-rise">
          <Image
            ref={portraitRef}
            className="portrait"
            src={info.portrait.src}
            alt={info.portrait.alt}
            width={info.portrait.width}
            height={info.portrait.height}
            sizes="(max-width: 640px) 62vw, 364px"
            preload
          />
        </div>

        <p className="info__bio info-rise">{info.bio}</p>

        <h1 className="info__name info-reveal" ref={nameRef}>
          <span>{first}</span>
          <span>{rest.join(" ")}</span>
        </h1>

        <p className="info__quote info-reveal">{info.quote}</p>

        <section className="info__contact info-reveal" aria-label="Contact">
          <dl className="info__col">
            <dt className="xs">Instagram</dt>
            <dd>
              <a href={info.contact.instagram.href} target="_blank" rel="noopener noreferrer" className="info__line">
                {info.contact.instagram.label}
              </a>
            </dd>
            <dt className="xs">Contact No.</dt>
            <dd>
              <a href={info.contact.phone.href} className="info__line">
                {info.contact.phone.label}
              </a>
            </dd>
            <dt className="xs">Email</dt>
            <dd>
              <a href={info.contact.email.href} className="info__line info__line--email">
                {info.contact.email.label}
              </a>
            </dd>
            <dt className="xs">Location</dt>
            <dd>{info.contact.location}</dd>
          </dl>

          <div className="info__col info__col--chat">
            <p className="xs info__muted">Let’s chat</p>
            <h2 className="info__cta-title">Have a project in mind?</h2>
            <p className="info__cta-line">Tell me about it on WhatsApp. {info.contact.replyTime}</p>
            <WhatsAppLink className="info__wa">
              <span className="info__wa-icon" aria-hidden="true">
                <WhatsAppGlyph />
              </span>
              <span className="info__wa-text">
                <span className="xs info__wa-title">Message on WhatsApp</span>
                <span className="xs info__wa-sub">{info.contact.phone.label}</span>
              </span>
              <span className="info__wa-arrow" aria-hidden="true">
                ↗
              </span>
            </WhatsAppLink>
          </div>
        </section>

        <footer className="info__footer xs info-reveal">{info.credit}</footer>
      </main>

      <p className="info__hint xs" aria-hidden="true">
        <span className="info__hint-mouse">Move to develop the frames · Scroll</span>
        <span className="info__hint-touch">Touch to develop the frames · Scroll</span>
      </p>

    </div>
  );
}

/** 20px line glyph: a round speech bubble holding a phone handset (currentColor). */
function WhatsAppGlyph() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path d="M10 2.2a7.8 7.8 0 0 0-6.8 11.6L2.2 17.8l4.1-1A7.8 7.8 0 1 0 10 2.2Z" />
      <path d="M7.3 6.4c.3-.3.8-.3 1 .1l.7 1.4c.1.3.1.6-.1.8l-.5.5c.5 1 1.4 1.9 2.4 2.4l.5-.5c.2-.2.5-.3.8-.1l1.4.7c.4.2.4.7.1 1l-.6.6c-.5.5-1.3.6-2 .3a8.4 8.4 0 0 1-4.3-4.3c-.3-.7-.2-1.5.3-2l.3-.9Z" />
    </svg>
  );
}
