"use client";

import { useRef, useState } from "react";
import { ConfirmBadge } from "@/components/facts/confirm";
import { Icon } from "@/components/ui/icon";
import { SiteImage } from "@/components/ui/site-image";
import type { Portrait } from "@/content/illustrations";
import type { Fact } from "@/lib/facts";

const control =
  "grid size-13 place-items-center rounded-cut border-[1.5px] border-ink hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:border-dashed disabled:border-graphite disabled:bg-transparent disabled:text-graphite";

/**
 * Portraits on white, with a full-screen viewer. The viewer is a row that snaps
 * from one portrait to the next, so swiping is the browser's own scrolling.
 */
export function PortraitGallery({
  portraits,
}: {
  portraits: readonly Fact<Portrait>[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);

  function show(index: number, behavior: ScrollBehavior) {
    const row = track.current;
    if (!row) return;
    const target = Math.min(portraits.length - 1, Math.max(0, index));
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollTo({
      left: target * row.clientWidth,
      behavior: still ? "instant" : behavior,
    });
    setCurrent(target);
  }

  function open(index: number) {
    dialog.current?.showModal();
    show(index, "instant");
  }

  return (
    <>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-6 md:gap-x-6">
        {portraits.map((portrait, index) => (
          <li
            key={portrait.value.image.id}
            // Two large, then three.
            className={`${index === 0 ? "col-span-2" : ""} ${
              index % 5 < 2 ? "md:col-span-3" : "md:col-span-2"
            }`}
          >
            <button
              type="button"
              onClick={() => open(index)}
              className="group block w-full text-left"
            >
              <SiteImage
                image={portrait.value.image}
                sizes="(width >= 48rem) 50vw, 100vw"
              />
              <span className="mt-3 block leading-snug">
                <span className="underline-offset-4 group-hover:underline">
                  {portrait.value.caption}
                </span>
                {portrait.confirmed ? null : <ConfirmBadge />}
              </span>
              <span className="sr-only">Open full screen</span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        aria-label="Digital portraits"
        className="m-0 h-dvh max-h-none w-full max-w-none bg-white text-ink"
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") show(current + 1, "smooth");
          else if (event.key === "ArrowLeft") show(current - 1, "smooth");
          else return;
          event.preventDefault();
        }}
      >
        <div className="flex h-full flex-col">
          <div className="wrap flex items-center justify-between gap-4 py-3">
            <p className="font-semibold tabular-nums" aria-live="polite">
              {current + 1} of {portraits.length}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                aria-label="Previous portrait"
                disabled={current === 0}
                onClick={() => show(current - 1, "smooth")}
                className={control}
              >
                <Icon name="arrow" className="size-6 rotate-180" />
              </button>
              <button
                type="button"
                aria-label="Next portrait"
                disabled={current === portraits.length - 1}
                onClick={() => show(current + 1, "smooth")}
                className={control}
              >
                <Icon name="arrow" />
              </button>
              <button
                type="button"
                aria-label="Close"
                onClick={() => dialog.current?.close()}
                className={control}
              >
                <Icon name="close" />
              </button>
            </div>
          </div>
          <ul
            ref={track}
            onScrollEnd={(event) => {
              const row = event.currentTarget;
              setCurrent(Math.round(row.scrollLeft / row.clientWidth));
            }}
            className="flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none]"
          >
            {portraits.map(({ value }, index) => (
              <li
                key={value.image.id}
                inert={index !== current}
                className="grid h-full w-full flex-none snap-center snap-always place-content-center justify-items-center gap-3 px-5 pb-5"
              >
                <div
                  style={{
                    width: `min(100vw - 2.5rem, (100dvh - 9.5rem) * ${value.image.width / value.image.height})`,
                  }}
                >
                  <SiteImage image={value.image} sizes="100vw" />
                </div>
                <p className="text-center leading-snug">{value.caption}</p>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}
