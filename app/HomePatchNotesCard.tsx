"use client";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { TagLabel } from "@/components/ui/TagLabel";
import HomeCardHeader from "./HomeCardHeader";
import { HomePatchNotesCarousel } from "./HomePatchNotesCarousel";
import {
  formatPatchBadgeDate,
  formatRelativePt,
  isFreshPatch,
} from "./patch-notes/patchText";

const ACCENT = "var(--dl-orange)";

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
  summaryText?: string;
  lanes: HomeLatestPatchLane[];
}

export default function HomePatchNotesCard({
  latestPatch,
}: {
  latestPatch: HomeLatestPatch | null;
}) {
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [clampLines, setClampLines] = useState<number | null>(null);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLParagraphElement | null>(null);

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

  const updateClamp = useCallback(() => {
    if (typeof window === "undefined") return;
    const isLg = window.innerWidth >= 1024;
    if (!isLg) {
      setClampLines(4);
      return;
    }

    const wrapper = wrapperRef.current;
    const textEl = textRef.current;
    if (!wrapper || !textEl) return;

    const wrapperHeight = wrapper.clientHeight;
    if (!wrapperHeight) return;

    const computedStyle = window.getComputedStyle(textEl);
    let lineHeight = parseFloat(computedStyle.lineHeight);
    if (Number.isNaN(lineHeight) || lineHeight <= 0) {
      const fontSize = parseFloat(computedStyle.fontSize) || 12;
      lineHeight = fontSize * 1.625;
    }

    const calculated = Math.max(1, Math.floor(wrapperHeight / lineHeight));
    setClampLines(calculated);
  }, []);

  useLayoutEffect(() => {
    updateClamp();

    const wrapper = wrapperRef.current;
    let observer: ResizeObserver | null = null;
    if (wrapper && typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => {
        updateClamp();
      });
      observer.observe(wrapper);
    }

    const onResize = () => updateClamp();
    window.addEventListener("resize", onResize);

    if (typeof document !== "undefined" && "fonts" in document) {
      void document.fonts.ready.then(() => {
        updateClamp();
      });
    }

    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [updateClamp, latestPatch?.summaryText, latestPatch?.lanes.length]);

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

  const showFreshBadge = nowMs !== null && isFreshPatch(publishedAt, nowMs);

  return (
    <div
      style={{ borderTopColor: ACCENT }}
      className="flex-1 min-h-0 dl-noise relative rounded-[4px] border border-[#222222] border-t-2 bg-[#0d0d0d] p-4 flex flex-col gap-3 shadow-[6px_6px_0_rgba(0,0,0,0.3)] sm:shadow-[12px_12px_0_rgba(0,0,0,0.3)]"
    >
      <HomeCardHeader
        title="Patch Notes"
        href="/patch-notes"
        accentColor={ACCENT}
        linkClassName="hover:text-[var(--dl-orange)] focus-visible:ring-[var(--dl-orange)]"
      />

      <div className="flex-1 min-h-0 flex flex-col gap-2.5">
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
                publishedAt={latestPatch.publishedAt}
                nowMs={nowMs}
              />
            ) : (
              <div className="flex items-center justify-between gap-2 shrink-0">
                {showFreshBadge ? <TagLabel text="MAIS RECENTE" /> : <div />}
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
                      className="flex items-center justify-between gap-2 rounded-[4px] border border-[rgba(255,255,255,0.08)] bg-[#0a0a0a] px-2.5 py-2 shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)] hover:border-white/20 transition-colors"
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
              latestPatch.summaryText && (
                <div ref={wrapperRef} className="flex-1 min-h-0 overflow-hidden">
                  <p
                    ref={textRef}
                    style={
                      clampLines !== null
                        ? {
                            display: "-webkit-box",
                            WebkitBoxOrient: "vertical",
                            WebkitLineClamp: clampLines,
                            overflow: "hidden",
                          }
                        : undefined
                    }
                    className={`text-xs leading-relaxed text-neutral-300 ${
                      clampLines === null ? "line-clamp-4 lg:line-clamp-none" : ""
                    }`}
                  >
                    {latestPatch.summaryText}
                  </p>
                </div>
              )
            )}
          </>
        )}
      </div>
    </div>
  );
}
