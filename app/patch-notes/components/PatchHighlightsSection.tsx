"use client";

import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, MouseEvent } from "react";
import type { PatchImpactBand } from "../hooks/usePatchHighlights";
import { type ImpactCounters, type PatchBandKind, type PatchHeroRef, type PatchItemRef, type WikiHeroChangeKind, type HighlightPreview, type LanguageMode } from "../patchShared";
import { SLOT_META, PATCH_TEXTURES } from "@/lib/data/config";
import { WikiChangeIcon } from "./WikiChangeIcon";
import { HighlightTip, HighlightTileBox } from "./HighlightTip";

type Props = {
  patchHighlights: {
    heroesCount: number;
    itemsCount: number;
    bands: PatchImpactBand[];
    heroWikiKinds: Map<number, WikiHeroChangeKind[]>;
    itemBandByClass: Map<string, { band: PatchBandKind; counters: ImpactCounters }>;
    hasClassification: boolean;
  };
  highlightedTarget: { id: string; token: number } | null;
  handleJumpToPatchCard: (e: MouseEvent<HTMLAnchorElement>, targetId: string) => void;
};

export function PatchHighlightsSection({ patchHighlights, highlightedTarget, handleJumpToPatchCard }: Props) {
  return (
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
  );
}
