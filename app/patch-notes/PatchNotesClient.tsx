"use client";
/* eslint-disable @next/next/no-img-element */
import Image from "next/image";
import Link from "next/link";
import {
  Fragment,
  useEffect,
  useMemo,
  useState,
  useRef,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import AbilityBar from "@/app/heroes/[id]/AbilityBar";
import { getHeroAbilities } from "./actions";
import DeadlockLoadingLogo from "@/components/ui/DeadlockLoadingLogo";
import { getPatchNoteTranslation } from "@/lib/backend/client";
import type { PatchNoteTranslationResponse } from "@/lib/backend/types";
import {
  getPatchStatIcon,
  getPatchTopicVisual,
  getPatchTopicVisualFromSubject,
  PATCH_TEXTURES,
  SLOT_META,
  type PatchTopicVisual,
} from "@/lib/data/config";
import { exportPatchHighlightsToPng } from "./exportPatchHighlightsPng";

import type {
  PatchHeroAbilityRef,
  PatchNoteBlock,
  PatchNoteInline,
  SteamPatchNote,
  HeroAbilityFull,
} from "@/lib/deadlock";

function isPatchNoteChangeText(text: string): boolean {
  const plain = text.trim();
  if (!plain) return false;

  // 1. Prefixo de tópico ou entidade com dois pontos (ex.: Mid-Boss:, Apollo:, General:, Healbane:)
  const colonIdx = plain.indexOf(":");
  if (colonIdx > 1 && colonIdx <= 35) return true;

  // 2. Termos e padrões de alteração de estatística / balanceamento
  if (/\b(increased|reduced|decreased|rescaled|reworked|fixed)\b/i.test(plain)) return true;
  if (/\bfrom\s+\d+.*to\s+\d+/i.test(plain)) return true;
  if (/\d+%\s*->\s*\d+%/i.test(plain) || /\d+s\s*->\s*\d+s/i.test(plain)) return true;
  if (/by\s+[-+]?\d+(%|s|m|HP)?\b/i.test(plain)) return true;
  if (/\b(base (gun damage|health|hp|bullet resistance)|cooldown|spirit scaling|respawn time)\b/i.test(plain)) return true;

  return false;
}

export interface PatchHeroRef {
  id: number;
  name: string;
  image: string | null;
  portrait: string | null;
  art: string | null;
  gloatImage: string | null;
  critImage: string | null;
  bg: string | null;
  rgb: [number, number, number] | null;
  abilities: PatchHeroAbilityRef[];
  items?: Record<string, string>;
}

export interface PatchItemRef {
  className: string;
  name: string;
  nameEn: string;
  image: string | null;
  slot: "weapon" | "vitality" | "spirit";
  cost: number;
  tier: number;
}

export type WikiHeroChangeKind = "buff" | "nerf" | "adj" | "fix" | "new";

export interface WikiPatchClassificationView {
  dateIso: string;
  undocumented: boolean;
  buffs: string[];
  nerfs: string[];
  adjs: string[];
  fixes: string[];
  newHeroes: string[];
}

type PatchBandKind = "nerf" | "adj" | "buff" | "new";

interface ImpactCounters {
  buffs: number;
  nerfs: number;
  adjs: number;
  fixes: number;
}

interface HighlightPreview {
  text: string;
  impact: "buff" | "nerf" | "adj" | "fix" | undefined;
  ability?: PatchHeroAbilityRef | null;
}

interface HighlightHeroEntry {
  key: string;
  name: string;
  hero: PatchHeroRef | null;
  inPatchBody: boolean;
  wikiKinds: WikiHeroChangeKind[];
  counters: ImpactCounters;
  previews: HighlightPreview[];
}

interface HighlightItemEntry {
  item: PatchItemRef;
  counters: ImpactCounters;
  previews: HighlightPreview[];
}

interface PatchImpactBand {
  kind: PatchBandKind;
  title: string;
  headerClass: string;
  borderClass: string;
  ringClass: string;
  fadeClass: string;
  heroes: HighlightHeroEntry[];
  itemsBySlot: Record<"weapon" | "vitality" | "spirit", HighlightItemEntry[]>;
  itemsCount: number;
}

const BAND_META: Record<
  PatchBandKind,
  {
    title: string;
    headerClass: string;
    borderClass: string;
    ringClass: string;
    fadeClass: string;
  }
> = {
  nerf: {
    title: "Nerfs",
    headerClass: "border-rose-500/30 bg-rose-500/12 text-rose-400",
    borderClass: "border-rose-500/30",
    ringClass: "border-rose-500/70",
    fadeClass: "bg-gradient-to-br from-rose-500/[0.07] via-rose-500/[0.02] to-transparent",
  },
  adj: {
    title: "Ajustes",
    headerClass: "border-amber-500/30 bg-amber-500/10 text-amber-400",
    borderClass: "border-amber-500/30",
    ringClass: "border-amber-500/70",
    fadeClass: "bg-gradient-to-br from-amber-500/[0.07] via-amber-500/[0.02] to-transparent",
  },
  buff: {
    title: "Buffs",
    headerClass: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
    borderClass: "border-emerald-500/30",
    ringClass: "border-emerald-500/70",
    fadeClass: "bg-gradient-to-br from-emerald-500/[0.07] via-emerald-500/[0.02] to-transparent",
  },
  new: {
    title: "Novos Heróis",
    headerClass: "border-amber-400/35 bg-amber-400/12 text-amber-300",
    borderClass: "border-amber-400/35",
    ringClass: "border-amber-400/80",
    fadeClass: "bg-gradient-to-br from-amber-400/[0.07] via-amber-400/[0.02] to-transparent",
  },
};

function classifyItemBand(counters: ImpactCounters): PatchBandKind {
  if (counters.buffs > 0 && counters.nerfs === 0) return "buff";
  if (counters.nerfs > 0 && counters.buffs === 0) return "nerf";
  return "adj";
}

const WIKI_BADGE_META: Record<
  WikiHeroChangeKind,
  {
    label: string;
    groupTitle: string;
    titleClass: string;
    ringClass: string;
    badgeClass: string;
  }
> = {
  nerf: {
    label: "Nerf",
    groupTitle: "Nerfs",
    titleClass: "text-rose-400",
    ringClass: "border-rose-500/70",
    badgeClass: "border-rose-500/45 bg-rose-500/12 text-rose-300",
  },
  buff: {
    label: "Buff",
    groupTitle: "Buffs",
    titleClass: "text-emerald-400",
    ringClass: "border-emerald-500/70",
    badgeClass: "border-emerald-500/45 bg-emerald-500/12 text-emerald-300",
  },
  adj: {
    label: "Ajuste",
    groupTitle: "Ajustes",
    titleClass: "text-amber-400",
    ringClass: "border-amber-500/70",
    badgeClass: "border-amber-500/45 bg-amber-500/12 text-amber-300",
  },
  fix: {
    label: "Correção",
    groupTitle: "Correções",
    titleClass: "text-sky-400",
    ringClass: "border-sky-500/65",
    badgeClass: "border-sky-500/45 bg-sky-500/12 text-sky-300",
  },
  new: {
    label: "Novo Herói",
    groupTitle: "Novo Herói",
    titleClass: "text-amber-300",
    ringClass: "border-amber-400/80",
    badgeClass: "border-amber-400/50 bg-amber-500/15 text-amber-200",
  },
};

function WikiChangeIcon({
  kind,
  className = "h-3.5 w-3.5 shrink-0",
}: {
  kind: WikiHeroChangeKind | "items" | "other";
  className?: string;
}) {
  if (kind === "nerf") {
    return (
      <svg aria-hidden viewBox="0 0 12 12" className={className} fill="currentColor">
        <path d="M6 10 1 2h10L6 10Z" />
      </svg>
    );
  }
  if (kind === "buff") {
    return (
      <svg aria-hidden viewBox="0 0 12 12" className={className} fill="currentColor">
        <path d="M6 2 11 10H1L6 2Z" />
      </svg>
    );
  }
  if (kind === "adj") {
    return (
      <svg aria-hidden viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2.5 5.5h9.5l-2.2-2.2" />
        <path d="M13.5 10.5H4l2.2 2.2" />
      </svg>
    );
  }
  if (kind === "fix") {
    return (
      <svg aria-hidden viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10.4 2.4a3.8 3.8 0 0 0-4.9 4.9L2.2 10.6a1.4 1.4 0 0 0 2 2l3.3-3.3a3.8 3.8 0 0 0 4.9-4.9l-2.1 2.1-1.8-.4-.4-1.8 2.3-1.9Z" />
      </svg>
    );
  }
  if (kind === "new") {
    return (
      <svg aria-hidden viewBox="0 0 16 16" className={className} fill="currentColor">
        <path d="M8 1.2 9.8 6.2 14.8 8 9.8 9.8 8 14.8 6.2 9.8 1.2 8 6.2 6.2 8 1.2Z" />
      </svg>
    );
  }
  if (kind === "items") {
    return (
      <svg aria-hidden viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="8" cy="8" r="2.2" />
        <path d="M8 1.6v1.5M8 12.9v1.5M1.6 8h1.5M12.9 8h1.5M3.5 3.5l1.1 1.1M11.4 11.4l1.1 1.1M12.5 3.5l-1.1 1.1M4.6 11.4l-1.1 1.1" />
      </svg>
    );
  }
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={className} fill="currentColor">
      <circle cx="8" cy="8" r="4" />
    </svg>
  );
}

function CrossfadeVisual({
  url,
  className,
  imgClassName = "",
  animateClass = "",
  smokeColor,
  horizontalFade = false,
  scale = 1,
}: {
  url: string;
  className?: string;
  imgClassName?: string;
  animateClass?: string;
  smokeColor?: string;
  horizontalFade?: boolean;
  scale?: number;
}) {
  const [mounted, setMounted] = useState(false);
  const [currentUrl, setCurrentUrl] = useState(url);
  const [prevUrl, setPrevUrl] = useState<string | null>(null);
  const [fadeIn, setFadeIn] = useState(true);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    if (url !== currentUrl) {
      setPrevUrl(currentUrl);
      setCurrentUrl(url);
      setFadeIn(false);

      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setFadeIn(true);
        });
      });

      const timer = setTimeout(() => {
        setPrevUrl(null);
      }, 750);

      return () => {
        cancelAnimationFrame(raf);
        clearTimeout(timer);
      };
    }
  }, [url, currentUrl, mounted]);

  const horizontalFadeStyle: CSSProperties | undefined = horizontalFade
    ? {
        WebkitMaskImage:
          "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.55) 5%, black 13%, black 87%, rgba(0,0,0,0.55) 95%, transparent 100%)",
        maskImage:
          "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.55) 5%, black 13%, black 87%, rgba(0,0,0,0.55) 95%, transparent 100%)",
      }
    : undefined;

  const renderLayer = (src: string, keyPrefix: string, visible: boolean, isPrev: boolean) => (
    <div
      key={`${keyPrefix}-${src}`}
      aria-hidden={isPrev || undefined}
      className={`${
        horizontalFade
          ? isPrev
            ? "pointer-events-none absolute inset-y-0 right-0 h-full max-w-full"
            : "relative h-full max-w-full"
          : isPrev
            ? "absolute inset-0"
            : "relative h-full w-full"
      } transition-opacity duration-700 ease-in-out ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      {smokeColor && (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-70"
            style={{
              filter: `drop-shadow(0 0 20px color-mix(in srgb, ${smokeColor} 72%, transparent)) drop-shadow(0 0 9px color-mix(in srgb, ${smokeColor} 58%, transparent)) blur(10px)`,
              ...(scale && scale !== 1 ? { transform: `scale(${scale})` } : {}),
            }}
          >
            <img
              src={src}
              alt=""
              aria-hidden
              suppressHydrationWarning
              className={`h-full w-full object-contain ${imgClassName} ${animateClass}`}
              style={horizontalFadeStyle}
            />
          </div>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-80"
            style={{
              filter: `drop-shadow(0 0 5px color-mix(in srgb, ${smokeColor} 85%, transparent)) drop-shadow(0 0 12px color-mix(in srgb, ${smokeColor} 55%, transparent)) blur(3.5px)`,
              ...(scale && scale !== 1 ? { transform: `scale(${scale})` } : {}),
            }}
          >
            <img
              src={src}
              alt=""
              aria-hidden
              suppressHydrationWarning
              className={`h-full w-full object-contain ${imgClassName} ${animateClass}`}
              style={horizontalFadeStyle}
            />
          </div>
        </>
      )}
      <div
        className={`relative z-[1] ${
          horizontalFade ? "h-full max-w-full" : "h-full w-full"
        }`}
        style={
          smokeColor || (scale && scale !== 1)
            ? {
                filter: smokeColor
                  ? `drop-shadow(0 0 6px color-mix(in srgb, ${smokeColor} 40%, transparent)) drop-shadow(0 6px 16px rgba(0,0,0,0.92))`
                  : undefined,
                transform: scale && scale !== 1 ? `scale(${scale})` : undefined,
              }
            : undefined
        }
      >
        <img
          src={src}
          alt=""
          loading={isPrev ? undefined : "lazy"}
          aria-hidden={isPrev || undefined}
          suppressHydrationWarning
          className={`${
            horizontalFade ? "block h-full w-auto max-w-full" : "h-full w-full"
          } object-contain ${imgClassName} ${animateClass}`}
          style={{
            ...(smokeColor ? { filter: "brightness(1.1) contrast(1.05)" } : {}),
            ...horizontalFadeStyle,
          }}
        />
      </div>
    </div>
  );

  // No servidor, renderizamos apenas a camada atual de forma estática
  // No cliente, após montar, habilitamos o sistema de crossfade
  const displayUrl = mounted ? currentUrl : url;

  return (
    <div
      className={`relative ${
        horizontalFade ? "flex items-center justify-end" : ""
      } ${className ?? ""}`}
    >
      {mounted && prevUrl && renderLayer(prevUrl, "prev", !fadeIn, true)}
      {renderLayer(displayUrl, "curr", fadeIn, false)}
    </div>
  );
}

function TopicCard({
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
      className={`dl-noise dl-halftone relative isolate flex flex-col overflow-hidden rounded-[3px_8px_3px_6px] border border-amber-500/25 border-l-[3px] border-l-amber-500/75 bg-gradient-to-b from-amber-500/[0.06] via-[#0a0d0c] to-[#060807] shadow-[inset_0_0_32px_rgba(0,0,0,0.6),0_14px_34px_rgba(0,0,0,0.65)] ${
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

          <h4 className="truncate font-deadlock text-sm sm:text-base font-black uppercase tracking-wider text-[#f4efe6]">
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


interface Props {
  notes: SteamPatchNote[];
  heroLinks: Record<string, PatchHeroRef>;
  itemLinks: Record<string, PatchItemRef>;
  wikiByGid: Record<string, WikiPatchClassificationView>;
  initialPatchId?: string;
  initialTranslations?: Record<string, PatchNoteTranslationResponse>;
}

type CategoryFilter = "all" | "balance" | "feature";
type LanguageMode = "pt" | "en";

type BulletBlock = Extract<PatchNoteBlock, { type: "bullet" }>;

interface HeroBulletEntry {
  block: BulletBlock;
  originalPlain: string;
  skipChars: number;
}

interface HeroAbilitySubGroup {
  ability: PatchHeroAbilityRef | null;
  entries: HeroBulletEntry[];
}

interface ItemBulletEntry {
  block: BulletBlock;
  originalPlain: string;
  skipChars: number;
  nested: boolean;
}

interface GeneralBulletEntry {
  block: BulletBlock;
  originalPlain: string;
  nested: boolean;
  topicPrefix: string | null;
  hasColonPrefix: boolean;
}

type EditorialNode =
  | { kind: "quote"; blocks: PatchNoteBlock[] }
  | { kind: "section"; id: string; title: string }
  | { kind: "heading"; text: string }
  | { kind: "divider" }
  | { kind: "image"; src: string; alt: string; href?: string }
  | { kind: "paragraph"; block: Extract<PatchNoteBlock, { type: "paragraph" }> }
  | {
      kind: "hero-card";
      hero: PatchHeroRef;
      baseEntries: HeroBulletEntry[];
      abilityGroups: HeroAbilitySubGroup[];
      totalCount: number;
    }
  | {
      kind: "item-card";
      item: PatchItemRef;
      entries: ItemBulletEntry[];
    }
  | {
      kind: "topic-card";
      topic: string;
      entries: GeneralBulletEntry[];
    }
  | {
      kind: "bullet-panel";
      entries: GeneralBulletEntry[];
    };

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatFullDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function getRunsPlainText(runs: PatchNoteInline[]): string {
  return runs.map((r) => r.text).join("");
}

function cleanPatchTitle(title: string): string {
  let cleaned = title.replace(/\s*[-–—]\s*\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}\s*$/, "");
  if (cleaned.includes("\n")) {
    const parts = cleaned
      .split("\n")
      .map((p) => p.trim())
      .filter(Boolean);
    cleaned = parts[0] || cleaned;
  }
  return cleaned.trim();
}

function normalizeAbilityKey(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 3;
  const dp = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i += 1) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j += 1) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) dp[j] = prev;
      else dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      prev = temp;
    }
  }
  return dp[n];
}

function matchHeroAbility(
  abilities: PatchHeroAbilityRef[],
  candidate: string,
): PatchHeroAbilityRef | null {
  const norm = normalizeAbilityKey(candidate);
  if (norm.length < 3) return null;

  for (const ab of abilities) {
    if (normalizeAbilityKey(ab.nameEn) === norm || normalizeAbilityKey(ab.namePt) === norm) {
      return ab;
    }
  }
  if (norm.length >= 6) {
    for (const ab of abilities) {
      const abNorm = normalizeAbilityKey(ab.nameEn);
      if (abNorm.length >= 6 && editDistance(norm, abNorm) <= 2) {
        return ab;
      }
    }
  }
  return null;
}

function stripLeadingPrefix(text: string, maxColon = 40): string {
  const colonIdx = text.indexOf(":");
  if (colonIdx > 0 && colonIdx <= maxColon) {
    return text.slice(colonIdx + 1).trim();
  }
  return text;
}

function stripAbilityDashPrefix(text: string): string {
  const dashIdx = text.indexOf(" - ");
  if (dashIdx > 0 && dashIdx <= 48) {
    return text.slice(dashIdx + 3).trim();
  }
  return text;
}

function renderHighlightedText(text: string, query: string): ReactNode {
  if (!query) return text;
  const lowerText = text.toLowerCase();
  const lowerQuery = query.toLowerCase();
  const parts: ReactNode[] = [];
  let cursor = 0;
  let matchIdx = lowerText.indexOf(lowerQuery, cursor);

  while (matchIdx !== -1) {
    if (matchIdx > cursor) {
      parts.push(text.slice(cursor, matchIdx));
    }
    parts.push(
      <mark
        key={`${matchIdx}-${cursor}`}
        className="rounded-[2px] bg-amber-400/25 px-0.5 text-amber-200"
      >
        {text.slice(matchIdx, matchIdx + query.length)}
      </mark>,
    );
    cursor = matchIdx + query.length;
    matchIdx = lowerText.indexOf(lowerQuery, cursor);
  }

  if (cursor < text.length) parts.push(text.slice(cursor));
  return parts.length > 0 ? parts : text;
}

function ArrowRightSvg({ className = "mx-1.5 inline h-3 w-3 text-amber-400" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      className={className}
      fill="currentColor"
    >
      <path
        fillRule="evenodd"
        d="M1 8a.75.75 0 0 1 .75-.75h9.793L8.27 4.03a.75.75 0 0 1 1.06-1.06l4.5 4.5a.75.75 0 0 1 0 1.06l-4.5 4.5a.75.75 0 0 1-1.06-1.06l3.273-3.22H1.75A.75.75 0 0 1 1 8Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function expandTierLabels(text: string): string {
  return text.replace(/\bT([123])\b/g, "Tier $1");
}

function renderStatTransitions(text: string, highlight: string): ReactNode {
  const source = expandTierLabels(text);
  // Destaca transições explícitas (ex: 57.8%->54.7%, from 28s to 29s, de 28s para 29s, +1s -> +1,25s, 26 -> 18 + 0,3)
  const regex =
    /([+\-~]?\d[\d.,/%]*(?:\s*\+\s*\d[\d.,/%]*)?[a-zA-Z%]*)\s*(?:->|⇒)\s*([+\-~]?\d[\d.,/%]*(?:\s*\+\s*\d[\d.,/%]*)?[a-zA-Z%]*)|(\b(?:from|de)\s+)([+\-~0-9"][^;()\-]{0,40}?(?=\s+(?:to|para)\b))\s+(?:to|para)\s+((?:~?[+\-]?\d[\d.,/+\%\w\s-]*?(?:\s*\+\s*\d[\d.,/%]*[a-zA-Z%]*)?(?=$|(?![.,]\d)[.,;)\s]|(?=\s+(?:em|no|na|durante|por|quando|para|de)\b))|["“][^"”]{2,45}["”]))(?=$|(?![.,]\d)[.,;)\s]|(?=\s+(?:em|no|na|durante|por|quando|para|de)\b))/gi;

  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null = regex.exec(source);

  while (match !== null) {
    const start = match.index;
    const end = regex.lastIndex;

    if (match[1] !== undefined && match[2] !== undefined) {
      if (start > lastIndex) {
        nodes.push(
          <Fragment key={`t-${lastIndex}`}>
            {renderHighlightedText(source.slice(lastIndex, start), highlight)}
          </Fragment>,
        );
      }
      nodes.push(
        <span key={`d-${start}`} className="inline-flex items-center whitespace-nowrap">
          <span className="text-neutral-400">
            {renderHighlightedText(match[1], highlight)}
          </span>
          <ArrowRightSvg />
          <strong className="font-bold text-[#f4efe6]">
            {renderHighlightedText(match[2], highlight)}
          </strong>
        </span>,
      );
      lastIndex = end;
      match = regex.exec(source);
      continue;
    }

    const prep = match[3] ?? "";
    const oldVal = (match[4] ?? "").trim();
    const newVal = (match[5] ?? "").trim();
    const validOld =
      oldVal.length > 0 &&
      (/\d/.test(oldVal) || /^["“]/.test(oldVal)) &&
      !/\bup$/i.test(oldVal);

    if (!validOld || !newVal) {
      match = regex.exec(source);
      continue;
    }

    if (start > lastIndex) {
      nodes.push(
        <Fragment key={`t-${lastIndex}`}>
          {renderHighlightedText(source.slice(lastIndex, start), highlight)}
        </Fragment>,
      );
    }

    const keepTogether = oldVal.length + newVal.length <= 24;
    nodes.push(
      <Fragment key={`f-${start}`}>
        {renderHighlightedText(prep, highlight)}
        <span
          className={
            keepTogether ? "inline-flex items-center whitespace-nowrap" : "inline"
          }
        >
          <span className="text-neutral-400">
            {renderHighlightedText(oldVal, highlight)}
          </span>
          <ArrowRightSvg />
          <strong className="font-bold text-[#f4efe6]">
            {renderHighlightedText(newVal, highlight)}
          </strong>
        </span>
      </Fragment>,
    );

    lastIndex = end;
    match = regex.exec(source);
  }

  if (lastIndex === 0) return renderHighlightedText(source, highlight);
  if (lastIndex < source.length) {
    nodes.push(
      <Fragment key={`t-${lastIndex}`}>
        {renderHighlightedText(source.slice(lastIndex), highlight)}
      </Fragment>,
    );
  }
  return nodes;
}

function renderFormattedLine(text: string, highlight: string): ReactNode {
  return renderStatTransitions(text, highlight);
}

function renderRuns(
  runs: PatchNoteInline[],
  highlight: string,
  skipChars = 0,
): ReactNode {
  let remainingSkip = skipChars;
  let checkedTier = false;

  return runs.map((run, idx) => {
    let text = run.text;
    if (remainingSkip > 0) {
      if (text.length <= remainingSkip) {
        remainingSkip -= text.length;
        return null;
      }
      text = text.slice(remainingSkip);
      remainingSkip = 0;
    }

    if (run.type === "link") {
      return (
        <a
          key={idx}
          href={run.href}
          target="_blank"
          rel="noopener noreferrer"
          className={`text-amber-400 underline decoration-amber-500/40 underline-offset-2 hover:text-amber-300 ${
            run.bold ? "font-bold" : ""
          } ${run.italic ? "italic" : ""}`}
        >
          {renderHighlightedText(text, highlight)}
        </a>
      );
    }

    let content: ReactNode;
    if (!checkedTier && text.trim().length > 0) {
      checkedTier = true;
      const trimmedLeading = text.trimStart();
      content = renderFormattedLine(trimmedLeading, highlight);
    } else {
      content = renderStatTransitions(text, highlight);
    }

    if (run.bold) content = <strong className="font-bold text-[#f4efe6]">{content}</strong>;
    if (run.italic) content = <em className="italic text-neutral-200">{content}</em>;
    if (run.underline) content = <span className="underline underline-offset-2">{content}</span>;
    return <Fragment key={idx}>{content}</Fragment>;
  });
}

function HighlightTip({
  title,
  titleClass = "",
  titleStyle,
  subtitle,
  thumb,
  accent,
  counters,
  previews,
}: {
  title: string;
  titleClass?: string;
  titleStyle?: CSSProperties;
  subtitle?: string;
  thumb: string | null;
  accent: string;
  counters: ImpactCounters;
  previews: HighlightPreview[];
}) {
  const total = counters.buffs + counters.nerfs + counters.adjs + counters.fixes;
  const hidden = total - previews.length;

  return (
    <div
      className="lp-tip-open pointer-events-none absolute bottom-full left-1/2 isolate z-30 mb-2 w-80 overflow-hidden rounded-[6px] border border-white/15 bg-[#0b0e0d] text-left shadow-[0_18px_40px_rgba(0,0,0,0.7)]"
      style={
        {
          borderTopColor: accent,
          borderLeftColor: accent,
          borderRightColor: accent,
          borderTopWidth: "2px",
          borderLeftWidth: "2px",
          borderRightWidth: "2px",
        } as CSSProperties
      }
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-15"
        style={{
          backgroundImage: `url(${PATCH_TEXTURES.cardBacker})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      {subtitle && (
        <div className="flex items-center gap-2.5 border-b border-white/10 px-3 py-2.5">
          {thumb && (
            <img
              src={thumb}
              alt=""
              className="h-9 w-9 shrink-0 rounded-[4px] border object-cover object-top"
              style={{ borderColor: accent }}
            />
          )}
          <div className="min-w-0 flex-1">
            <p
              className={`truncate font-deadlock text-sm font-black leading-tight ${titleClass}`}
              style={titleStyle}
            >
              {title}
            </p>
            <p className="truncate text-[10px] font-medium text-neutral-400">{subtitle}</p>
          </div>
        </div>
      )}

      <ul className="space-y-3 px-3.5 py-3">
        {previews.map((p, i) => (
          <li
            key={i}
            className="flex items-start gap-2.5 text-xs leading-snug text-neutral-200"
          >
            {(() => {
              const icon = p.ability?.image ?? getPatchStatIcon(p.text);
              if (!icon) return null;
              const prev = previews[i - 1];
              if (p.ability?.image && prev?.ability?.image === p.ability.image) {
                return <div aria-hidden className="h-0 w-10 shrink-0" />;
              }
              return (
                <img
                  src={icon}
                  alt=""
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                  className={
                    p.ability?.image
                      ? "h-10 w-10 shrink-0 rounded-[4px] border border-white/25 bg-black/80 object-contain p-0.5 shadow-[0_2px_8px_rgba(0,0,0,0.6)]"
                      : "h-6 w-10 shrink-0 object-contain p-1"
                  }
                />
              );
            })()}
            <div
              className={`min-w-0 flex-1 line-clamp-3 border-l-2 pl-2.5 ${
                p.impact ? WIKI_BADGE_META[p.impact].ringClass : "border-white/15"
              }`}
            >
              {renderFormattedLine(p.text, "")}
            </div>
          </li>
        ))}
      </ul>

      {hidden > 0 && (
        <div className="flex items-center gap-3 border-t border-white/10 bg-black/50 px-4 py-3">
          <span
            className="rounded-[4px] border px-2 py-1 text-[11px] font-black leading-none"
            style={{ borderColor: accent, color: accent }}
          >
            +{hidden}
          </span>
          <span className="text-[11px] font-semibold uppercase leading-none tracking-[0.12em] text-neutral-400">
            {hidden === 1 ? "alteração" : "alterações"} no card
          </span>
        </div>
      )}
    </div>
  );
}

function HighlightTileBox({
  style,
  tooltip,
  children,
}: {
  style?: CSSProperties;
  tooltip: ReactNode;
  children: ReactNode;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className="group relative w-full"
      style={style}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {children}
      {hovered && tooltip}
    </div>
  );
}

export default function PatchNotesClient({
  wikiByGid,
  notes,
  heroLinks,
  itemLinks,
  initialPatchId,
  initialTranslations,
}: Props) {
  const [selectedId, setSelectedId] = useState<string>(() => {
    if (initialPatchId && notes.some((n) => n.id === initialPatchId)) {
      return initialPatchId;
    }
    return notes[0]?.id ?? "";
  });
  const [listSearch, setListSearch] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [noteSearch, setNoteSearch] = useState("");
  const [copied, setCopied] = useState(false);
  const [lang, setLang] = useState<LanguageMode>("pt");
  const [translationsByGid, setTranslationsByGid] = useState<
    Record<string, PatchNoteTranslationResponse>
  >(() => initialTranslations ?? {});
  const [failedGids, setFailedGids] = useState<Record<string, boolean>>({});
  const [delayedLoadingGid, setDelayedLoadingGid] = useState<string | null>(null);
  const [isExportingHighlights, setIsExportingHighlights] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);



  const [activeAbility, setActiveAbility] = useState<{
    hero: PatchHeroRef;
    ability: PatchHeroAbilityRef;
    x: number;
    y: number;
    closing: boolean;
  } | null>(null);
  const [abilitiesCache, setAbilitiesCache] = useState<Record<number, HeroAbilityFull[]>>({});
  const abilityCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abilityTooltipRef = useRef<HTMLDivElement | null>(null);

  const [highlightedTarget, setHighlightedTarget] = useState<{
    id: string;
    token: number;
  } | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    // @ts-ignore
    window.addEventListener("mousedown", handleClickOutside);
    return () => {
      // @ts-ignore
      window.removeEventListener("mousedown", handleClickOutside);
    };
  }, [menuOpen]);

  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearCardHighlight = () => {
    if (highlightTimerRef.current) {
      clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }
    setHighlightedTarget(null);
  };

  const handleJumpToPatchCard = (
    e: MouseEvent<HTMLAnchorElement>,
    targetId: string,
  ) => {
    if (typeof window === "undefined") return;
    const targetEl = document.getElementById(targetId);
    if (!targetEl) return;

    e.preventDefault();
    if (highlightTimerRef.current) {
      clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }

    // Remove qualquer destaque anterior imediatamente
    setHighlightedTarget(null);
    window.history.replaceState(null, "", `#${targetId}`);

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    targetEl.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });

    if (reduceMotion) {
      // Sem animação de scroll, ativa o brilho após 500ms
      highlightTimerRef.current = setTimeout(() => {
        setHighlightedTarget({ id: targetId, token: Date.now() });
        highlightTimerRef.current = setTimeout(() => {
          setHighlightedTarget(null);
          highlightTimerRef.current = null;
        }, 2200);
      }, 500);
    } else {
      // Estima a duração do scroll suave com base na distância (ex: ~400ms a 700ms)
      const distance = Math.abs(targetEl.getBoundingClientRect().top);
      const scrollDuration = Math.min(700, Math.max(350, distance * 0.4));

      // Termina o scroll + 500ms de atraso solicitado
      const totalDelay = scrollDuration + 500;

      highlightTimerRef.current = setTimeout(() => {
        setHighlightedTarget({ id: targetId, token: Date.now() });
        highlightTimerRef.current = setTimeout(() => {
          setHighlightedTarget(null);
          highlightTimerRef.current = null;
        }, 2200);
      }, totalDelay);
    }
  };

  const handleExportHighlights = async () => {
    if (!activeNote || isExportingHighlights) return;
    setIsExportingHighlights(true);
    try {
      const dateLabel = formatFullDate(activeNote.publishedAt);
      const patchTitle = cleanPatchTitle(activeDisplayTitle);

      await exportPatchHighlightsToPng({
        patchTitle,
        dateLabel,
        bands: patchHighlights.bands.map((b) => ({
          kind: b.kind,
          title: b.title,
          items: Object.values(b.itemsBySlot).flat().map(it => ({
            className: it.item.className,
            name: it.item.nameEn,
            imageUrl: it.item.image,
            slot: it.item.slot
          })),
          heroes: b.heroes.map((h) => ({
            id: h.hero?.id ?? 0,
            name: h.name,
            imageUrl:
              b.kind === "buff"
                ? (h.hero?.gloatImage ?? h.hero?.portrait ?? h.hero?.image)
                : b.kind === "nerf"
                  ? (h.hero?.critImage ?? h.hero?.portrait ?? h.hero?.image)
                  : (h.hero?.portrait ?? h.hero?.image),
            bgUrl: h.hero?.bg,
            rgb: h.hero?.rgb,
          })),
        })),
      });
    } catch (err) {
      console.error("Falha ao exportar destaques:", err);
    } finally {
      setIsExportingHighlights(false);
    }
  };


  const closeAbilityTooltip = () => {
    if (abilityCloseTimerRef.current) {
      clearTimeout(abilityCloseTimerRef.current);
    }
    setActiveAbility((prev) => (prev && !prev.closing ? { ...prev, closing: true } : prev));
    abilityCloseTimerRef.current = setTimeout(() => {
      setActiveAbility(null);
      abilityCloseTimerRef.current = null;
    }, 140);
  };

  const handleAbilityClick = async (
    hero: PatchHeroRef,
    ab: PatchHeroAbilityRef,
    el: HTMLElement,
  ) => {
    const isSameOpen =
      activeAbility &&
      !activeAbility.closing &&
      activeAbility.hero.id === hero.id &&
      activeAbility.ability.nameEn === ab.nameEn;

    if (isSameOpen) {
      closeAbilityTooltip();
      return;
    }

    if (abilityCloseTimerRef.current) {
      clearTimeout(abilityCloseTimerRef.current);
      abilityCloseTimerRef.current = null;
    }

    const rect = el.getBoundingClientRect();
    setActiveAbility({
      hero,
      ability: ab,
      x: rect.left + rect.width / 2,
      y: rect.top,
      closing: false,
    });

    if (!abilitiesCache[hero.id]) {
      try {
        const data = await getHeroAbilities(hero.id, hero.items);
        setAbilitiesCache((prev) => ({ ...prev, [hero.id]: data }));
      } catch (err) {
        console.error("Failed to fetch abilities", err);
      }
    }
  };

  const hasActiveAbility = activeAbility !== null;
  useEffect(() => {
    if (!hasActiveAbility) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (abilityTooltipRef.current?.contains(target)) return;
      if (target instanceof Element && target.closest("[data-ability-trigger]")) return;
      closeAbilityTooltip();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAbilityTooltip();
    };
    window.addEventListener("scroll", closeAbilityTooltip, { passive: true });
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("scroll", closeAbilityTooltip);
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [hasActiveAbility]);

  useEffect(() => {
    return () => {
      if (abilityCloseTimerRef.current) clearTimeout(abilityCloseTimerRef.current);
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, []);

  const filteredNotes = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    return notes.filter((n) => {
      if (category !== "all" && n.category !== category) return false;
      if (!q) return true;
      const tr = translationsByGid[n.id];
      const ptMatch =
        tr &&
        (tr.titlePt.toLowerCase().includes(q) ||
          Object.values(tr.translations).some((v) => v.toLowerCase().includes(q)));
      return (
        n.title.toLowerCase().includes(q) ||
        n.plainText.toLowerCase().includes(q) ||
        Boolean(ptMatch)
      );
    });
  }, [notes, listSearch, category, translationsByGid]);

  const activeNote =
    notes.find((n) => n.id === selectedId) ?? filteredNotes[0] ?? notes[0] ?? null;
  const activeGid = activeNote?.id ?? "";
  const activeCached = activeGid ? translationsByGid[activeGid] : undefined;
  const activeFailed = activeGid ? Boolean(failedGids[activeGid]) : false;

  useEffect(() => {
    if (!activeGid || activeCached || activeFailed) return;
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    const timer = setTimeout(() => {
      if (!cancelled) setDelayedLoadingGid(activeGid);
    }, 400);

    const attempt = (n: number) => {
      void getPatchNoteTranslation(activeGid).then((res) => {
        if (cancelled) return;
        if (!res && n < 6) {
          retryTimer = setTimeout(() => attempt(n + 1), 8000);
          return;
        }
        clearTimeout(timer);
        setDelayedLoadingGid((cur) => (cur === activeGid ? null : cur));
        if (!res || !res.available) {
          setFailedGids((prev) => ({ ...prev, [activeGid]: true }));
          return;
        }
        setTranslationsByGid((prev) => ({ ...prev, [activeGid]: res }));
      });
    };
    attempt(0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      clearTimeout(retryTimer);
    };
  }, [activeGid, activeCached, activeFailed]);

  const isTranslating = Boolean(activeGid && !activeCached && !activeFailed);
  const isDelayedTranslating = isTranslating && delayedLoadingGid === activeGid;
  const isWaitingPt = lang === "pt" && isDelayedTranslating;
  const activeTranslation = lang === "pt" && activeCached?.available ? activeCached : null;

  const translateText = (original: string): string | null => {
    if (!activeTranslation) return null;
    const key = original.trim();
    if (activeTranslation.translations[key]) {
      return activeTranslation.translations[key];
    }
    if (activeTranslation.translations[`-- ${key}`]) {
      return activeTranslation.translations[`-- ${key}`].replace(/^--\s+/, "").trim();
    }
    if (activeTranslation.translations[`${key}:`]) {
      return activeTranslation.translations[`${key}:`].replace(/:$/, "").trim();
    }
    return null;
  };

  const translateSectionTitle = (title: string): string => {
    const tr = translateText(title);
    if (tr) return tr;
    if (lang === "pt") {
      const k = title.trim().toLowerCase();
      if (k === "general") return "Geral";
      if (k === "heroes") return "Heróis";
      if (k === "items") return "Itens";
      if (k === "bug fixes") return "Correções de Bugs";
    }
    return title;
  };

  const visibleBlocks = useMemo(() => {
    if (!activeNote) return [];
    const q = noteSearch.trim().toLowerCase();
    if (!q) return activeNote.blocks;

    // Mantém cabeçalhos de seção apenas quando há ao menos um bloco correspondente abaixo
    const result: PatchNoteBlock[] = [];
    let pendingSection: PatchNoteBlock | null = null;

    for (const block of activeNote.blocks) {
      if (block.type === "section") {
        pendingSection = block;
        continue;
      }
      if (block.type === "divider" || block.type === "image") continue;

      const originalText =
        block.type === "heading" ? block.text : getRunsPlainText(block.runs);
      const trimmed = originalText.trim();
      const ptText =
        (activeTranslation?.translations[trimmed] ??
          activeTranslation?.translations[`-- ${trimmed}`] ??
          "") ||
        "";

      let localizedEntityName = "";
      if (block.type === "bullet") {
        const colonIdx = trimmed.indexOf(":");
        if (colonIdx > 1 && colonIdx <= 32) {
          const key = trimmed.slice(0, colonIdx).trim().toLowerCase();
          const item = itemLinks[key];
          if (item) localizedEntityName = `${item.name} ${item.nameEn}`;
        }
      }

      if (
        originalText.toLowerCase().includes(q) ||
        ptText.toLowerCase().includes(q) ||
        localizedEntityName.toLowerCase().includes(q)
      ) {
        if (pendingSection) {
          result.push(pendingSection);
          pendingSection = null;
        }
        result.push(block);
      }
    }
    return result;
  }, [activeNote, noteSearch, activeTranslation, itemLinks]);

  const patchHighlights = useMemo(() => {
    const empty = {
      heroesCount: 0,
      itemsCount: 0,
      bands: [] as PatchImpactBand[],
      heroWikiKinds: new Map<number, WikiHeroChangeKind[]>(),
      itemBandByClass: new Map<string, { band: PatchBandKind; counters: ImpactCounters }>(),
      hasClassification: false,
    };
    if (!activeNote) return empty;

    const impacts = activeCached?.impacts ?? {};
    const emptyCounters = (): ImpactCounters => ({ buffs: 0, nerfs: 0, adjs: 0, fixes: 0 });
    const getImpact = (plain: string) => {
      const k = plain.trim();
      return impacts[k] ?? impacts[`-- ${k}`];
    };
    const bump = (c: ImpactCounters, imp: "buff" | "nerf" | "adj" | "fix" | undefined) => {
      if (imp === "buff") c.buffs += 1;
      else if (imp === "nerf") c.nerfs += 1;
      else if (imp === "adj") c.adjs += 1;
      else if (imp === "fix") c.fixes += 1;
    };

    const heroSteamData = new Map<
      number,
      { hero: PatchHeroRef; counters: ImpactCounters; previews: HighlightPreview[] }
    >();
    const itemSteamData = new Map<
      string,
      { item: PatchItemRef; counters: ImpactCounters; previews: HighlightPreview[] }
    >();

    let activeItemKey: string | null = null;
    for (const block of activeNote.blocks) {
      if (block.type !== "bullet") {
        activeItemKey = null;
        continue;
      }
      const full = getRunsPlainText(block.runs);
      const imp = getImpact(full);

      if (block.nested) {
        if (activeItemKey) {
          const curItem = itemSteamData.get(activeItemKey);
          if (curItem) bump(curItem.counters, imp);
        }
        continue;
      }

      const colonIdx = full.indexOf(":");
      if (colonIdx <= 1 || colonIdx > 32) {
        activeItemKey = null;
        continue;
      }

      const key = full.slice(0, colonIdx).trim().toLowerCase();
      const translatedFull =
        lang === "pt" && activeCached?.available
          ? activeCached.translations[full.trim()] ?? full
          : full;
      const heroForLine = heroLinks[key];
      const restOfLine = full.slice(colonIdx + 1).trim();
      const lineDashIdx = restOfLine.indexOf(" - ");
      const lineAbility =
        heroForLine && lineDashIdx > 0 && lineDashIdx <= 44
          ? matchHeroAbility(heroForLine.abilities, restOfLine.slice(0, lineDashIdx).trim())
          : null;
      const previewLine: HighlightPreview = {
        text: lineAbility
          ? stripAbilityDashPrefix(stripLeadingPrefix(translatedFull))
          : stripLeadingPrefix(translatedFull),
        impact: imp,
        ability: lineAbility,
      };

      const hero = heroLinks[key];
      if (hero) {
        activeItemKey = null;
        let rec = heroSteamData.get(hero.id);
        if (!rec) {
          rec = { hero, counters: emptyCounters(), previews: [] };
          heroSteamData.set(hero.id, rec);
        }
        bump(rec.counters, imp);
        if (rec.previews.length < 5) rec.previews.push(previewLine);
        continue;
      }

      const item = itemLinks[key];
      if (item) {
        activeItemKey = item.className;
        let rec = itemSteamData.get(item.className);
        if (!rec) {
          rec = { item, counters: emptyCounters(), previews: [] };
          itemSteamData.set(item.className, rec);
        }
        bump(rec.counters, imp);
        if (rec.previews.length < 5) rec.previews.push(previewLine);
        continue;
      }

      activeItemKey = null;
    }

    const resolveHero = (rawName: string): PatchHeroRef | null => {
      const k = rawName.trim().toLowerCase();
      return (
        heroLinks[k] ??
        heroLinks[k.replace(/^the\s+/i, "")] ??
        heroLinks[`the ${k}`] ??
        null
      );
    };

    const wikiRow = wikiByGid[activeNote.id];
    const heroWikiKinds = new Map<number, WikiHeroChangeKind[]>();
    const heroBandByKey = new Map<string, { band: PatchBandKind; entry: HighlightHeroEntry }>();

    if (wikiRow) {
      const buckets: Array<{ kind: WikiHeroChangeKind; band: PatchBandKind; names: string[] }> = [
        { kind: "nerf", band: "nerf", names: wikiRow.nerfs },
        { kind: "buff", band: "buff", names: wikiRow.buffs },
        { kind: "adj", band: "adj", names: wikiRow.adjs },
        { kind: "fix", band: "adj", names: wikiRow.fixes },
        { kind: "new", band: "new", names: wikiRow.newHeroes },
      ];

      for (const bucket of buckets) {
        for (const rawName of bucket.names) {
          const hero = resolveHero(rawName);
          const entryKey = hero ? `id:${hero.id}` : `raw:${rawName.toLowerCase()}`;
          if (hero) {
            const list = heroWikiKinds.get(hero.id) ?? [];
            if (!list.includes(bucket.kind)) {
              list.push(bucket.kind);
              heroWikiKinds.set(hero.id, list);
            }
          }
          if (!heroBandByKey.has(entryKey)) {
            const steamRec = hero ? heroSteamData.get(hero.id) : undefined;
            heroBandByKey.set(entryKey, {
              band: bucket.band,
              entry: {
                key: entryKey,
                name: hero?.name ?? rawName,
                hero,
                inPatchBody: Boolean(steamRec),
                wikiKinds: hero ? heroWikiKinds.get(hero.id) ?? [bucket.kind] : [bucket.kind],
                counters: steamRec?.counters ?? emptyCounters(),
                previews: steamRec?.previews ?? [],
              },
            });
          } else if (hero) {
            const existing = heroBandByKey.get(entryKey)!;
            existing.entry.wikiKinds = heroWikiKinds.get(hero.id) ?? existing.entry.wikiKinds;
            if (existing.band !== "adj" && existing.band !== bucket.band && bucket.band !== "new") {
              existing.band = "adj";
            }
          }
        }
      }
    }

    for (const [heroId, rec] of heroSteamData.entries()) {
      const entryKey = `id:${heroId}`;
      if (heroBandByKey.has(entryKey)) continue;
      const fallbackBand: PatchBandKind =
        rec.counters.buffs > 0 && rec.counters.nerfs === 0
          ? "buff"
          : rec.counters.nerfs > 0 && rec.counters.buffs === 0
            ? "nerf"
            : "adj";
      heroBandByKey.set(entryKey, {
        band: fallbackBand,
        entry: {
          key: entryKey,
          name: rec.hero.name,
          hero: rec.hero,
          inPatchBody: true,
          wikiKinds: [],
          counters: rec.counters,
          previews: rec.previews,
        },
      });
    }

    const createBand = (kind: PatchBandKind): PatchImpactBand => {
      const meta = BAND_META[kind];
      return {
        kind,
        title: meta.title,
        headerClass: meta.headerClass,
        borderClass: meta.borderClass,
        ringClass: meta.ringClass,
        fadeClass: meta.fadeClass,
        heroes: [],
        itemsBySlot: { weapon: [], vitality: [], spirit: [] },
        itemsCount: 0,
      };
    };

    const bandMap: Record<PatchBandKind, PatchImpactBand> = {
      nerf: createBand("nerf"),
      adj: createBand("adj"),
      buff: createBand("buff"),
      new: createBand("new"),
    };

    for (const { band, entry } of heroBandByKey.values()) {
      bandMap[band].heroes.push(entry);
    }
    for (const band of Object.values(bandMap)) {
      band.heroes.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    }

    const itemBandByClass = new Map<
      string,
      { band: PatchBandKind; counters: ImpactCounters }
    >();
    for (const rec of itemSteamData.values()) {
      const band = classifyItemBand(rec.counters);
      bandMap[band].itemsBySlot[rec.item.slot].push({
        item: rec.item,
        counters: rec.counters,
        previews: rec.previews,
      });
      bandMap[band].itemsCount += 1;
      itemBandByClass.set(rec.item.className, { band, counters: rec.counters });
    }
    for (const band of Object.values(bandMap)) {
      for (const slot of ["weapon", "vitality", "spirit"] as const) {
        band.itemsBySlot[slot].sort((a, b) => {
          return a.item.nameEn.localeCompare(b.item.nameEn, "en");
        });
      }
    }

    const bands = (["buff", "nerf", "adj", "new"] as PatchBandKind[])
      .map((k) => bandMap[k])
      .filter((b) => b.heroes.length > 0 || b.itemsCount > 0);

    return {
      heroesCount: heroBandByKey.size,
      itemsCount: itemSteamData.size,
      bands,
      heroWikiKinds,
      itemBandByClass,
      hasClassification: Object.keys(impacts).length > 0 || Boolean(wikiRow),
    };
  }, [activeNote, activeCached, lang, heroLinks, itemLinks, wikiByGid]);

  const editorialNodes = useMemo((): EditorialNode[] => {
    if (!activeNote) return [];

    const generalNodes: EditorialNode[] = [];
    const heroesNodes: EditorialNode[] = [];
    const itemsNodes: EditorialNode[] = [];
    let currentBucket = generalNodes;

    // Consolidação global de cards de tópicos para permitir agrupamento de entradas não consecutivas
    const topicCardByKey = new Map<
      string,
      Extract<EditorialNode, { kind: "topic-card" }>
    >();

    const coverImg = activeNote.heroImage;
    let skippedCoverImg = false;
    let seenStructure = false;

    const pushGeneralEntries = (entries: GeneralBulletEntry[]) => {
      if (entries.length === 0) return;

      const resolveEntryTopic = (e: GeneralBulletEntry) => {
        if (e.nested) return { topic: "", visual: null as PatchTopicVisual | null };
        if (e.topicPrefix) {
          return {
            topic: e.topicPrefix,
            visual: getPatchTopicVisual(e.topicPrefix),
          };
        }
        const ptText = translateText(e.originalPlain);
        const subVisual =
          getPatchTopicVisualFromSubject(e.originalPlain) ||
          (ptText ? getPatchTopicVisualFromSubject(ptText) : null);
        return {
          topic: subVisual?.label ?? "",
          visual: subVisual,
        };
      };

      // Agrupa blocos consecutivos e consolida topic-cards do mesmo assunto na mesma execução geral
      const localNodes: EditorialNode[] = [];
      let idx = 0;
      let plainRun: GeneralBulletEntry[] = [];

      const flushPlainRun = () => {
        if (plainRun.length > 0) {
          localNodes.push({ kind: "bullet-panel", entries: plainRun });
          plainRun = [];
        }
      };

      while (idx < entries.length) {
        const current = entries[idx];
        const { topic, visual: topicVisual } = resolveEntryTopic(current);

        if (!current.nested && (topic || topicVisual)) {
          let end = idx + 1;
          while (end < entries.length) {
            const next = entries[end];
            if (next.nested) {
              end += 1;
              continue;
            }
            const nextResolved = resolveEntryTopic(next);
            const sameExplicit = Boolean(topic && nextResolved.topic === topic);
            const sameVisual = Boolean(
              topicVisual && nextResolved.visual?.key === topicVisual.key,
            );
            if (sameExplicit || sameVisual) {
              end += 1;
            } else {
              break;
            }
          }

          const slice = entries.slice(idx, end);
          const mergeKey = topicVisual
            ? `visual:${topicVisual.key}`
            : `topic:${topic.toLowerCase()}`;
          const existingCard = topicCardByKey.get(mergeKey);

          if (existingCard) {
            existingCard.entries.push(...slice);
            idx = end;
            continue;
          }

          const primaryCount = slice.filter((e) => !e.nested).length;

          if (topicVisual || primaryCount >= 2) {
            flushPlainRun();
            const card: Extract<EditorialNode, { kind: "topic-card" }> = {
              kind: "topic-card",
              topic: current.hasColonPrefix ? topic : (topicVisual?.label || topic),
              entries: slice,
            };
            topicCardByKey.set(mergeKey, card);
            localNodes.push(card);
            idx = end;
            continue;
          }
        }
        plainRun.push(current);
        idx += 1;
      }

      flushPlainRun();
      currentBucket.push(...localNodes);
    };

    let i = 0;
    const blocks = visibleBlocks;

    // Bloco inicial antes da primeira seção/título em notas de atualização vira caixa de citação editorial
    if (!noteSearch.trim() && activeNote.category === "balance") {
      const introBlocks: PatchNoteBlock[] = [];
      while (i < blocks.length) {
        const b = blocks[i];
        if (
          b.type === "section" ||
          b.type === "heading" ||
          b.type === "divider"
        ) {
          break;
        }
        if (b.type === "image") {
          if (coverImg && !skippedCoverImg && b.src === coverImg) {
            skippedCoverImg = true;
            i += 1;
            continue;
          }
          break;
        }
        if (b.type === "bullet" || b.type === "paragraph") {
          const plain = getRunsPlainText(b.runs);
          if (isPatchNoteChangeText(plain)) {
            break;
          }
          introBlocks.push(b);
          i += 1;
          if (introBlocks.length >= 2) break;
        } else {
          break;
        }
      }
      if (introBlocks.length > 0) {
        generalNodes.push({ kind: "quote", blocks: introBlocks });
      }
    }

    while (i < blocks.length) {
      const b = blocks[i];

      if (b.type === "section") {
        seenStructure = true;
        const t = b.title.toLowerCase();
        if (t.includes("hero") || t.includes("heró")) {
          currentBucket = heroesNodes;
        } else if (t.includes("item") || t.includes("ite")) {
          currentBucket = itemsNodes;
        } else {
          currentBucket = generalNodes;
        }
        currentBucket.push({ kind: "section", id: b.id, title: b.title });
        i += 1;
        continue;
      }

      if (b.type === "heading") {
        seenStructure = true;
        currentBucket.push({ kind: "heading", text: b.text });
        i += 1;
        continue;
      }

      if (b.type === "divider") {
        currentBucket.push({ kind: "divider" });
        i += 1;
        continue;
      }

      if (b.type === "image") {
        if (coverImg && !skippedCoverImg && b.src === coverImg) {
          skippedCoverImg = true;
          i += 1;
          continue;
        }
        currentBucket.push({ kind: "image", src: b.src, alt: b.alt, href: b.href });
        i += 1;
        continue;
      }

      if (b.type === "paragraph") {
        const plain = getRunsPlainText(b.runs).trim();
        if (!seenStructure && !noteSearch.trim() && i < 2 && plain.length < 480) {
          generalNodes.push({ kind: "quote", blocks: [b] });
        } else {
          currentBucket.push({ kind: "paragraph", block: b });
        }
        i += 1;
        continue;
      }

      // Bullet: verifica se inicia um card de Herói ou Item
      const full = getRunsPlainText(b.runs);
      const colonIdx = !b.nested ? full.indexOf(":") : -1;
      const prefixKey =
        colonIdx > 1 && colonIdx <= 32
          ? full.slice(0, colonIdx).trim().toLowerCase()
          : "";
      const matchedHero = prefixKey ? heroLinks[prefixKey] : undefined;
      const matchedItem = !matchedHero && prefixKey ? itemLinks[prefixKey] : undefined;

      if (matchedHero) {
        seenStructure = true;
        const baseEntries: HeroBulletEntry[] = [];
        const abilityGroups: HeroAbilitySubGroup[] = [];
        const abilityGroupByKey = new Map<string, HeroAbilitySubGroup>();
        let totalCount = 0;

        while (i < blocks.length) {
          const cur = blocks[i];
          if (cur.type !== "bullet") break;
          const curFull = getRunsPlainText(cur.runs);
          const curColon = !cur.nested ? curFull.indexOf(":") : -1;
          const curKey =
            curColon > 1 && curColon <= 32
              ? curFull.slice(0, curColon).trim().toLowerCase()
              : "";
          if (!cur.nested && heroLinks[curKey]?.id !== matchedHero.id) break;

          const skipChars = cur.nested ? 0 : curColon + 1;
          const remainder = curFull.slice(skipChars).trim();
          const dashIdx = remainder.indexOf(" - ");
          let matchedAbility: PatchHeroAbilityRef | null = null;

          if (!cur.nested && dashIdx > 0 && dashIdx <= 44) {
            const abilityCandidate = remainder.slice(0, dashIdx).trim();
            matchedAbility = matchHeroAbility(matchedHero.abilities, abilityCandidate);
          }

          const entry: HeroBulletEntry = {
            block: cur,
            originalPlain: curFull,
            skipChars: matchedAbility ? skipChars + 1 + dashIdx + 3 : skipChars,
          };

          if (matchedAbility) {
            const gKey = matchedAbility.nameEn.toLowerCase();
            let grp = abilityGroupByKey.get(gKey);
            if (!grp) {
              grp = { ability: matchedAbility, entries: [] };
              abilityGroupByKey.set(gKey, grp);
              abilityGroups.push(grp);
            }
            grp.entries.push(entry);
          } else {
            baseEntries.push(entry);
          }

          totalCount += 1;
          i += 1;
        }

        heroesNodes.push({
          kind: "hero-card",
          hero: matchedHero,
          baseEntries,
          abilityGroups,
          totalCount,
        });
        continue;
      }

      if (matchedItem) {
        seenStructure = true;
        const entries: ItemBulletEntry[] = [];

        while (i < blocks.length) {
          const cur = blocks[i];
          if (cur.type !== "bullet") break;
          const curFull = getRunsPlainText(cur.runs);
          if (cur.nested) {
            entries.push({
              block: cur,
              originalPlain: curFull,
              skipChars: 0,
              nested: true,
            });
            i += 1;
            continue;
          }

          const curColon = curFull.indexOf(":");
          const curKey =
            curColon > 1 && curColon <= 32
              ? curFull.slice(0, curColon).trim().toLowerCase()
              : "";
          if (itemLinks[curKey]?.className !== matchedItem.className) break;

          entries.push({
            block: cur,
            originalPlain: curFull,
            skipChars: curColon + 1,
            nested: false,
          });
          i += 1;
        }

        itemsNodes.push({ kind: "item-card", item: matchedItem, entries });
        continue;
      }

      // Sequência de bullets gerais (até encontrar bloco não-bullet ou início de herói/item)
      seenStructure = true;
      const generalRun: GeneralBulletEntry[] = [];
      while (i < blocks.length) {
        const cur = blocks[i];
        if (cur.type !== "bullet") break;
        const curFull = getRunsPlainText(cur.runs);
        const curColon = !cur.nested ? curFull.indexOf(":") : -1;
        const curKey =
          curColon > 1 && curColon <= 32
            ? curFull.slice(0, curColon).trim().toLowerCase()
            : "";
        if (!cur.nested && (heroLinks[curKey] || itemLinks[curKey])) break;

        const hasColonPrefix = !cur.nested && curColon > 1 && curColon <= 28;
        generalRun.push({
          block: cur,
          originalPlain: curFull,
          nested: Boolean(cur.nested),
          topicPrefix: hasColonPrefix ? curFull.slice(0, curColon).trim() : null,
          hasColonPrefix,
        });
        i += 1;
      }

      pushGeneralEntries(generalRun);
    }

    // Garante cabeçalhos de seção para Minor Updates sem marcadores explícitos no BBCode
    const hasGeneralContent = generalNodes.some(
      (n) => n.kind !== "quote" && n.kind !== "divider",
    );
    if (hasGeneralContent && !generalNodes.some((n) => n.kind === "section")) {
      const insertAt = generalNodes.findIndex((n) => n.kind !== "quote");
      const secNode: EditorialNode = { kind: "section", id: "general", title: "General" };
      if (insertAt === -1) generalNodes.push(secNode);
      else generalNodes.splice(insertAt, 0, secNode);
    }
    if (heroesNodes.length > 0 && !heroesNodes.some((n) => n.kind === "section")) {
      heroesNodes.unshift({ kind: "section", id: "heroes", title: "Heroes" });
    }
    if (itemsNodes.length > 0 && !itemsNodes.some((n) => n.kind === "section")) {
      itemsNodes.unshift({ kind: "section", id: "items", title: "Items" });
    }

    return [...generalNodes, ...heroesNodes, ...itemsNodes];
  }, [activeNote, visibleBlocks, noteSearch, heroLinks, itemLinks, translateText]);

  const groupedEditorialNodes = useMemo(() => {
    const groups: { isGrid: boolean; nodes: { node: EditorialNode; idx: number }[] }[] = [];
    let currentGridGroup: { node: EditorialNode; idx: number }[] = [];

    const isSmall = (node: EditorialNode) => {
      if (node.kind === "topic-card") return node.entries.length <= 2;
      if (node.kind === "item-card") return node.entries.length <= 2;
      return false;
    };

    editorialNodes.forEach((node, idx) => {
      if (isSmall(node)) {
        currentGridGroup.push({ node, idx });
      } else {
        if (currentGridGroup.length > 0) {
          groups.push({ isGrid: currentGridGroup.length > 1, nodes: currentGridGroup });
          currentGridGroup = [];
        }
        groups.push({ isGrid: false, nodes: [{ node, idx }] });
      }
    });

    if (currentGridGroup.length > 0) {
      groups.push({ isGrid: currentGridGroup.length > 1, nodes: currentGridGroup });
    }

    return groups;
  }, [editorialNodes]);

  const sections = useMemo(
    () =>
      editorialNodes.filter(
        (n): n is Extract<EditorialNode, { kind: "section" }> => n.kind === "section",
      ),
    [editorialNodes],
  );

  const selectPatch = (id: string) => {
    clearCardHighlight();
    setSelectedId(id);
    setNoteSearch("");
    setCopied(false);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (notes[0]?.id === id) url.searchParams.delete("patch");
      else url.searchParams.set("patch", id);
      window.history.replaceState(null, "", url.toString());
    }
  };

  const copyShareLink = async () => {
    if (!activeNote || typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.searchParams.set("patch", activeNote.id);
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const renderInlineLinksRow = (runs: PatchNoteInline[]) => {
    const inlineLinks = runs.filter(
      (r): r is Extract<PatchNoteInline, { type: "link" }> => r.type === "link",
    );
    if (inlineLinks.length === 0) return null;
    return (
      <div className="flex flex-wrap gap-2 pt-0.5">
        {inlineLinks.map((lnk, lIdx) => (
          <a
            key={lIdx}
            href={lnk.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-amber-400 underline decoration-amber-500/40 underline-offset-2 hover:text-amber-300"
          >
            {lnk.text}
          </a>
        ))}
      </div>
    );
  };

  const latestId = notes[0]?.id;
  const activeDisplayTitle = activeNote
    ? activeTranslation?.titlePt || activeNote.title
    : "";
  const highlight = noteSearch.trim();
  const showHighlights = !highlight && !isWaitingPt && patchHighlights.bands.length > 0;

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-8 lg:p-10 space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-5">
        <div className="space-y-1.5">
          <h1 className="text-3xl md:text-5xl font-black tracking-tight text-[#f4efe6]">
            Patch <span className="text-amber-500">Notes</span>
          </h1>
          <p className="text-neutral-400 text-xs md:text-sm max-w-2xl font-medium tracking-wide">
            Notas oficiais de atualização do Deadlock publicadas na Steam, organizadas por seção, herói, habilidade e item.
          </p>
        </div>

        <Link
          href="/patches"
          className="group inline-flex w-fit shrink-0 items-center gap-2 rounded-[5px] border border-amber-500/40 bg-amber-500/10 px-4 py-2 font-deadlock text-xs font-black uppercase tracking-wider text-amber-300 transition-colors hover:border-amber-400 hover:bg-amber-500/20"
        >
          <span>Patch Tracker (Impacto)</span>
          <svg
            aria-hidden
            viewBox="0 0 16 16"
            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M1 8a.75.75 0 0 1 .75-.75h9.793L8.27 4.03a.75.75 0 0 1 1.06-1.06l4.5 4.5a.75.75 0 0 1 0 1.06l-4.5 4.5a.75.75 0 0 1-1.06-1.06l3.273-3.22H1.75A.75.75 0 0 1 1 8Z"
              clipRule="evenodd"
            />
          </svg>
        </Link>
      </header>

      {notes.length === 0 ? (
        <div className="rounded-[5px] border border-neutral-800/90 bg-[#0a0d0c]/95 p-8 text-center">
          <p className="text-sm text-rose-400">
            Não foi possível carregar as notas oficiais da Steam agora. Tente novamente em alguns minutos.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[290px_minmax(0,1fr)] gap-6 items-start">
          {/* COLUNA ESQUERDA: LISTA E BUSCA DE PATCHES */}
          <aside className="dl-noise dl-halftone relative rounded-[3px_8px_3px_6px] border border-white/12 bg-[#060807]/95 p-3.5 sm:p-4 space-y-3.5 shadow-[inset_0_0_24px_rgba(0,0,0,0.5),0_16px_36px_rgba(0,0,0,0.65)] lg:sticky lg:top-6">
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-500/50 to-transparent"
            />

            {/* Campo de Busca na Lista */}
            <div className="relative">
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-500"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="text"
                value={listSearch}
                onChange={(e) => setListSearch(e.target.value)}
                placeholder="Buscar patch, herói ou item..."
                className="w-full rounded-[5px] border border-neutral-700/80 bg-[#080b0a] py-2 pl-8 pr-7 text-xs text-[#f4efe6] placeholder:text-neutral-500 outline-none transition-all focus:border-amber-500/70 focus:shadow-[0_0_0_3px_rgba(245,158,11,0.12)]"
              />
              {listSearch && (
                <button
                  type="button"
                  onClick={() => setListSearch("")}
                  aria-label="Limpar busca"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-white cursor-pointer"
                >
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>

            {/* Filtro de Categoria Segmentado */}
            <div className="grid grid-cols-3 gap-1 rounded-[5px] border border-white/10 bg-[#080a0a] p-1">
              {(
                [
                  { id: "all", label: "Todos" },
                  { id: "balance", label: "Balance" },
                  { id: "feature", label: "Anúncios" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategory(tab.id)}
                  className={`rounded-[4px] py-1.5 font-deadlock text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                    category === tab.id
                      ? "bg-gradient-to-b from-amber-400 to-amber-500 text-black shadow-[0_2px_8px_rgba(245,158,11,0.35)]"
                      : "text-neutral-400 hover:text-neutral-100 hover:bg-white/[0.04]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Seletor compacto no mobile */}
            <div className="lg:hidden">
              <select
                value={activeNote?.id ?? ""}
                onChange={(e) => selectPatch(e.target.value)}
                className="w-full rounded-[5px] border border-neutral-700 bg-[#080b0a] px-3 py-2.5 text-xs font-bold text-[#f4efe6] outline-none focus:border-amber-500/70"
              >
                {filteredNotes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {formatShortDate(n.publishedAt)} — {n.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Lista rolável no desktop */}
            <div className="hidden lg:block lp-scroll max-h-[calc(100svh-17rem)] overflow-y-auto space-y-1.5 pr-1.5">
              {filteredNotes.length === 0 ? (
                <div className="rounded-[4px] border border-white/10 bg-[#080a0a] p-6 text-center">
                  <p className="text-xs text-neutral-500">
                    Nenhuma nota encontrada.
                  </p>
                </div>
              ) : (
                filteredNotes.map((n) => {
                  const isActive = activeNote?.id === n.id;
                  const isLatest = n.id === latestId;
                  const itemTitle =
                    lang === "pt" ? translationsByGid[n.id]?.titlePt || n.title : n.title;

                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => selectPatch(n.id)}
                      className={`group relative w-full text-left rounded-[3px_6px_3px_5px] border p-2.5 transition-all cursor-pointer space-y-1.5 ${
                        isActive
                          ? "border-amber-500/60 border-l-[3px] border-l-amber-400 bg-gradient-to-r from-amber-500/[0.14] via-[#0d1110] to-[#070908] shadow-[inset_0_0_16px_rgba(245,158,11,0.12),0_4px_16px_rgba(0,0,0,0.5)]"
                          : "border-white/[0.08] bg-[#080b0a]/90 hover:border-white/20 hover:bg-[#0c100f] shadow-[0_2px_8px_rgba(0,0,0,0.35)]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {isActive && (
                            <span
                              aria-hidden
                              className="h-1.5 w-1.5 shrink-0 rotate-45 rounded-[1px] bg-amber-400 shadow-[0_0_6px_rgba(245,158,11,0.8)]"
                            />
                          )}
                          <span className="font-mono text-[10px] text-neutral-400">
                            {formatShortDate(n.publishedAt)}
                          </span>
                        </div>

                        {isLatest && (
                          <span className="-skew-x-6 shrink-0 rounded-[3px] border border-amber-400/60 bg-amber-500/25 px-1.5 py-0.5 font-deadlock text-[8.5px] font-black uppercase tracking-wider text-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.3)]">
                            Mais recente
                          </span>
                        )}
                      </div>

                      <p
                        className={`text-xs leading-snug line-clamp-2 transition-colors ${
                          isActive
                            ? "font-black text-amber-300 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]"
                            : "font-semibold text-neutral-200 group-hover:text-white"
                        }`}
                      >
                        {cleanPatchTitle(itemTitle)}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* COLUNA DIREITA: EDITORIAL PATCH NOTES */}
          {activeNote && (
            <article className="min-w-0 space-y-6">
              {/* CABEÇALHO EDITORIAL + BANNER OPCIONAL */}
              <div className="dl-noise dl-halftone relative overflow-hidden rounded-[3px_10px_3px_8px] border border-amber-500/25 border-l-[3px] border-l-amber-400 bg-gradient-to-br from-amber-500/[0.08] via-[#090c0b] to-[#050706] shadow-[inset_0_0_32px_rgba(0,0,0,0.65),0_18px_40px_rgba(0,0,0,0.65)]">
                {/* Luz ambiente superior */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_left,rgba(245,158,11,0.12),transparent_60%)]"
                />
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-amber-400/80 via-white/15 to-transparent"
                />

                {activeNote.heroImage && (
                  <div
                    className="relative w-full overflow-hidden"
                    style={{
                      WebkitMaskImage:
                        "linear-gradient(to bottom, black 58%, rgba(0,0,0,0.85) 78%, transparent 100%)",
                      maskImage:
                        "linear-gradient(to bottom, black 58%, rgba(0,0,0,0.85) 78%, transparent 100%)",
                    }}
                  >
                    <img
                      src={activeNote.heroImage}
                      alt={cleanPatchTitle(activeDisplayTitle)}
                      className="block w-full h-auto"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060807]/85 via-[#060807]/20 to-transparent" />
                  </div>
                )}

                <div
                  className={`relative px-5 pb-5 sm:px-7 sm:pb-7 space-y-5 ${
                    activeNote.heroImage ? "-mt-12 sm:-mt-16 pt-0" : "pt-5 sm:pt-7"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5 text-[11px]">
                      {activeNote.id === latestId && (
                        <span className="-skew-x-6 inline-flex items-center gap-1 rounded-[3px] border border-amber-400/60 bg-amber-500/20 px-2.5 py-1 font-deadlock text-[11px] font-black uppercase tracking-wider text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.25)]">
                          <span className="skew-x-6">Mais recente</span>
                        </span>
                      )}
                      <span
                        className={`-skew-x-6 inline-flex items-center rounded-[3px] border px-2.5 py-1 font-deadlock text-[11px] font-black uppercase tracking-wider shadow-sm ${
                          activeNote.category === "balance"
                            ? "border-emerald-500/40 bg-emerald-500/12 text-emerald-300"
                            : "border-sky-500/40 bg-sky-500/12 text-sky-300"
                        }`}
                      >
                        <span className="skew-x-6">
                          {activeNote.category === "balance" ? "Atualização / Balance" : "Anúncio Oficial"}
                        </span>
                      </span>
                      <div className="flex items-center gap-1.5 font-mono text-xs text-neutral-300 bg-black/40 border border-white/10 px-2.5 py-0.5 rounded-[3px]">
                        <svg aria-hidden viewBox="0 0 16 16" className="h-3 w-3 text-amber-400" fill="currentColor">
                          <path d="M4 1.75C4 .995 4.595.4 5.35.4h5.3c.755 0 1.35.595 1.35 1.35v.65h1.25c.966 0 1.75.784 1.75 1.75v8.5a1.75 1.75 0 0 1-1.75 1.75H2.75A1.75 1.75 0 0 1 1 12.65v-8.5C1 3.184 1.784 2.4 2.75 2.4H4v-.65Zm1.5.65h5v-.65a.15.15 0 0 0-.15-.15h-4.7a.15.15 0 0 0-.15.15v.65ZM2.5 5.5v7.15c0 .138.112.25.25.25h10.5a.25.25 0 0 0 .25-.25V5.5H2.5Z" />
                        </svg>
                        <span>{formatFullDate(activeNote.publishedAt)}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative" ref={menuRef}>
                          <button
                            type="button"
                            onClick={() => setMenuOpen(!menuOpen)}
                            title="Mais opções"
                            aria-label="Mais opções"
                            className={`flex h-8 w-8 items-center justify-center rounded-full border transition-all cursor-pointer ${
                              menuOpen
                                ? "border-amber-500 bg-amber-500/15 text-amber-400"
                                : "border-transparent text-white/90 hover:bg-white/10 hover:text-white"
                            }`}
                          >
                            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <circle cx="12" cy="5" r="1.2" fill="currentColor" stroke="none" />
                              <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
                              <circle cx="12" cy="19" r="1.2" fill="currentColor" stroke="none" />
                            </svg>
                          </button>

                            <div 
                              className={`absolute right-0 top-full z-40 mt-2 w-48 origin-top-right overflow-hidden rounded-[8px] border border-neutral-800 bg-[#0c100f]/98 shadow-[0_12px_32px_rgba(0,0,0,0.85)] backdrop-blur-md transition-all duration-200 ease-out ${
                                menuOpen 
                                  ? "translate-y-0 scale-100 opacity-100 pointer-events-auto" 
                                  : "-translate-y-2 scale-95 opacity-0 pointer-events-none"
                              }`}
                            >
                              <div className="p-1.5 space-y-0.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    copyShareLink();
                                    setMenuOpen(false);
                                  }}
                                  className="flex w-full items-center gap-2.5 rounded-[4px] px-2.5 py-2 text-left text-[11px] font-black uppercase tracking-wider text-neutral-300 transition-colors hover:bg-white/5 hover:text-white cursor-pointer"
                                >
                                  {copied ? (
                                    <svg viewBox="0 0 24 24" className="h-4 w-4 text-emerald-400" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                      <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                  ) : (
                                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                                      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                                    </svg>
                                  )}
                                  <span>{copied ? "Link Copiado!" : "Copiar Link"}</span>
                                </button>

                                {patchHighlights.bands.length > 0 && !isWaitingPt && (
                                  <button
                                  type="button"
                                  disabled={isExportingHighlights}
                                  onClick={() => {
                                    handleExportHighlights();
                                    setMenuOpen(false);
                                  }}
                                  className="flex w-full items-center gap-2.5 rounded-[4px] px-2.5 py-2 text-left text-[11px] font-black uppercase tracking-wider text-neutral-300 transition-colors hover:bg-white/5 hover:text-white disabled:opacity-50 cursor-pointer"
                                >
                                  {isExportingHighlights ? (
                                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-neutral-500/30 border-t-amber-400" />
                                  ) : (
                                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
                                    </svg>
                                  )}
                                  <span>{isExportingHighlights ? "Gerando..." : "Baixar Imagem"}</span>
                                </button>
                              )}

                              <div className="my-1 border-t border-white/10" />

                              <a
                                href={activeNote.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => setMenuOpen(false)}
                                className="flex w-full items-center gap-2.5 rounded-[4px] px-2.5 py-2 text-left text-[11px] font-black uppercase tracking-wider text-neutral-300 transition-colors hover:bg-white/5 hover:text-white cursor-pointer"
                              >
                                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                                  <polyline points="15 3 21 3 21 9" />
                                  <line x1="10" y1="14" x2="21" y2="3" />
                                </svg>
                                <span>Abrir na Steam</span>
                              </a>
                            </div>
                          </div>
                        </div>
                    </div>
                  </div>

                  <h2 className="font-deadlock text-3xl sm:text-5xl font-black uppercase italic leading-[1.05] tracking-tight text-[#f4efe6] drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
                    {cleanPatchTitle(activeDisplayTitle)}
                  </h2>

                  {/* Divisor com Losango Âmbar */}
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className="h-2 w-2 shrink-0 rotate-45 rounded-[1px] bg-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.8)]"
                    />
                    <div className="h-px flex-1 bg-gradient-to-r from-amber-500/70 via-amber-500/20 to-transparent" />
                  </div>

                  {/* Campo de Filtro Interno */}
                  <div className="group/search relative min-w-[240px] flex-1">
                    <svg
                      aria-hidden
                      viewBox="0 0 24 24"
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-500 transition-colors group-focus-within/search:text-amber-400"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="11" cy="11" r="8" />
                      <path d="m21 21-4.3-4.3" />
                    </svg>
                    <input
                      type="text"
                      value={noteSearch}
                      onChange={(e) => setNoteSearch(e.target.value)}
                      placeholder="Filtrar linhas, heróis ou itens nesta atualização..."
                      className="w-full rounded-[5px] border border-neutral-700/80 bg-black/60 py-2.5 pl-9 pr-8 text-sm text-[#f4efe6] placeholder:text-neutral-500 outline-none transition-all shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)] focus:border-amber-500/70 focus:shadow-[0_0_0_3px_rgba(245,158,11,0.12)]"
                    />
                    {noteSearch && (
                      <button
                        type="button"
                        onClick={() => setNoteSearch("")}
                        aria-label="Limpar filtro"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-white cursor-pointer"
                      >
                        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <path d="M18 6 6 18M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>

                  {showHighlights && (
                    <div className="flex flex-wrap gap-1.5">
                      {patchHighlights.bands.map((band) => (
                        <a
                          key={band.kind}
                          href={`#band-${band.kind}`}
                          onClick={(e) => handleJumpToPatchCard(e, `band-${band.kind}`)}
                          className={`inline-flex items-center gap-2 rounded-[4px] border px-3 py-1.5 font-deadlock text-[11px] font-black uppercase tracking-wider shadow-[0_2px_10px_rgba(0,0,0,0.35)] transition-[transform,filter] duration-150 hover:-translate-y-px hover:brightness-125 ${band.headerClass}`}
                        >
                          <WikiChangeIcon kind={band.kind} className="h-2.5 w-2.5" />
                          <span>{band.title}</span>
                          <span className="opacity-80">
                            {[
                              band.heroes.length > 0 ? `${band.heroes.length} heróis` : "",
                              band.itemsCount > 0 ? `${band.itemsCount} itens` : "",
                            ]
                              .filter(Boolean)
                              .join(" • ")}
                          </span>
                        </a>
                      ))}
                    </div>
                  )}

                  {sections.length > 0 && !highlight && (
                    <div className="flex flex-wrap gap-1.5">
                      {sections.map((sec) => (
                        <a
                          key={sec.id}
                          href={`#${sec.id}`}
                          onClick={(e) => handleJumpToPatchCard(e, sec.id)}
                          className="rounded-[4px] border border-neutral-700/80 bg-[#070807] px-3 py-1.5 font-deadlock text-[11px] font-black uppercase tracking-wider text-neutral-300 shadow-[0_2px_10px_rgba(0,0,0,0.35)] transition-[color,border-color,transform] duration-150 hover:-translate-y-px hover:border-amber-500/60 hover:text-amber-300"
                        >
                          {translateSectionTitle(sec.title)}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {isWaitingPt ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="dl-noise relative overflow-hidden rounded-[5px] border border-amber-500/25 bg-[#0a0d0c]/95 px-6 py-14 text-center shadow-[0_18px_40px_rgba(0,0,0,0.55)]"
                >
                  <div className="pointer-events-none absolute top-0 inset-x-0 h-0.5 overflow-hidden bg-amber-500/10">
                    <div className="lp-bar h-full w-1/3 bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.8)]" />
                  </div>

                  <div className="relative flex flex-col items-center gap-5">
                    <DeadlockLoadingLogo size="sm" />
                    <div className="space-y-1.5">
                      <p className="font-deadlock text-base sm:text-lg font-black uppercase tracking-[0.2em] text-[#f4efe6]">
                        Traduzindo <span className="text-amber-500">Patch Notes</span>
                      </p>
                      <p className="text-xs text-neutral-400">
                        Traduzindo notas para PT-BR e classificando buffs, nerfs e ajustes…
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLang("en")}
                      className="rounded-[4px] border border-neutral-700/90 bg-neutral-900/90 px-3 py-1.5 font-deadlock text-[10px] font-black uppercase tracking-wider text-neutral-300 transition-colors hover:border-amber-500/50 hover:text-amber-300 cursor-pointer"
                    >
                      Ler em inglês enquanto carrega
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* DESTAQUES DO PATCH (FAIXAS NERFS / AJUSTES / BUFFS COM HEROIS + ITENS) */}
                  {showHighlights && (
                <section className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="h-px flex-1 bg-gradient-to-l from-amber-500/45 via-white/15 to-transparent" />
                    <h3 className="font-deadlock text-lg sm:text-xl font-black uppercase italic tracking-wider text-amber-400 text-center">
                      Destaques do Patch
                    </h3>
                    <div className="h-px flex-1 bg-gradient-to-r from-amber-500/45 via-white/15 to-transparent" />
                  </div>

                  <div className="space-y-3">
                    {patchHighlights.bands.map((band) => {
                      const hasBoth = band.heroes.length > 0 && band.itemsCount > 0;
                      const slotOrder: Array<"weapon" | "vitality" | "spirit"> = [
                        "weapon",
                        "vitality",
                        "spirit",
                      ];

                      return (
                        <div
                          key={band.kind}
                          id={`band-${band.kind}`}
                          className={`dl-noise dl-halftone relative isolate scroll-mt-6 rounded-[5px] border bg-[#060807]/95 hover:z-20 focus-within:z-20 ${band.borderClass}`}
                        >
                          {highlightedTarget?.id === `band-${band.kind}` && (
                            <span
                              key={highlightedTarget.token}
                              aria-hidden
                              className="lp-patch-card-glow pointer-events-none absolute inset-0 z-20 rounded-[inherit]"
                              style={
                                {
                                  "--hl":
                                    band.kind === "buff"
                                      ? "#10b981"
                                      : band.kind === "nerf"
                                        ? "#f43f5e"
                                        : "#f59e0b",
                                } as CSSProperties
                              }
                            />
                          )}
                          <span
                            aria-hidden
                            className="pointer-events-none absolute inset-0 -z-10 rounded-[5px] shadow-[0_14px_34px_rgba(0,0,0,0.48)]"
                            style={{ clipPath: "inset(-40px -40px -12px -40px)" }}
                          />
                          <span
                            aria-hidden
                            className={`pointer-events-none absolute inset-0 -z-10 rounded-[5px] ${band.fadeClass}`}
                          />
                          <div
                            className={`relative isolate flex items-center gap-2 rounded-t-[4px] border-b px-3.5 py-2 ${band.headerClass}`}
                          >
                            <span
                              aria-hidden
                              className="pointer-events-none absolute inset-0 -z-10 rounded-t-[4px] bg-current opacity-20"
                              style={{
                                WebkitMaskImage: `url(${PATCH_TEXTURES.bandHeader})`,
                                maskImage: `url(${PATCH_TEXTURES.bandHeader})`,
                                WebkitMaskSize: "100% 100%",
                                maskSize: "100% 100%",
                              }}
                            />
                            <WikiChangeIcon kind={band.kind} className="h-3.5 w-3.5" />
                            <h4 className="font-deadlock text-sm font-black uppercase italic tracking-wider">
                              {band.title}
                            </h4>
                          </div>

                          <div
                            className={`grid grid-cols-1 ${
                              hasBoth ? "xl:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]" : ""
                            }`}
                          >
                            {band.heroes.length > 0 && (
                              <div
                                className={`p-3.5 sm:p-4 ${
                                  hasBoth
                                    ? "border-b border-white/10 xl:border-b-0 xl:border-r xl:border-white/10"
                                    : ""
                                }`}
                              >
                                <div className={`grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2.5 ${hasBoth ? "xl:grid-cols-5" : ""}`}>
                                  {band.heroes.map((entry) => {
                                    const imgUrl =
                                      band.kind === "buff"
                                        ? (entry.hero?.gloatImage ??
                                          entry.hero?.portrait ??
                                          entry.hero?.image ??
                                          null)
                                        : band.kind === "nerf"
                                          ? (entry.hero?.critImage ??
                                            entry.hero?.portrait ??
                                            entry.hero?.image ??
                                            null)
                                          : (entry.hero?.portrait ?? entry.hero?.image ?? null);
                                    const heroBg = entry.hero?.bg ?? null;
                                    const hcVar = {
                                      "--hc": entry.hero?.rgb
                                        ? entry.hero.rgb.join(" ")
                                        : "245 158 11",
                                    } as CSSProperties;
                                    const tile = (
                                      <HighlightTileBox
                                        style={hcVar}
                                        tooltip={
                                          entry.previews.length > 0 ? (
                                            <HighlightTip
                                              title={entry.name}
                                              titleStyle={{ color: "rgb(var(--hc))" }}
                                              thumb={imgUrl}
                                              accent="rgb(var(--hc))"
                                              counters={entry.counters}
                                              previews={entry.previews}
                                            />
                                          ) : null
                                        }
                                      >
                                        <div className="relative transition-transform duration-150 ease-out group-hover:scale-[1.03]">
                                          <span
                                            aria-hidden
                                            className="pointer-events-none absolute inset-0 rounded-[6px] opacity-0 ring-2 ring-[color:color-mix(in_srgb,rgb(var(--hc))_65%,white)] shadow-[0_0_16px_0_rgb(var(--hc)_/_0.6)] transition-opacity duration-150 ease-out group-hover:opacity-100"
                                          />
                                          <div
                                            className={`flex flex-col overflow-hidden rounded-[6px] border bg-[#0c0f0e] ${
                                              entry.hero?.rgb ? "" : band.ringClass
                                            }`}
                                            style={
                                              entry.hero?.rgb
                                                ? { borderColor: "rgb(var(--hc))" }
                                                : undefined
                                            }
                                          >
                                            <div className="hero-card-art relative aspect-square w-full overflow-hidden">
                                              {heroBg && (
                                                <Image
                                                  src={heroBg}
                                                  alt=""
                                                  fill
                                                  sizes="140px"
                                                  draggable={false}
                                                  className="object-cover opacity-90"
                                                />
                                              )}
                                              {imgUrl ? (
                                                <img
                                                  src={imgUrl}
                                                  alt={entry.name}
                                                  loading="lazy"
                                                  decoding="async"
                                                  className="relative z-[1] h-full w-full object-cover object-center"
                                                />
                                              ) : (
                                                <div className="relative z-[1] flex h-full w-full items-center justify-center font-deadlock text-sm font-black text-neutral-400">
                                                  {entry.name.slice(0, 2).toUpperCase()}
                                                </div>
                                              )}
                                            </div>
                                          </div>
                                        </div>

                                        <p className="mt-1.5 px-0.5 text-center text-[11px] font-semibold leading-[1.15] text-neutral-100 origin-top transition-[transform,color] duration-150 ease-out group-hover:scale-105 group-hover:text-amber-300 line-clamp-2">
                                          {entry.name}
                                        </p>
                                      </HighlightTileBox>
                                    );

                                    if (entry.hero && entry.inPatchBody) {
                                      const targetId = `hero-${entry.hero.id}`;
                                      return (
                                        <a
                                          key={entry.key}
                                          href={`#${targetId}`}
                                          onClick={(e) => handleJumpToPatchCard(e, targetId)}
                                          className="block"
                                        >
                                          {tile}
                                        </a>
                                      );
                                    }
                                    if (entry.hero) {
                                      return (
                                        <Link key={entry.key} href={`/heroes/${entry.hero.id}`} className="block">
                                          {tile}
                                        </Link>
                                      );
                                    }
                                    return <div key={entry.key}>{tile}</div>;
                                  })}
                                </div>
                              </div>
                            )}

                            {band.itemsCount > 0 && (
                              <div className="p-3.5 sm:p-4 bg-[#040505]/50 rounded-b-[4px] xl:rounded-bl-none">
                                <div className={`grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2.5 ${hasBoth ? "xl:grid-cols-3" : ""}`}>
                                  {slotOrder.flatMap((slot) => {
                                    const slotStyle = SLOT_META[slot];
                                    return band.itemsBySlot[slot].map(({ item: it, previews, counters }) => {
                                      const itemLabel = it.nameEn;
                                      const targetId = `item-${it.className}`;
                                      return (
                                        <a
                                          key={it.className}
                                          href={`#${targetId}`}
                                          onClick={(e) => handleJumpToPatchCard(e, targetId)}
                                          className="block"
                                        >
                                          <HighlightTileBox
                                            style={{ "--glow": slotStyle.accent } as CSSProperties}
                                            tooltip={
                                              previews.length > 0 ? (
                                                <HighlightTip
                                                  title={itemLabel}
                                                  titleClass={slotStyle.colorClass}
                                                  thumb={it.image}
                                                  accent={slotStyle.accent}
                                                  counters={counters}
                                                  previews={previews}
                                                />
                                              ) : null
                                            }
                                          >
                                            <div className="relative transition-transform duration-150 ease-out group-hover:scale-[1.03]">
                                              <span
                                                aria-hidden
                                                className="pointer-events-none absolute inset-0 rounded-[6px] opacity-0 ring-2 ring-[color:color-mix(in_srgb,var(--glow)_65%,white)] shadow-[0_0_16px_0_color-mix(in_srgb,var(--glow)_60%,transparent)] transition-opacity duration-150 ease-out group-hover:opacity-100"
                                              />
                                              <div
                                                className="flex flex-col overflow-hidden rounded-[6px] border bg-[#0e1211]"
                                                style={{ borderColor: slotStyle.accent }}
                                              >
                                                <div className="aspect-square w-full overflow-hidden bg-black/75">
                                                  {it.image && (
                                                    <img
                                                      src={it.image}
                                                      alt={itemLabel}
                                                      loading="lazy"
                                                      decoding="async"
                                                      className="h-full w-full object-cover"
                                                    />
                                                  )}
                                                </div>
                                              </div>
                                            </div>

                                            <p className="mt-1.5 px-0.5 text-center text-[11px] font-semibold leading-[1.15] text-neutral-100 origin-top transition-[transform,color] duration-150 ease-out group-hover:scale-105 group-hover:text-amber-300 line-clamp-2">
                                              {itemLabel}
                                            </p>
                                          </HighlightTileBox>
                                        </a>
                                      );
                                    });
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* CORPO EDITORIAL */}
              {editorialNodes.length === 0 ? (
                <div className="rounded-[5px] border border-neutral-800/90 bg-[#0a0d0c]/92 p-10 text-center space-y-3">
                  <p className="text-sm text-neutral-400">
                    Nenhuma linha encontrada para &ldquo;{noteSearch}&rdquo; nesta atualização.
                  </p>
                  <button
                    type="button"
                    onClick={() => setNoteSearch("")}
                    className="rounded-[4px] border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 font-deadlock text-[11px] font-black uppercase tracking-wider text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                  >
                    Limpar filtro
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  {groupedEditorialNodes.map((group, gIdx) => (
                    <div
                      key={`group-${gIdx}`}
                      className={group.isGrid ? "grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch" : "space-y-5"}
                    >
                      {group.nodes.map(({ node, idx }) => {
                    if (node.kind === "quote") {
                      return (
                        <blockquote
                          key={`q-${idx}`}
                          className="dl-noise dl-halftone relative overflow-hidden rounded-[3px_10px_3px_8px] border border-amber-500/35 border-l-[3px] border-l-amber-400 bg-gradient-to-br from-amber-500/[0.11] via-[#0c100e] to-[#060807] px-6 py-5 sm:px-7 sm:py-6 shadow-[inset_0_0_36px_rgba(0,0,0,0.65),0_16px_38px_rgba(0,0,0,0.65)]"
                        >
                          {/* Luz ambiente e brilhos horizontais */}
                          <div
                            aria-hidden
                            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_left,rgba(245,158,11,0.15),transparent_60%)]"
                          />
                          <div
                            aria-hidden
                            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-amber-400/80 via-white/20 to-transparent"
                          />
                          <div
                            aria-hidden
                            className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-amber-500/25 to-transparent"
                          />

                          {/* Aspas gigantes decorativas e texto principal */}
                          <span
                            aria-hidden
                            className="pointer-events-none absolute left-3 top-2 font-serif text-5xl sm:text-6xl leading-none text-amber-500/20 select-none"
                          >
                            &ldquo;
                          </span>
                          <div className="relative pl-4 sm:pl-5 pr-4 text-[15px] sm:text-base italic leading-relaxed text-[#f4efe6]/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)] space-y-2">
                            {node.blocks.map((qb, qIdx) => {
                              if (qb.type !== "bullet" && qb.type !== "paragraph") return null;
                              const plain = getRunsPlainText(qb.runs);
                              const pt = translateText(plain);
                              return (
                                <p key={qIdx}>
                                  {pt
                                    ? renderHighlightedText(pt, highlight)
                                    : renderRuns(qb.runs, highlight)}
                                </p>
                              );
                            })}
                          </div>
                          <span
                            aria-hidden
                            className="pointer-events-none absolute bottom-2 right-4 font-serif text-5xl sm:text-6xl leading-none text-amber-500/20 select-none"
                          >
                            &rdquo;
                          </span>
                        </blockquote>
                      );
                    }

                    if (node.kind === "section") {
                      return (
                        <div
                          key={`${node.id}-${idx}`}
                          id={node.id}
                          className="scroll-mt-6 flex items-center gap-4 pt-5 first:pt-1"
                        >
                          <div className="h-px flex-1 bg-gradient-to-l from-amber-500/45 via-white/15 to-transparent" />
                          <h3 className="font-deadlock text-xl sm:text-2xl font-black uppercase italic tracking-wider text-amber-400 text-center">
                            {translateSectionTitle(node.title)}
                          </h3>
                          <div className="h-px flex-1 bg-gradient-to-r from-amber-500/45 via-white/15 to-transparent" />
                        </div>
                      );
                    }

                    if (node.kind === "heading") {
                      const text = translateText(node.text) ?? node.text;
                      return (
                        <h4
                          key={`h-${idx}`}
                          className="pt-2 font-deadlock text-lg sm:text-xl font-black tracking-tight text-[#f4efe6]"
                        >
                          {renderHighlightedText(text, highlight)}
                        </h4>
                      );
                    }

                    if (node.kind === "divider") {
                      return <hr key={`div-${idx}`} className="my-2 border-white/10" />;
                    }

                    if (node.kind === "image") {
                      const imgEl = (
                        <img
                          src={node.src}
                          alt={node.alt}
                          loading="lazy"
                          className="max-h-[460px] w-auto rounded-[5px] border border-white/12 object-contain"
                        />
                      );
                      return (
                        <div
                          key={`img-${idx}`}
                          className="rounded-[5px] border border-neutral-800/90 bg-[#0a0d0c] p-4 flex justify-center"
                        >
                          {node.href ? (
                            <a
                              href={node.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-block"
                            >
                              {imgEl}
                            </a>
                          ) : (
                            imgEl
                          )}
                        </div>
                      );
                    }

                    if (node.kind === "paragraph") {
                      const plain = getRunsPlainText(node.block.runs);
                      const pt = translateText(plain);
                      return (
                        <div
                          key={`p-${idx}`}
                          className="dl-noise dl-halftone relative overflow-hidden rounded-[3px_8px_3px_6px] border border-amber-500/20 border-l-[3px] border-l-amber-500/65 bg-gradient-to-b from-amber-500/[0.04] via-[#0a0d0c] to-[#060807] px-5 py-4 shadow-[inset_0_0_24px_rgba(0,0,0,0.55),0_10px_28px_rgba(0,0,0,0.5)] space-y-1.5"
                        >
                          <div
                            aria-hidden
                            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-amber-500/50 via-white/12 to-transparent"
                          />
                          <p className="relative text-sm leading-relaxed text-neutral-200/95">
                            {pt
                              ? renderStatTransitions(pt, highlight)
                              : renderRuns(node.block.runs, highlight)}
                          </p>
                          {pt && renderInlineLinksRow(node.block.runs)}
                        </div>
                      );
                    }

                    if (node.kind === "hero-card") {
                      const { hero, baseEntries, abilityGroups, totalCount } = node;
                      const rgb = hero.rgb;
                      const heroColor = rgb ? `rgb(${rgb.join(", ")})` : "#f59e0b";
                      const heroKinds = patchHighlights.heroWikiKinds.get(hero.id) ?? [];
                      const headerArt =
                        heroKinds.includes("buff") && !heroKinds.includes("nerf")
                          ? (hero.gloatImage ?? hero.portrait ?? hero.image)
                          : heroKinds.includes("nerf") && !heroKinds.includes("buff")
                            ? (hero.critImage ?? hero.portrait ?? hero.image)
                            : (hero.portrait ?? hero.image);
                      const cardBorder = {
                        borderColor: rgb
                          ? `color-mix(in srgb, ${heroColor} 45%, #1b2621)`
                          : "rgba(255, 255, 255, 0.16)",
                        boxShadow:
                          "inset 0 0 36px rgba(0,0,0,0.65), 0 16px 40px rgba(0,0,0,0.75)",
                      };

                      const heroTargetId = `hero-${hero.id}`;
                      const isHighlighted = highlightedTarget?.id === heroTargetId;

                      return (
                        <section
                          key={`hero-${hero.id}-${idx}`}
                          id={heroTargetId}
                          style={cardBorder}
                          className="dl-noise dl-halftone scroll-mt-6 relative overflow-hidden rounded-[3px_8px_3px_6px] border-2 bg-[#070908]"
                        >
                          {isHighlighted && (
                            <span
                              key={highlightedTarget.token}
                              aria-hidden
                              className="lp-patch-card-glow pointer-events-none absolute inset-0 z-20 rounded-[inherit]"
                              style={{ "--hl": heroColor } as CSSProperties}
                            />
                          )}
                          {/* Luz e gradiente ambiente do herói */}
                          <div
                            aria-hidden
                            className="pointer-events-none absolute inset-0"
                            style={{
                              background: rgb
                                ? `radial-gradient(ellipse at 85% 20%, color-mix(in srgb, ${heroColor} 18%, transparent), transparent 60%)`
                                : undefined,
                            }}
                          />

                          {/* Cabeçalho do Card do Herói */}
                          <div
                            className="relative flex min-h-[108px] sm:min-h-[120px] flex-wrap items-center justify-between gap-4 overflow-hidden border-b px-5 py-4"
                            style={{
                              borderBottomColor: rgb
                                ? `color-mix(in srgb, ${heroColor} 30%, rgba(255,255,255,0.08))`
                                : "rgba(255, 255, 255, 0.12)",
                              background: rgb
                                ? `linear-gradient(135deg, color-mix(in srgb, ${heroColor} 14%, #0c1110), #080a0a 75%)`
                                : "linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(0,0,0,0.6) 100%)",
                            }}
                          >
                            {hero.bg && (
                              <div
                                aria-hidden
                                className="pointer-events-none absolute inset-0 overflow-hidden opacity-100 [mask-image:linear-gradient(to_top_left,transparent_14%,rgba(0,0,0,0.26)_34%,rgba(0,0,0,0.86)_58%,black_78%,rgba(0,0,0,0.72)_100%)] [-webkit-mask-image:linear-gradient(to_top_left,transparent_14%,rgba(0,0,0,0.26)_34%,rgba(0,0,0,0.86)_58%,black_78%,rgba(0,0,0,0.72)_100%)]"
                              >
                                <Image
                                  src={hero.bg}
                                  alt=""
                                  fill
                                  sizes="640px"
                                  draggable={false}
                                  className="-scale-x-100 object-cover object-center brightness-110 contrast-[1.04]"
                                />
                                <div
                                  className="absolute inset-0"
                                  style={{
                                    background:
                                      "linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.02) 38%, rgba(0,0,0,0.68) 100%)",
                                  }}
                                />
                              </div>
                            )}

                            {/* Luz de topo, profundidade inferior e brilho sutil na cor do herói */}
                            <div
                              aria-hidden
                              className="pointer-events-none absolute inset-0"
                              style={{
                                background: rgb
                                  ? `linear-gradient(180deg, rgba(${rgb.join(", ")}, 0.12) 0%, transparent 45%, rgba(0,0,0,0.48) 100%), radial-gradient(circle at 92% 72%, rgba(${rgb.join(", ")}, 0.16), transparent 46%)`
                                  : "linear-gradient(180deg, rgba(255,255,255,0.06) 0%, transparent 45%, rgba(0,0,0,0.48) 100%)",
                              }}
                            />
                            <div
                              aria-hidden
                              className="pointer-events-none absolute inset-x-0 top-0 h-px"
                              style={{
                                background: rgb
                                  ? `linear-gradient(90deg, ${heroColor} 0%, rgba(255,255,255,0.2) 40%, transparent 80%)`
                                  : "linear-gradient(90deg, rgba(245,158,11,0.65) 0%, rgba(255,255,255,0.16) 38%, transparent 78%)",
                              }}
                            />

                            {hero.art && (
                              <div
                                aria-hidden
                                className="pointer-events-none absolute inset-y-0 right-0 z-[1] flex w-40 sm:w-52 md:w-60 items-end justify-end overflow-hidden opacity-40 sm:opacity-100"
                              >
                                <img
                                  src={hero.art}
                                  alt=""
                                  loading="lazy"
                                  decoding="async"
                                  onError={(e) => {
                                    e.currentTarget.style.display = "none";
                                  }}
                                  className="h-full w-full object-contain object-right-bottom drop-shadow-[0_8px_22px_rgba(0,0,0,0.95)]"
                                />
                              </div>
                            )}

                            <div className="relative z-[2] flex items-center gap-4">
                              <Link
                                href={`/heroes/${hero.id}`}
                                className="hero-card-art relative aspect-[3/4] h-[76px] w-[57px] shrink-0 overflow-hidden rounded-[4px] border-2 shadow-[0_6px_20px_rgba(0,0,0,0.7)] transition-transform hover:scale-[1.04]"
                                style={
                                  {
                                    borderColor: heroColor,
                                    boxShadow: rgb
                                      ? `0 0 20px rgba(${rgb.join(", ")}, 0.35), 0 6px 18px rgba(0,0,0,0.7)`
                                      : undefined,
                                    "--hc": rgb ? rgb.join(" ") : "245 158 11",
                                  } as CSSProperties
                                }
                              >
                                {hero.bg && (
                                  <Image
                                    src={hero.bg}
                                    alt=""
                                    fill
                                    sizes="96px"
                                    draggable={false}
                                    className="object-cover opacity-90"
                                  />
                                )}
                                {headerArt && (
                                  <img
                                    src={headerArt}
                                    alt={hero.name}
                                    loading="lazy"
                                    decoding="async"
                                    className="relative z-[1] h-full w-full object-cover object-top"
                                  />
                                )}
                              </Link>

                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2.5">
                                  <Link
                                    href={`/heroes/${hero.id}`}
                                    className="font-deadlock text-2xl sm:text-3xl font-black uppercase tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] transition-opacity hover:opacity-85"
                                    style={{ color: heroColor }}
                                  >
                                    {hero.name}
                                  </Link>
                                  {(patchHighlights.heroWikiKinds.get(hero.id) ?? []).map((kind) => {
                                    const meta = WIKI_BADGE_META[kind];
                                    return (
                                      <span
                                        key={kind}
                                        className={`-skew-x-6 inline-flex items-center gap-1 rounded-[3px] border px-2 py-0.5 font-deadlock text-[9.5px] font-black uppercase tracking-wider shadow-md ${meta.badgeClass}`}
                                      >
                                        <span className="skew-x-6 inline-flex items-center gap-1">
                                          <WikiChangeIcon kind={kind} className="h-2.5 w-2.5" />
                                          <span>{meta.label}</span>
                                        </span>
                                      </span>
                                    );
                                  })}
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="font-deadlock text-xs font-black uppercase tracking-wider text-neutral-300 bg-black/60 border border-white/10 px-2.5 py-0.5 rounded-[3px] backdrop-blur-sm">
                                    {totalCount}{" "}
                                    {totalCount === 1 ? "alteração registrada" : "alterações registradas"}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Conteúdo interno: Status Base & Sub-blocos por Habilidade */}
                          <div
                            className="relative space-y-3 p-4 sm:p-5 shadow-[inset_0_16px_32px_rgba(0,0,0,0.42)]"
                            style={{
                              background: rgb
                                ? `linear-gradient(180deg, rgba(${rgb.join(", ")}, 0.09) 0%, rgba(11,14,13,0.92) 32%, rgba(6,8,7,0.98) 100%), linear-gradient(to top left, rgba(4,6,5,0.92) 10%, rgba(10,13,12,0.6) 55%, rgba(${rgb.join(", ")}, 0.12) 100%)`
                                : "linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(11,14,13,0.94) 32%, rgba(6,8,7,0.98) 100%)",
                            }}
                          >
                            {baseEntries.length > 0 && (
                              <div
                                className="relative overflow-hidden rounded-[3px_7px_3px_5px] border p-4 sm:p-4.5 shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)]"
                                style={{
                                  borderColor: rgb
                                    ? `color-mix(in srgb, ${heroColor} 25%, rgba(255,255,255,0.08))`
                                    : "rgba(255, 255, 255, 0.08)",
                                  borderLeftWidth: "3px",
                                  borderLeftColor: heroColor,
                                  background: rgb
                                    ? `linear-gradient(135deg, color-mix(in srgb, ${heroColor} 10%, #0d1110), #070908 65%)`
                                    : "linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(5,7,6,0.8) 100%)",
                                }}
                              >
                                <div className="mb-3.5 flex items-center justify-between gap-3 border-b border-white/[0.08] pb-2.5">
                                  <div className="flex items-center gap-2.5">
                                    <span
                                      aria-hidden
                                      className="h-3.5 w-1 rounded-full shadow-[0_0_8px_currentColor]"
                                      style={{ backgroundColor: heroColor, color: heroColor }}
                                    />
                                    <h4 className="font-deadlock text-xs sm:text-sm font-black uppercase tracking-widest text-[#f4efe6]">
                                      Status Base &amp; Geral
                                    </h4>
                                  </div>
                                  <span className="font-deadlock text-[10px] font-black tracking-wider uppercase text-neutral-300 bg-black/70 border border-white/12 px-2 py-0.5 rounded-[3px] shadow-inner">
                                    {baseEntries.length}{" "}
                                    {baseEntries.length === 1 ? "ajuste" : "ajustes"}
                                  </span>
                                </div>
                                <ul className="space-y-2.5 pl-0.5">
                                  {baseEntries.map((entry, eIdx) => {
                                    const ptFull = translateText(entry.originalPlain);
                                    const ptText = ptFull
                                      ? stripLeadingPrefix(ptFull)
                                      : null;
                                    return (
                                      <li
                                        key={eIdx}
                                        className="group flex items-start gap-3 text-sm leading-relaxed text-neutral-200/95 transition-colors hover:bg-white/[0.02] p-1 -mx-1 rounded-[4px]"
                                      >
                                        <span
                                          aria-hidden
                                          className="mt-[7px] h-2 w-2 shrink-0 rotate-45 rounded-[1px] border border-white/20 transition-transform group-hover:scale-125"
                                          style={{
                                            backgroundColor: heroColor,
                                            boxShadow: rgb
                                              ? `0 0 10px rgba(${rgb.join(", ")}, 0.65)`
                                              : undefined,
                                          }}
                                        />
                                        <div className="min-w-0 flex-1 space-y-1">
                                          <p>
                                            {ptText
                                              ? renderFormattedLine(ptText, highlight)
                                              : renderRuns(entry.block.runs, highlight, entry.skipChars)}
                                          </p>
                                          {ptText && renderInlineLinksRow(entry.block.runs)}
                                        </div>
                                      </li>
                                    );
                                  })}
                                </ul>
                              </div>
                            )}

                            {abilityGroups.map((grp, gIdx) => {
                              const ab = grp.ability!;
                              const abTitle = lang === "pt" ? ab.namePt : ab.nameEn;
                              return (
                                <div
                                  key={`${ab.nameEn}-${gIdx}`}
                                  className="relative overflow-hidden rounded-[3px_7px_3px_5px] border p-4 sm:p-4.5 shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)]"
                                  style={{
                                    borderColor: rgb
                                      ? `color-mix(in srgb, ${heroColor} 25%, rgba(255,255,255,0.08))`
                                      : "rgba(255, 255, 255, 0.08)",
                                    borderLeftWidth: "3px",
                                    borderLeftColor: heroColor,
                                    background: rgb
                                      ? `linear-gradient(135deg, color-mix(in srgb, ${heroColor} 10%, #0d1110), #070908 65%)`
                                      : "linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(5,7,6,0.8) 100%)",
                                  }}
                                >
                                  <div className="mb-3.5 flex items-center justify-between gap-3 border-b border-white/[0.08] pb-2.5">
                                    <button
                                      type="button"
                                      data-ability-trigger
                                      aria-expanded={Boolean(
                                        activeAbility &&
                                          !activeAbility.closing &&
                                          activeAbility.hero.id === hero.id &&
                                          activeAbility.ability.nameEn === grp.ability!.nameEn
                                      )}
                                      className="group/ab-tip flex cursor-pointer items-center gap-3 min-w-0 text-left outline-none"
                                      onClick={(e) => handleAbilityClick(hero, grp.ability!, e.currentTarget)}
                                    >
                                      {ab.image && (
                                        <img
                                          src={ab.image}
                                          alt={abTitle}
                                          loading="lazy"
                                          decoding="async"
                                          className="h-10 w-10 shrink-0 rounded-[4px] border-2 bg-black/90 object-contain p-0.5 shadow-[0_4px_14px_rgba(0,0,0,0.8)] transition-transform group-hover/ab-tip:scale-105"
                                          style={{
                                            borderColor: rgb
                                              ? `color-mix(in srgb, ${heroColor} 50%, rgba(255,255,255,0.2))`
                                              : "rgba(255, 255, 255, 0.2)",
                                          }}
                                        />
                                      )}
                                      <div className="min-w-0">
                                        <h4 className="truncate font-deadlock text-base sm:text-lg font-black tracking-wide text-[#f4efe6] drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] transition-colors group-hover/ab-tip:text-white">
                                          {abTitle}
                                        </h4>
                                      </div>
                                    </button>
                                    <span className="shrink-0 font-deadlock text-[10px] font-black tracking-wider uppercase text-neutral-300 bg-black/70 border border-white/12 px-2 py-0.5 rounded-[3px] shadow-inner">
                                      {grp.entries.length}{" "}
                                      {grp.entries.length === 1 ? "alteração" : "alterações"}
                                    </span>
                                  </div>

                                  <ul className="space-y-2.5 pl-0.5">
                                    {grp.entries.map((entry, eIdx) => {
                                      const ptFull = translateText(entry.originalPlain);
                                      const ptText = ptFull
                                        ? stripAbilityDashPrefix(stripLeadingPrefix(ptFull))
                                        : null;
                                      return (
                                        <li
                                          key={eIdx}
                                          className="group flex items-start gap-3 text-sm leading-relaxed text-neutral-200/95 transition-colors hover:bg-white/[0.02] p-1 -mx-1 rounded-[4px]"
                                        >
                                          <span
                                            aria-hidden
                                            className="mt-[7px] h-2 w-2 shrink-0 rotate-45 rounded-[1px] border border-white/20 transition-transform group-hover:scale-125"
                                            style={{
                                              backgroundColor: heroColor,
                                              boxShadow: rgb
                                                ? `0 0 10px rgba(${rgb.join(", ")}, 0.65)`
                                                : undefined,
                                            }}
                                          />
                                          <div className="min-w-0 flex-1 space-y-1">
                                            <p>
                                              {ptText
                                                ? renderFormattedLine(ptText, highlight)
                                                : renderRuns(entry.block.runs, highlight, entry.skipChars)}
                                            </p>
                                            {ptText && renderInlineLinksRow(entry.block.runs)}
                                          </div>
                                        </li>
                                      );
                                    })}
                                  </ul>
                                </div>
                              );
                            })}
                          </div>
                        </section>
                      );
                    }

                    if (node.kind === "item-card") {
                      const { item, entries } = node;
                      const slotStyle = SLOT_META[item.slot];
                      const itemTitle = item.nameEn;
                      const itemTargetId = `item-${item.className}`;
                      const isHighlighted = highlightedTarget?.id === itemTargetId;
                      const itemColor = slotStyle.accent;

                      return (
                        <section
                          key={`item-${item.className}-${idx}`}
                          id={itemTargetId}
                          style={{
                            borderColor: `color-mix(in srgb, ${itemColor} 45%, #1b2621)`,
                            boxShadow: "inset 0 0 36px rgba(0,0,0,0.65), 0 16px 40px rgba(0,0,0,0.75)",
                          }}
                          className={`dl-noise dl-halftone scroll-mt-6 relative overflow-hidden rounded-[3px_8px_3px_6px] border-2 bg-[#070908] ${
                            group.isGrid ? "flex flex-col h-full" : ""
                          }`}
                        >
                          {isHighlighted && (
                            <span
                              key={highlightedTarget.token}
                              aria-hidden
                              className="lp-patch-card-glow pointer-events-none absolute inset-0 z-20 rounded-[inherit]"
                              style={{ "--hl": itemColor } as CSSProperties}
                            />
                          )}

                          {/* Luz e gradiente ambiente do item */}
                          <div
                            aria-hidden
                            className="pointer-events-none absolute inset-0"
                            style={{
                              background: `radial-gradient(ellipse at 85% 20%, color-mix(in srgb, ${itemColor} 18%, transparent), transparent 60%)`,
                            }}
                          />

                          {/* Cabeçalho do Card do Item */}
                          <div
                            className="relative flex min-h-[100px] flex-wrap items-center justify-between gap-4 overflow-hidden border-b px-5 py-4"
                            style={{
                              borderBottomColor: `color-mix(in srgb, ${itemColor} 30%, rgba(255,255,255,0.08))`,
                              background: `linear-gradient(135deg, color-mix(in srgb, ${itemColor} 14%, #0c1110), #080a0a 75%)`,
                            }}
                          >
                            {/* Luz de topo e brilho sutil */}
                            <div
                              aria-hidden
                              className="pointer-events-none absolute inset-0"
                              style={{
                                background: `linear-gradient(180deg, color-mix(in srgb, ${itemColor} 12%, transparent) 0%, transparent 45%, rgba(0,0,0,0.48) 100%), radial-gradient(circle at 92% 72%, color-mix(in srgb, ${itemColor} 16%, transparent), transparent 46%)`,
                              }}
                            />
                            <div
                              aria-hidden
                              className="pointer-events-none absolute inset-x-0 top-0 h-px"
                              style={{
                                background: `linear-gradient(90deg, ${itemColor} 0%, rgba(255,255,255,0.2) 40%, transparent 80%)`,
                              }}
                            />

                            <div className="relative z-[2] flex items-center gap-4">
                              <Link
                                href={`/items/${item.className}`}
                                className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[6px] border-2 shadow-[0_6px_20px_rgba(0,0,0,0.7)] transition-transform hover:scale-[1.04]"
                                style={{
                                  borderColor: itemColor,
                                  boxShadow: `0 0 20px color-mix(in srgb, ${itemColor} 35%, transparent), 0 6px 18px rgba(0,0,0,0.7)`,
                                }}
                              >
                                {item.image && (
                                  <img
                                    src={item.image}
                                    alt={itemTitle}
                                    loading="lazy"
                                    decoding="async"
                                    className="h-full w-full object-cover"
                                  />
                                )}
                              </Link>

                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2.5">
                                  <Link
                                    href={`/items/${item.className}`}
                                    className="font-deadlock text-2xl sm:text-3xl font-black uppercase tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] transition-opacity hover:opacity-85"
                                    style={{ color: itemColor }}
                                  >
                                    {itemTitle}
                                  </Link>
                                  {(() => {
                                    const info = patchHighlights.itemBandByClass.get(item.className);
                                    if (!info || !patchHighlights.hasClassification) return null;
                                    const badgeKind: WikiHeroChangeKind =
                                      info.counters.fixes > 0 &&
                                      info.counters.buffs === 0 &&
                                      info.counters.nerfs === 0 &&
                                      info.counters.adjs === 0
                                        ? "fix"
                                        : info.band === "buff"
                                          ? "buff"
                                          : info.band === "nerf"
                                            ? "nerf"
                                            : "adj";
                                    const meta = WIKI_BADGE_META[badgeKind];
                                    return (
                                      <span
                                        className={`-skew-x-6 inline-flex items-center gap-1 rounded-[3px] border px-2 py-0.5 font-deadlock text-[9.5px] font-black uppercase tracking-wider shadow-md ${meta.badgeClass}`}
                                      >
                                        <span className="skew-x-6 inline-flex items-center gap-1">
                                          <WikiChangeIcon kind={badgeKind} className="h-2.5 w-2.5" />
                                          <span>{meta.label}</span>
                                        </span>
                                      </span>
                                    );
                                  })()}
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="font-deadlock text-xs font-black uppercase tracking-wider text-neutral-300 bg-black/60 border border-white/10 px-2.5 py-0.5 rounded-[3px] backdrop-blur-sm">
                                    {slotStyle.label} • Tier {item.tier} • {item.cost.toLocaleString("pt-BR")} Almas
                                  </span>
                                </div>
                              </div>
                            </div>


                          </div>

                          {/* Conteúdo interno */}
                          <div
                            className="relative space-y-3 p-4 sm:p-5 shadow-[inset_0_16px_32px_rgba(0,0,0,0.42)]"
                            style={{
                              background: `linear-gradient(180deg, color-mix(in srgb, ${itemColor} 9%, transparent) 0%, rgba(11,14,13,0.92) 32%, rgba(6,8,7,0.98) 100%), linear-gradient(to top left, rgba(4,6,5,0.92) 10%, rgba(10,13,12,0.6) 55%, color-mix(in srgb, ${itemColor} 12%, transparent) 100%)`,
                            }}
                          >
                            <ul className="space-y-2.5">
                              {entries.map((entry, eIdx) => {
                                const ptFull = translateText(entry.originalPlain);
                                const ptText = ptFull
                                  ? entry.nested
                                    ? ptFull
                                    : stripLeadingPrefix(ptFull)
                                  : null;

                                return (
                                  <li
                                    key={eIdx}
                                    className={`group flex items-start gap-3 text-sm leading-relaxed text-neutral-200/95 transition-colors hover:bg-white/[0.02] p-1 -mx-1 rounded-[4px] ${
                                      entry.nested ? "pl-6 text-[13px] text-neutral-400" : ""
                                    }`}
                                  >
                                    <span
                                      aria-hidden
                                      className={`shrink-0 ${
                                        entry.nested
                                          ? "mt-2 h-1.5 w-1.5 rounded-full border border-neutral-500 bg-transparent"
                                          : "mt-[7px] h-2 w-2 rotate-45 rounded-[1px] border border-white/20 transition-transform group-hover:scale-125"
                                      }`}
                                      style={!entry.nested ? {
                                        backgroundColor: itemColor,
                                        boxShadow: `0 0 10px color-mix(in srgb, ${itemColor} 65%, transparent)`,
                                      } : undefined}
                                    />
                                    <div className="min-w-0 flex-1 space-y-1">
                                      <p>
                                        {ptText
                                          ? renderFormattedLine(ptText, highlight)
                                          : renderRuns(entry.block.runs, highlight, entry.skipChars)}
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

                    if (node.kind === "topic-card") {
                      const hasColon = node.entries[0]?.hasColonPrefix ?? false;
                      const firstPt = hasColon
                        ? translateText(node.entries[0]?.originalPlain ?? "")
                        : null;
                      const colonPt = firstPt ? firstPt.indexOf(":") : -1;
                      const displayTopic =
                        hasColon && firstPt && colonPt > 1 && colonPt <= 36
                          ? firstPt.slice(0, colonPt).trim()
                          : node.topic;

                      return (
                        <TopicCard
                          key={`topic-${node.topic}-${idx}`}
                          node={node}
                          idx={idx}
                          displayTopic={displayTopic}
                          highlight={highlight}
                          translateText={translateText}
                          renderFormattedLine={renderFormattedLine}
                          renderRuns={renderRuns}
                          renderInlineLinksRow={renderInlineLinksRow}
                          stripLeadingPrefix={stripLeadingPrefix}
                          renderHighlightedText={renderHighlightedText}
                          isGrid={group.isGrid}
                        />
                      );
                    }








                    // bullet-panel: grupo de bullets gerais em painel tático
                    return (
                      <div
                        key={`bp-${idx}`}
                        className="dl-noise dl-halftone relative overflow-hidden rounded-[3px_8px_3px_6px] border border-amber-500/25 border-l-[3px] border-l-amber-500/75 bg-gradient-to-b from-amber-500/[0.05] via-[#0a0d0c] to-[#060807] px-5 py-4 sm:px-6 sm:py-4.5 shadow-[inset_0_0_32px_rgba(0,0,0,0.6),0_14px_34px_rgba(0,0,0,0.65)]"
                      >
                        <div
                          aria-hidden
                          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-amber-500/65 via-white/15 to-transparent"
                        />
                        <ul className="relative space-y-1">
                          {node.entries.map((entry, eIdx) => {
                            const ptFull = translateText(entry.originalPlain);
                            return (
                              <li
                                key={eIdx}
                                className={`group flex items-start gap-3 text-sm leading-relaxed text-neutral-200/95 transition-colors hover:bg-white/[0.03] px-2 py-1.5 -mx-2 rounded-[4px] ${
                                  entry.nested ? "pl-8 text-[13px] text-neutral-400" : ""
                                } ${
                                  eIdx > 0 && !entry.nested ? "border-t border-white/[0.04]" : ""
                                }`}
                              >
                                <span
                                  aria-hidden
                                  className={`shrink-0 rotate-45 rounded-[1px] ${
                                    entry.nested
                                      ? "mt-[8px] h-1.5 w-1.5 border border-amber-400/50 bg-transparent"
                                      : "mt-[7px] h-2 w-2 border border-amber-200/40 bg-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.55)] transition-transform group-hover:scale-125"
                                  }`}
                                />
                                <div className="min-w-0 flex-1 space-y-1">
                                  <p>
                                    {ptFull
                                      ? renderFormattedLine(ptFull, highlight)
                                      : renderRuns(entry.block.runs, highlight)}
                                  </p>
                                  {ptFull && renderInlineLinksRow(entry.block.runs)}
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    );
                  })}
                    </div>
                  ))}
                </div>
              )}
                </>
              )}
            </article>
          )}
        </div>
      )}
      {activeAbility && (
        <AbilityTooltip
          hero={activeAbility.hero}
          targetAbility={activeAbility.ability}
          abilities={abilitiesCache[activeAbility.hero.id]}
          x={activeAbility.x}
          y={activeAbility.y}
          closing={activeAbility.closing}
          tooltipRef={abilityTooltipRef}
        />
      )}
    </div>
  );
}

function AbilityTooltip({
  hero,
  targetAbility,
  abilities,
  x,
  y,
  closing,
  tooltipRef,
}: {
  hero: PatchHeroRef;
  targetAbility: PatchHeroAbilityRef;
  abilities?: HeroAbilityFull[];
  x: number;
  y: number;
  closing: boolean;
  tooltipRef: RefObject<HTMLDivElement | null>;
}) {
  const vW = typeof window !== "undefined" ? window.innerWidth : 1920;
  const vH = typeof window !== "undefined" ? window.innerHeight : 1080;
  const tipWidth = Math.min(544, Math.max(280, vW - 24));

  let posX = x - tipWidth / 2;
  if (posX + tipWidth > vW - 12) posX = vW - tipWidth - 12;
  if (posX < 12) posX = 12;

  // Ancorado pela base acima do gatilho para expandir sempre para cima
  const bottom = Math.max(12, vH - y + 8);
  const maxHeight = Math.max(180, y - 20);
  const animClass = closing ? "lp-ability-tip-exit" : "lp-ability-tip-enter";
  const heroColor = hero.rgb ? `rgb(${hero.rgb.join(", ")})` : "#f59e0b";

  if (!abilities) {
    return createPortal(
      <div
        ref={tooltipRef}
        className="fixed z-[100] pointer-events-auto px-3"
        style={{
          left: posX,
          bottom,
          width: tipWidth,
        }}
      >
        <div
          key={`loading-${hero.id}-${targetAbility.nameEn}`}
          className={`${animClass} dl-panel dl-noise flex flex-col items-center justify-center gap-4 rounded-[3px] border-2 bg-[#070908] p-12 shadow-2xl`}
          style={{ borderColor: `color-mix(in srgb, ${heroColor} 40%, #1b2621)` }}
        >
          <DeadlockLoadingLogo size="sm" />
          <p className="font-deadlock text-xs font-black uppercase tracking-[0.2em] text-amber-500/80">
            Carregando Habilidades...
          </p>
        </div>
      </div>,
      document.body
    );
  }

  const matched = abilities.find(
    (a) =>
      a.name.toLowerCase() === targetAbility.namePt.toLowerCase() ||
      a.name.toLowerCase() === targetAbility.nameEn.toLowerCase()
  );
  const slot = matched?.slot ?? 1;

  return createPortal(
    <div
      ref={tooltipRef}
      className="fixed z-[100] pointer-events-auto"
      style={{
        left: posX,
        bottom,
        width: tipWidth,
      }}
    >
      <div
        key={`${hero.id}-${targetAbility.nameEn}`}
        className={`${animClass} lp-scroll overflow-y-auto px-3`}
        style={{ maxHeight }}
      >
        <AbilityBar
          abilities={abilities}
          initialSlot={slot}
          hideSelector
          accent={heroColor}
        />
      </div>
    </div>,
    document.body
  );
}