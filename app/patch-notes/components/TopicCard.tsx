"use client";

import type { EditorialNode } from "../patchShared";
import { type ReactNode, useState, useMemo, useEffect, type CSSProperties } from "react";
import type { PatchNoteInline } from "@/lib/deadlock";
import { getPatchTopicVisual } from "@/lib/data/config";
import { CrossfadeVisual } from "./CrossfadeVisual";

export function TopicCard({
  node,
  idx,
  displayTopic,
  highlight,
  translateText,
  renderFormattedLine,
  renderRuns,
  renderInlineLinksRow,
  stripLeadingPrefix,
  renderHighlightedText,
  isGrid = false,
}: {
  node: Extract<EditorialNode, { kind: "topic-card" }>;
  idx: number;
  displayTopic: string;
  highlight: string;
  translateText: (original: string) => string | null;
  renderFormattedLine: (text: string, highlight: string) => ReactNode;
  renderRuns: (runs: PatchNoteInline[], highlight: string, skip?: number) => ReactNode;
  renderInlineLinksRow: (runs: PatchNoteInline[]) => ReactNode;
  stripLeadingPrefix: (text: string, maxColon?: number) => string;
  renderHighlightedText: (text: string, query: string) => ReactNode;
  isGrid?: boolean;
}) {
  const topicVisual = getPatchTopicVisual(node.topic, displayTopic);
  const topicAccent = topicVisual?.accent ?? "#f59e0b";
  const [variantIndex, setVariantIndex] = useState(0);
  const rawVariants = topicVisual?.variants ?? [];

  const variants = useMemo(() => {
    if (rawVariants.length === 0) return [];
    const hasTestedVariants = rawVariants.some((v) => Boolean(v.test));
    if (!hasTestedVariants) return rawVariants;

    const combinedTexts = node.entries.map((entry) => {
      const orig = entry.originalPlain || "";
      const trans = translateText(orig) || "";
      return `${orig} ${trans}`;
    });

    const matched = rawVariants.filter((v) => {
      if (!v.test) return true;
      return combinedTexts.some((text) => v.test!.test(text));
    });

    return matched.length > 0 ? matched : rawVariants;
  }, [rawVariants, node.entries, translateText]);

  useEffect(() => {
    if (variants.length <= 1) return;
    const timer = setInterval(() => {
      setVariantIndex((prev) => (prev + 1) % variants.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [variants.length]);

  const activeVariant =
    variants.length > 0 ? variants[variantIndex % variants.length] : null;

  const activeHeaderIcon =
    activeVariant?.headerIconUrl ??
    (topicVisual?.headerIconUrl || topicVisual?.imageUrl || "");

  const activeImageUrl = activeVariant?.imageUrl ?? (topicVisual?.imageUrl || "");

  const activeImageScale =
    activeVariant?.imageScale ?? topicVisual?.imageScale ?? 1;

  return (
    <section
      key={`topic-${node.topic}-${idx}`}
      style={
        {
          borderLeftColor: topicAccent,
          borderColor: topicVisual
            ? `color-mix(in srgb, ${topicAccent} 35%, rgba(255,255,255,0.08))`
            : undefined,
        } as CSSProperties
      }
      className={`dl-noise dl-halftone relative isolate flex flex-col overflow-hidden rounded-[3px_8px_3px_6px] border border-[#d95b2a]/30 border-l-[3px] border-l-[#d95b2a]/80 bg-gradient-to-b from-[#0e1316] via-[#0a0d0e] to-[#070707] shadow-[inset_0_0_32px_rgba(0,0,0,0.6),6px_6px_0_rgba(0,0,0,0.25)] sm:shadow-[inset_0_0_32px_rgba(0,0,0,0.6),12px_12px_0_rgba(0,0,0,0.25)] ${
        activeImageUrl ? (isGrid ? "min-h-[160px]" : "min-h-[208px]") : ""
      } ${isGrid ? "h-full" : ""}`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px z-[2]"
        style={{
          background: `linear-gradient(90deg, ${topicAccent} 0%, rgba(255,255,255,0.15) 45%, transparent 85%)`,
        }}
      />
      <div className="relative z-[2] flex items-center justify-between gap-3 border-b border-white/[0.08] bg-gradient-to-r from-amber-500/[0.08] via-white/[0.02] to-transparent px-5 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            aria-hidden
            className="h-3.5 w-1 shrink-0 rounded-full shadow-[0_0_8px_currentColor]"
            style={{ backgroundColor: topicAccent, color: topicAccent }}
          />

          <h4 className="truncate font-deadlock text-sm sm:text-base font-black uppercase tracking-wider text-[#f7e9d5]">
            {renderHighlightedText(displayTopic, highlight)}
          </h4>

          {activeHeaderIcon && (
            <div className="relative flex items-center justify-center pointer-events-none">
              <CrossfadeVisual
                key="topic-header-icon"
                url={activeHeaderIcon}
                className="h-6 w-6 sm:h-[26px] sm:w-[26px]"
                imgClassName="drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
              />
            </div>
          )}
        </div>
      </div>
      <div className="relative flex-1 overflow-hidden">
        {activeImageUrl && (
          <div
            aria-hidden
            className={`pointer-events-none absolute inset-y-0 right-0 z-[1] flex ${
              isGrid ? "w-28 sm:w-44 md:w-52" : "w-36 sm:w-64 md:w-80"
            } items-center justify-end opacity-90 sm:opacity-100`}
          >
            <div className={`flex h-full w-full items-center justify-end py-0 ${isGrid ? "pl-2 pr-1.5" : "pl-4 pr-3 sm:pl-6 sm:pr-5"}`}>
              <CrossfadeVisual
                key="topic-side-image"
                url={activeImageUrl}
                smokeColor={topicAccent}
                horizontalFade
                scale={activeImageScale}
                className="h-full w-full"
                imgClassName="object-right"
              />
            </div>
          </div>
        )}
        <ul
          className={`relative z-[2] space-y-1 py-4 pl-5 ${
            activeImageUrl
              ? isGrid
                ? "pr-28 sm:pr-44 md:pr-52"
                : "pr-36 sm:pr-64 md:pr-80"
              : "pr-5"
          }`}
        >
          {node.entries.map((entry, eIdx) => {
            const ptFull = translateText(entry.originalPlain);
            const ptText = ptFull
              ? entry.nested || !entry.hasColonPrefix ? ptFull : stripLeadingPrefix(ptFull)
              : null;
            const skip = !entry.nested && entry.hasColonPrefix ? entry.originalPlain.indexOf(":") + 1 : 0;
            return (
              <li
                key={eIdx}
                className={`group flex items-start gap-3 text-sm leading-relaxed text-neutral-200/95 transition-colors hover:bg-white/[0.03] px-2 py-1.5 -mx-2 rounded-[4px] ${
                  entry.nested ? "pl-8 text-[13px] text-neutral-400" : ""
                } ${eIdx > 0 && !entry.nested ? "border-t border-white/[0.04]" : ""}`}
              >
                <span
                  aria-hidden
                  className={`shrink-0 rotate-45 rounded-[1px] ${
                    entry.nested
                      ? "mt-[8px] h-1.5 w-1.5 border bg-transparent"
                      : "mt-[7px] h-2 w-2 border border-white/20 transition-transform group-hover:scale-125"
                  }`}
                  style={
                    entry.nested
                      ? {
                          borderColor: `color-mix(in srgb, ${topicAccent} 50%, transparent)`,
                        }
                      : {
                          backgroundColor: topicAccent,
                          boxShadow: `0 0 10px color-mix(in srgb, ${topicAccent} 65%, transparent)`,
                        }
                  }
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <p>
                    {ptText ? renderFormattedLine(ptText, highlight) : renderRuns(entry.block.runs, highlight, skip)}
                  </p>
                  {ptText && renderInlineLinksRow(entry.block.runs)}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
