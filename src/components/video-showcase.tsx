"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Play } from "lucide-react";

type Video = {
  id: string;
  title: string;
};

const PAGE_SIZE = 2;
const ROTATE_MS = 6000;

// A rotating window of two videos. Auto-advance stops for good as soon as
// someone plays a video or takes over with the controls, so playback never
// gets pulled out from under them.
export function VideoShowcase({
  videos,
  channelUrl,
}: {
  videos: Video[];
  channelUrl: string;
}) {
  const [page, setPage] = useState(0);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);

  const pageCount = Math.max(1, Math.ceil(videos.length / PAGE_SIZE));
  const safePage = page % pageCount;
  const visible = videos.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  useEffect(() => {
    if (!autoRotate || pageCount < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setInterval(() => {
      setPage((current) => (current + 1) % pageCount);
    }, ROTATE_MS);

    return () => window.clearInterval(timer);
  }, [autoRotate, pageCount]);

  function goTo(nextPage: number) {
    setPlayingId(null);
    setAutoRotate(false);
    setPage((nextPage + pageCount) % pageCount);
  }

  function play(id: string) {
    setPlayingId(id);
    setAutoRotate(false);
  }

  if (videos.length === 0) return null;

  return (
    <div
      className="mt-10"
      role="region"
      aria-roledescription="carousel"
      aria-label="ServAns videos"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {visible.map((video) => {
          const playing = playingId === video.id;

          return (
            <div key={video.id} className="card group overflow-hidden">
              <div className="relative aspect-video bg-ink-950">
                {playing ? (
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`}
                    title={video.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                    className="absolute inset-0 h-full w-full"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => play(video.id)}
                    aria-label={`Play ${video.title}`}
                    className="absolute inset-0 block h-full w-full"
                  >
                    <Image
                      src={`https://i.ytimg.com/vi/${video.id}/maxresdefault.jpg`}
                      alt=""
                      fill
                      sizes="(min-width: 640px) 50vw, 100vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                    <span className="absolute inset-0 grid place-items-center">
                      <span className="grid h-12 w-12 place-items-center rounded-full border border-white/20 bg-black/50 text-white backdrop-blur transition-transform duration-200 group-hover:scale-110">
                        <Play className="ml-0.5 h-5 w-5 fill-current" />
                      </span>
                    </span>
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 px-3 py-2.5">
                <span className="truncate text-sm font-medium text-fg">{video.title}</span>
                <a
                  href={`https://www.youtube.com/watch?v=${video.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 text-xs text-ink-400 transition-colors hover:text-fg"
                >
                  YouTube <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {pageCount > 1 ? (
        <div className="mt-5 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => goTo(safePage - 1)}
            aria-label="Show previous videos"
            className="btn-secondary h-9 w-9 justify-center p-0"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-1.5">
            {Array.from({ length: pageCount }, (_, index) => (
              <button
                key={index}
                type="button"
                onClick={() => goTo(index)}
                aria-label={`Show videos ${index * PAGE_SIZE + 1} to ${Math.min(
                  (index + 1) * PAGE_SIZE,
                  videos.length,
                )}`}
                aria-current={index === safePage ? "true" : undefined}
                className={`h-1.5 rounded-full transition-all ${
                  index === safePage ? "w-6 bg-accent" : "w-1.5 bg-line/30 hover:bg-line/60"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => goTo(safePage + 1)}
            aria-label="Show next videos"
            className="btn-secondary h-9 w-9 justify-center p-0"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <p className="mt-4 text-center text-xs text-ink-500">
        More on{" "}
        <a href={channelUrl} target="_blank" rel="noreferrer" className="text-ink-400 hover:text-fg">
          YouTube
        </a>
        .
      </p>
    </div>
  );
}
