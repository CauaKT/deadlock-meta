"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { TagLabel } from "@/components/ui/TagLabel";
import { HomePatchNotesCarousel } from "./HomePatchNotesCarousel";
import { formatPatchBadgeDate, formatRelativePt } from "./patch-notes/patchText";

export interface HomeLatestPatchLane {
  styleKey: string;
  laneTitle: string;
  sectionId: string;
  count: number;
  firstPreview: string;
  color: string;
}

export interface HomeLatestPatch {
  id: string;
  title: string;
  publishedAt: string;
  images: string[];
  summary: string | null;
  lanes: HomeLatestPatchLane[];
}

export default function HomePatchNotesCard({
  latestPatch,
}: {
  latestPatch: HomeLatestPatch | null;
}) {
  const [nowMs, setNowMs] = useState<number | null>(null);
  const publishedAt = latestPatch?.publishedAt ?? null;

  useEffect(() => {
    if (!publishedAt) return;

    setNowMs(Date.now());
    let intervalId: number | null = null;

    const startTimer = () => {
      if (intervalId !== null) return;
      intervalId = window.setInterval(() => {
        setNowMs(Date.now());
      }, 60_000);
    };

    const stopTimer = () => {
      if (intervalId === null) return;
      window.clearInterval(intervalId);
      intervalId = null;
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        setNowMs(Date.now());
        startTimer();
      } else {
        stopTimer();
      }
    };

    if (document.visibilityState === "visible") {
      startTimer();
    }
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      stopTimer();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [publishedAt]);

  const patchHref = latestPatch
    ? `/patch-notes?patch=${encodeURIComponent(latestPatch.id)}`
    : "/patch-notes";
  const visibleLanes = latestPatch ? latestPatch.lanes.slice(0, 3) : [];
  const absoluteDateLabel = latestPatch ? formatPatchBadgeDate(latestPatch.publishedAt) : "";
  const dateLabel = latestPatch
    ? nowMs === null
      ? absoluteDateLabel
      : formatRelativePt(latestPatch.publishedAt, nowMs)
    : "";

  return (
    <div className="lg:col-span-4 dl-noise relative rounded-[4px] border border-[#f7e9d5]/12 border-t-2 border-t-[var(--dl-orange)]/70 bg-[#0d0d0d] p-4 flex flex-col gap-3 shadow-[6px_6px_0_rgba(0,0,0,0.3)] sm:shadow-[12px_12px_0_rgba(0,0,0,0.3)]">
      <div className="flex items-center justify-center border-b border-[var(--dl-orange)]/15 pb-2.5">
        <Link
          href="/patch-notes"
          className="inline-block rounded-[2px] px-2 py-1 font-deadlock font-title-official text-xs font-black uppercase tracking-wider text-[#f7e9d5] transition-colors hover:text-[var(--dl-orange)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--dl-orange)]"
        >
          Patch Notes
        </Link>
      </div>

      <div className="flex-1 flex flex-col gap-3">
        {!latestPatch ? (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-xs text-neutral-400 text-center">
              Nenhuma nota de atualização disponível no momento.
            </p>
          </div>
        ) : (
          <>
            {latestPatch.images.length > 0 ? (
              <HomePatchNotesCarousel
                images={latestPatch.images}
                title={latestPatch.title}
                patchHref={patchHref}
                dateLabel={dateLabel}
                dateTitle={absoluteDateLabel}
              />
            ) : (
              <div className="flex items-center justify-between gap-2 shrink-0">
                <TagLabel text="MAIS RECENTE" />
                <span
                  title={absoluteDateLabel}
                  className="inline-flex items-center justify-center whitespace-nowrap rounded-[3px] border border-[#f7e9d5]/20 bg-[#0a0a0a] px-1.5 py-0.5 font-deadlock text-[9px] font-black uppercase tracking-[0.1em] leading-none text-[#f7e9d5]"
                >
                  {dateLabel}
                </span>
              </div>
            )}

            <Link
              href={patchHref}
              title={latestPatch.title}
              className="block shrink-0 font-deadlock font-title-official text-base font-black uppercase tracking-wide text-[#f7e9d5] leading-snug line-clamp-2 hover:text-[var(--dl-orange)] transition-colors"
            >
              {latestPatch.title}
            </Link>

            {visibleLanes.length > 0 ? (
              <div className="space-y-1.5 shrink-0">
                {visibleLanes.map((lane, idx) => {
                  const laneHref = lane.sectionId ? `${patchHref}#${lane.sectionId}` : patchHref;
                  return (
                    <Link
                      key={`${lane.styleKey}-${idx}`}
                      href={laneHref}
                      className="flex items-center justify-between gap-2 rounded-[4px] border border-white/10 bg-black/40 px-2.5 py-2 hover:border-[var(--dl-orange)]/45 transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          aria-hidden
                          className="h-1.5 w-1.5 shrink-0 rotate-45 rounded-[0.5px]"
                          style={{ backgroundColor: lane.color }}
                        />
                        <span
                          className="font-deadlock text-[10px] font-black uppercase shrink-0"
                          style={{ color: lane.color }}
                        >
                          {lane.laneTitle}
                        </span>
                        <span className="truncate text-xs text-neutral-300">
                          {lane.firstPreview}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-neutral-400 shrink-0">
                        {lane.count} {lane.count === 1 ? "mudança" : "mudanças"}
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              latestPatch.summary && (
                <p className="shrink-0 text-xs leading-relaxed text-neutral-300 line-clamp-4">
                  {latestPatch.summary}
                </p>
              )
            )}
          </>
        )}
      </div>
    </div>
  );
}
