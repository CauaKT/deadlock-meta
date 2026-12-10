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
          borderColor: topicVisual
            ? `color-mix(in srgb, ${topicAccent} 40%, #222222)`
            : "rgba(255, 255, 255, 0.16)",
          backgroundColor: `color-mix(in srgb, ${topicAccent} 8%, #070707)`,
        } as CSSProperties
      }
      className={`dl-noise dl-halftone relative isolate flex flex-col overflow-hidden rounded-[3px_8px_3px_6px] border-2 shadow-[6px_6px_0_rgba(0,0,0,0.25)] sm:shadow-[12px_12px_0_rgba(0,0,0,0.25)] ${
        activeImageUrl ? (isGrid ? "min-h-[160px]" : "min-h-[208px]") : ""
      } ${isGrid ? "h-full flex flex-col" : ""}`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px z-[2]"
        style={{
          background: `linear-gradient(90deg, ${topicAccent} 0%, rgba(255,255,255,0.2) 40%, transparent 80%)`,
        }}
      />

      <div
        className="relative z-[2] flex min-h-[52px] items-center justify-between gap-4 border-b px-5 py-3"
        style={{
          borderBottomColor: `color-mix(in srgb, ${topicAccent} 30%, rgba(255,255,255,0.08))`,
          background: `linear-gradient(135deg, color-mix(in srgb, ${topicAccent} 14%, #111111), #0a0a0a 75%)`,
        }}
      >
        <div className="flex flex-1 items-center gap-3 min-w-0">
          <span
            aria-hidden
            className="h-3.5 w-1 shrink-0 rounded-full shadow-[0_0_8px_currentColor]"
            style={{ backgroundColor: topicAccent, color: topicAccent }}
          />

          <h4 className="truncate font-deadlock text-xl sm:text-2xl font-black uppercase tracking-tight text-[#f7e9d5] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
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

      <div className={`relative flex-1 overflow-hidden ${isGrid ? "lg:flex lg:flex-col" : ""}`}>
        {/* Luz ambiente com fade nos 4 lados */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background: `radial-gradient(ellipse at 22% 18%, color-mix(in srgb, ${topicAccent} 12%, transparent), transparent 60%)`,
            WebkitMaskImage:
              "linear-gradient(to right, transparent 0%, black 14%, black 86%, transparent 100%), linear-gradient(to bottom, transparent 0, black 24px, black calc(100% - 24px), transparent 100%)",
            maskImage:
              "linear-gradient(to right, transparent 0%, black 14%, black 86%, transparent 100%), linear-gradient(to bottom, transparent 0, black 24px, black calc(100% - 24px), transparent 100%)",
            WebkitMaskComposite: "source-in",
            maskComposite: "intersect",
            WebkitMaskRepeat: "no-repeat, no-repeat",
            maskRepeat: "no-repeat, no-repeat",
            WebkitMaskSize: "100% 100%, 100% 100%",
            maskSize: "100% 100%, 100% 100%",
          }}
        />
        {activeImageUrl && (
          <div
            aria-hidden
            style={{ "--art-pad": "clamp(12px, 8%, 28px)" } as CSSProperties}
            className={`pointer-events-none absolute top-[var(--art-pad)] bottom-[var(--art-pad)] right-0 z-[1] flex ${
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
        <div
          className={`relative z-[2] p-4 sm:p-5 ${
            activeImageUrl
              ? isGrid
                ? "pr-28 sm:pr-44 md:pr-52"
                : "pr-36 sm:pr-64 md:pr-80"
              : ""
          } ${isGrid ? "lg:flex lg:flex-col lg:flex-1" : ""}`}
        >
          <div
            className={`relative overflow-hidden rounded-[3px_7px_3px_5px] border p-4 sm:p-4.5 shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)] ${isGrid ? "lg:flex-1" : ""}`}
            style={{
              borderColor: `color-mix(in srgb, ${topicAccent} 25%, rgba(255,255,255,0.08))`,
              borderLeftWidth: "3px",
              borderLeftColor: topicAccent,
              background: `linear-gradient(135deg, color-mix(in srgb, ${topicAccent} 10%, #111111), #0a0a0a 65%)`,
            }}
          >
            <ul className="space-y-1">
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
        </div>
      </div>
    </section>
  );
}
