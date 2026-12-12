"use client";

import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Video } from "@/data/videos";
import { ALL, allVideos, videoCategories, videosByCategory, videoRows, type VideoRow } from "@/lib/catalog";
import { VideoModal, type VideoOpen } from "@/components/VideoModal";
import { CategoryShell } from "./CategoryShell";
import { useCategory } from "./useCategory";
import { VideoTile } from "./VideoTile";

const SLUGS = videoCategories.map((c) => c.slug);

const SIZES: Record<VideoRow["kind"], string> = {
  wide: "(max-width:900px) 92vw, 900px",
  pair: "(max-width:660px) 92vw, 450px",
  tall: "(max-width:480px) 92vw, 420px",
};

const videosText = (n: number) => `${n} ${n === 1 ? "video" : "videos"}`;

function describe(slug: string): string {
  if (slug === ALL) return `All work, ${videosText(allVideos.length)}, shuffled`;
  const label = videoCategories.find((c) => c.slug === slug)?.label ?? slug;
  return `${label}, ${videosText(videosByCategory[slug]?.length ?? 0)}`;
}

/** Reads ?c= (needs a Suspense boundary, see app/videos/page.tsx). */
export function VideosFromUrl() {
  const params = useSearchParams();
  return <VideosView urlSlug={params.get("c")} />;
}

/** /videos: ALL, the video categories and REELS. 16:9 alone, neighbouring 9:16s paired. */
export function VideosView({ urlSlug }: { urlSlug: string | null }) {
  const { active, order, fading, announce, select } = useCategory({
    urlSlug,
    slugs: SLUGS,
    total: allVideos.length,
    describe,
  });
  const [open, setOpen] = useState<VideoOpen | null>(null);

  // null: ALL before the client-side shuffle has run
  const list: Video[] | null = useMemo(() => {
    if (active !== ALL) return videosByCategory[active] ?? [];
    // filter: an order shuffled for a longer list (before a hot reload) may point past the end
    return order ? order.map((i) => allVideos[i]).filter(Boolean) : null;
  }, [active, order]);

  const rows = useMemo(() => (list ? videoRows(list) : []), [list]);
  const close = useCallback(() => setOpen(null), []);

  return (
    <>
      <CategoryShell
        navLabel="Video categories"
        categories={videoCategories}
        active={active}
        onSelect={select}
        fading={fading}
        announce={announce}
        covered={!!open}
      >
        <div className="cp-videos">
          {list &&
            rows.map((row, r) => (
              <div key={row.videos.map((v) => v.id).join("+")} className={`cp-vrow cp-vrow--${row.kind}`}>
                {row.videos.map((v) => {
                  const index = list.indexOf(v);
                  return (
                    <VideoTile
                      key={v.id}
                      video={v}
                      sizes={SIZES[row.kind]}
                      preload={r === 0}
                      onOpen={() => setOpen({ videos: list, index })}
                    />
                  );
                })}
              </div>
            ))}
        </div>
      </CategoryShell>

      <VideoModal open={open} onClose={close} />
    </>
  );
}
