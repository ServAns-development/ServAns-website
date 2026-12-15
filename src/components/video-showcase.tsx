"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowUpRight, Check, Play } from "lucide-react";
import { YoutubeIcon } from "@/components/youtube-icon";

type Video = {
  id: string;
  title: string;
  blurb: string;
  highlights: string[];
};

// Click-to-play keeps YouTube off the critical path: the page only loads a
// thumbnail until someone actually wants to watch the video.
export function VideoShowcase({
  video,
  channelUrl,
}: {
  video: Video;
  channelUrl: string;
}) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="card mt-10 overflow-hidden lg:grid lg:grid-cols-[1.55fr_1fr]">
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
            onClick={() => setPlaying(true)}
            aria-label={`Play ${video.title}`}
            className="group absolute inset-0 block h-full w-full"
          >
            <Image
              src={`https://i.ytimg.com/vi/${video.id}/maxresdefault.jpg`}
              alt=""
              fill
              sizes="(min-width: 1024px) 660px, 100vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
            <span className="absolute inset-0 grid place-items-center">
              <span className="grid h-14 w-14 place-items-center rounded-full border border-white/20 bg-black/50 text-white backdrop-blur transition-transform duration-200 group-hover:scale-110">
                <Play className="ml-0.5 h-5 w-5 fill-current" />
              </span>
            </span>
            <span className="absolute bottom-4 left-4 rounded-md border border-white/15 bg-black/50 px-2 py-1 font-mono text-[11px] text-white/80 backdrop-blur">
              {video.title}
            </span>
          </button>
        )}
      </div>

      <div className="flex flex-col p-6 sm:p-7">
        <span className="badge self-start border-accent/20 bg-accent/10 text-accent">
          <YoutubeIcon className="h-3 w-3" /> Official teaser
        </span>
        <h3 className="mt-4 text-lg font-medium tracking-tight text-fg">{video.title}</h3>
        <p className="mt-2 text-sm leading-6 text-ink-400">{video.blurb}</p>

        <ul className="mt-5 space-y-2.5 text-sm text-ink-300">
          {video.highlights.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              {item}
            </li>
          ))}
        </ul>

        <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-7 text-xs">
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="inline-flex items-center gap-1.5 font-medium text-fg transition-colors hover:text-accent"
          >
            <Play className="h-3.5 w-3.5 fill-current" /> Play here
          </button>
          <a
            href={`https://www.youtube.com/watch?v=${video.id}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-ink-400 transition-colors hover:text-fg"
          >
            Watch on YouTube <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <a
            href={channelUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-ink-400 transition-colors hover:text-fg"
          >
            <YoutubeIcon className="h-3.5 w-3.5" /> Subscribe
          </a>
        </div>
      </div>
    </div>
  );
}
