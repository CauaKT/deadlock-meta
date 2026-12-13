"use client";

import Image from "next/image";
import Link from "next/link";
import type { JSX, MouseEvent, CSSProperties } from "react";
import { getPatchTopicVisual, getPatchTopicVisualFromSubject, SLOT_META } from "@/lib/data/config";
import type { PatchHeroAbilityRef, PatchNoteInline } from "@/lib/deadlock";
import { WIKI_BADGE_META, SECTION_STYLE_META, type EditorialNode, type LanguageMode, type PatchHeroRef, type PatchItemRef, type WikiHeroChangeKind, type PatchBandKind, type ImpactCounters } from "../patchShared";
import type { PatchImpactBand } from "../hooks/usePatchHighlights";
import { renderFormattedLine, renderHighlightedText, renderRuns, renderStatTransitions } from "./patchRender";
import { getRunsPlainText, stripLeadingPrefix, stripAbilityDashPrefix } from "../patchText";
import { WikiChangeIcon } from "./WikiChangeIcon";
import { TopicCard } from "./TopicCard";
import { AbilityTooltip } from "./AbilityTooltip";
import { SkylineDivider } from "@/components/ui/SkylineDivider";
import { SectionTitle } from "./SectionTitle";




interface Props {
  group: { isGrid: boolean; nodes: { node: EditorialNode; idx: number }[] };
  gIdx: number;
  translateText: (original: string) => string | null;
  highlight: string;
  translateSectionTitle: (title: string) => string;
  renderInlineLinksRow: (runs: PatchNoteInline[]) => JSX.Element | null;
  patchHighlights: {
    heroesCount: number;
    itemsCount: number;
    bands: PatchImpactBand[];
    heroWikiKinds: Map<number, WikiHeroChangeKind[]>;
    itemBandByClass: Map<string, { band: PatchBandKind; counters: ImpactCounters }>;
    hasClassification: boolean;
  };
  highlightedTarget: { id: string; token: number } | null;
  lang: LanguageMode;
  activeAbility: { hero: PatchHeroRef; ability: PatchHeroAbilityRef; x: number; y: number; closing: boolean } | null;
  handleAbilityClick: (hero: PatchHeroRef, ab: PatchHeroAbilityRef, el: HTMLElement) => Promise<void>;
}

function isBoldHeadingParagraph(runs: PatchNoteInline[], plainText: string): boolean {
  const trimmed = plainText.trim();
  if (!trimmed || trimmed.length > 90) return false;
  const nonSpaceRuns = runs.filter((r) => r.text.trim().length > 0);
  if (nonSpaceRuns.length === 0) return false;
  return nonSpaceRuns.every((r) => Boolean(r.bold));
}

export function GroupedEditorialNodesItem({
  group,
  gIdx,
  translateText,
  highlight,
  translateSectionTitle,
  renderInlineLinksRow,
  patchHighlights,
  highlightedTarget,
  lang,
  activeAbility,
  handleAbilityClick,
}: Props) {
  return (
                    <div
                      key={`group-${gIdx}`}
                      className={group.isGrid ? "grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch" : "space-y-5"}
                    >
                      {group.nodes.map(({ node, idx }) => {
                    if (node.kind === "quote") {
                      return (
                        <blockquote
                          key={`q-${idx}`}
                          style={{ backgroundColor: "color-mix(in srgb, #d95b2a 10%, #070707)" }}
                          className="dl-noise dl-halftone relative overflow-hidden rounded-[3px_10px_3px_8px] border border-[#d95b2a]/40 border-l-[3px] border-l-[#ffe14d] px-6 py-5 sm:px-7 sm:py-6 shadow-[6px_6px_0_rgba(0,0,0,0.25)] sm:shadow-[12px_12px_0_rgba(0,0,0,0.25)]"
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
                          <div className="relative pl-4 sm:pl-5 pr-4 text-[15px] sm:text-base italic leading-relaxed text-[#f7e9d5]/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)] space-y-2">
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
                      const translatedTitle = translateSectionTitle(node.title);
                      return (
                        <div 
                          key={`${node.id}-${idx}`} 
                          id={node.id} 
                          className="scroll-mt-[calc(var(--skyline-h,200px)+var(--topbar-h)+2rem)] pt-10 first:pt-4 pb-2"
                        >
                          <SectionTitle title={translatedTitle} />
                        </div>
                      );
                    }

                    if (node.kind === "heading") {
                      const text = translateText(node.text) ?? node.text;
                      return (
                        <h4
                          key={`h-${idx}`}
                          className="pt-2 font-deadlock text-lg sm:text-xl font-black tracking-tight text-[#f7e9d5]"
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
                          className="rounded-[5px] border border-neutral-800/90 bg-[#0d0d0d] p-4 flex justify-center"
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
                      return (
                        <div
                          key={`p-group-${idx}`}
                          className="dl-noise dl-halftone relative overflow-hidden rounded-[3px_8px_3px_6px] border-2 border-white/12 bg-gradient-to-b from-[#0e1316] via-[#0a0d0e] to-[#070707] px-5 py-4.5 sm:px-6 sm:py-5 shadow-[inset_0_0_32px_rgba(0,0,0,0.6),6px_6px_0_rgba(0,0,0,0.25)] sm:shadow-[inset_0_0_32px_rgba(0,0,0,0.6),12px_12px_0_rgba(0,0,0,0.25)] space-y-4"
                        >
                          <div
                            aria-hidden
                            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-amber-500/60 via-white/20 to-transparent"
                          />
                          {node.blocks.map((pb, pIdx) => {
                            const plain = getRunsPlainText(pb.runs).trim();
                            const pt = translateText(plain);
                            const textToDisplay = pt ?? plain;
                            const isHeading = isBoldHeadingParagraph(pb.runs, plain);

                            if (isHeading) {
                              return (
                                <div
                                  key={pIdx}
                                  className={pIdx > 0 ? "pt-3 border-t border-white/10" : ""}
                                >
                                  <h4 className="font-deadlock text-base sm:text-lg font-black uppercase tracking-wide text-[#f7e9d5]">
                                    {renderHighlightedText(textToDisplay, highlight)}
                                  </h4>
                                </div>
                              );
                            }

                            return (
                              <div key={pIdx} className="space-y-1.5">
                                <p className="relative text-sm sm:text-[15px] leading-relaxed text-neutral-200/95">
                                  {pt
                                    ? renderStatTransitions(pt, highlight)
                                    : renderRuns(pb.runs, highlight)}
                                </p>
                                {pt && renderInlineLinksRow(pb.runs)}
                              </div>
                            );
                          })}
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
                          ? `color-mix(in srgb, ${heroColor} 45%, #222222)`
                          : "rgba(255, 255, 255, 0.16)",
                        backgroundColor: `color-mix(in srgb, ${heroColor} 9%, #070707)`,
                      };

                      const heroTargetId = `hero-${hero.id}`;
                      const isHighlighted = highlightedTarget?.id === heroTargetId;

                      return (
                        <section
                          key={`hero-${hero.id}-${idx}`}
                          id={heroTargetId}
                          style={cardBorder}
                          className="dl-noise dl-halftone scroll-mt-[calc(var(--topbar-h)+1.5rem)] relative overflow-hidden rounded-[3px_8px_3px_6px] border-2 shadow-[6px_6px_0_rgba(0,0,0,0.25)] sm:shadow-[12px_12px_0_rgba(0,0,0,0.25)]"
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
                                ? `linear-gradient(135deg, color-mix(in srgb, ${heroColor} 14%, #111111), #0a0a0a 75%)`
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
                                    {renderHighlightedText(hero.name, highlight)}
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
                            className="relative space-y-3 p-4 sm:p-5"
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
                                    ? `linear-gradient(135deg, color-mix(in srgb, ${heroColor} 10%, #111111), #0a0a0a 65%)`
                                    : "linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(7,7,7,0.8) 100%)",
                                }}
                              >
                                <div className="mb-3.5 flex items-center justify-between gap-3 border-b border-white/[0.08] pb-2.5">
                                  <div className="flex items-center gap-2.5">
                                    <span
                                      aria-hidden
                                      className="h-3.5 w-1 rounded-full shadow-[0_0_8px_currentColor]"
                                      style={{ backgroundColor: heroColor, color: heroColor }}
                                    />
                                    <h4 className="font-deadlock text-xs sm:text-sm font-black uppercase tracking-widest text-[#f7e9d5]">
                                      {renderHighlightedText("Status Base & Geral", highlight)}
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
                                      ? `linear-gradient(135deg, color-mix(in srgb, ${heroColor} 10%, #111111), #0a0a0a 65%)`
                                      : "linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(7,7,7,0.8) 100%)",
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
                                        <h4 className="truncate font-deadlock text-base sm:text-lg font-black tracking-wide text-[#f7e9d5] drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] transition-colors group-hover/ab-tip:text-white">
                                          {renderHighlightedText(abTitle, highlight)}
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
                            borderColor: `color-mix(in srgb, ${itemColor} 45%, #222222)`,
                            backgroundColor: `color-mix(in srgb, ${itemColor} 8%, #070707)`,
                          }}
                          className={`dl-noise dl-halftone scroll-mt-[calc(var(--topbar-h)+1.5rem)] relative overflow-hidden rounded-[3px_8px_3px_6px] border-2 shadow-[6px_6px_0_rgba(0,0,0,0.25)] sm:shadow-[12px_12px_0_rgba(0,0,0,0.25)] ${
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
                              background: `linear-gradient(135deg, color-mix(in srgb, ${itemColor} 14%, #111111), #0a0a0a 75%)`,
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
                                    {renderHighlightedText(itemTitle, highlight)}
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
                            className="relative space-y-3 p-4 sm:p-5"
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
                        className="dl-noise dl-halftone relative overflow-hidden rounded-[3px_8px_3px_6px] border-2 border-white/12 bg-gradient-to-b from-[#0e1316] via-[#0a0d0e] to-[#070707] px-5 py-4 sm:px-6 sm:py-4.5 shadow-[inset_0_0_32px_rgba(0,0,0,0.6),6px_6px_0_rgba(0,0,0,0.25)] sm:shadow-[inset_0_0_32px_rgba(0,0,0,0.6),12px_12px_0_rgba(0,0,0,0.25)]"
                      >
                        <div
                          aria-hidden
                          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-amber-500/75 via-white/20 to-transparent"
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
                  );
}
