"use client";

import Image from "next/image";
import { TagLabel } from "@/components/ui/TagLabel";
import type { RefObject, Dispatch, SetStateAction, MouseEvent } from "react";
import { getPatchTopicVisual, PATCH_TEXTURES } from "@/lib/data/config";
import type { SteamPatchNote } from "@/lib/deadlock";
import type { LanguageMode, PatchBandKind, ImpactCounters } from "../patchShared";
import type { PatchImpactBand, WikiPatchClassificationView } from "../hooks/usePatchHighlights";
import { exportPatchHighlightsToPng } from "../exportPatchHighlightsPng";
import { HighlightTip, HighlightTileBox } from "./HighlightTip";
import { WikiChangeIcon } from "./WikiChangeIcon";
import { PatchHighlightsSection } from "./PatchHighlightsSection";
import { classifyItemBand, cleanPatchTitle, formatFullDate, isPatchNoteChangeText } from "../patchText";

interface Props {
  activeNote: SteamPatchNote;
  activeDisplayTitle: string;
  latestId: string;
  menuRef: RefObject<HTMLDivElement | null>;
  setMenuOpen: Dispatch<SetStateAction<boolean>>;
  menuOpen: boolean;
  copyShareLink: () => Promise<void>;
  copied: boolean;
  patchHighlights: {
    heroesCount: number;
    itemsCount: number;
    bands: PatchImpactBand[];
    heroWikiKinds: Map<number, any>;
    itemBandByClass: Map<string, { band: PatchBandKind; counters: ImpactCounters }>;
    hasClassification: boolean;
  };
  isWaitingPt: boolean;
  isExportingHighlights: boolean;
  handleExportHighlights: () => Promise<void>;
  noteSearch: string;
  setNoteSearch: Dispatch<SetStateAction<string>>;
  searchMatchIndex?: number;
  searchTotalMatches?: number;
  handleSearchNext?: () => void;
  handleSearchPrev?: () => void;
  showHighlights: boolean;
  handleJumpToPatchCard: (e: MouseEvent<HTMLAnchorElement>, targetId: string) => void;
  sections: { kind: "section"; id: string; title: string }[];
  highlight: string;
  translateSectionTitle: (title: string) => string;
}

export function PatchEditorialHeader({
  activeNote,
  activeDisplayTitle,
  latestId,
  menuRef,
  setMenuOpen,
  menuOpen,
  copyShareLink,
  copied,
  patchHighlights,
  isWaitingPt,
  isExportingHighlights,
  handleExportHighlights,
  noteSearch,
  setNoteSearch,
  searchMatchIndex = 0,
  searchTotalMatches = 0,
  handleSearchNext,
  handleSearchPrev,
  showHighlights,
  handleJumpToPatchCard,
  sections,
  highlight,
  translateSectionTitle,
}: Props) {
  return (
<div className="dl-noise dl-halftone relative z-20 overflow-hidden rounded-[3px_10px_3px_8px] border border-[#d95b2a]/30 border-l-[3px] border-l-[#d95b2a] bg-gradient-to-br from-[#262115] via-[#0e1316] to-[#070707] shadow-[inset_0_0_32px_rgba(0,0,0,0.65),6px_6px_0_rgba(0,0,0,0.3)] sm:shadow-[inset_0_0_32px_rgba(0,0,0,0.65),12px_12px_0_rgba(0,0,0,0.3)]">
                {/* Luz ambiente superior */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_left,rgba(217,91,42,0.14),transparent_60%)]"
                />
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-[#d95b2a]/85 via-[#f7e9d5]/20 to-transparent"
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
                      alt={activeDisplayTitle}
                      className="block w-full h-auto"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070707]/85 via-[#070707]/20 to-transparent" />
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
                        <TagLabel text="MAIS RECENTE" />
                      )}
                      <span
                        className={`-skew-x-6 inline-flex items-center rounded-none border px-3 py-1 font-deadlock text-[11px] font-black uppercase tracking-wider shadow-[4px_4px_0_rgba(0,0,0,0.35)] ${
                          activeNote.category === "balance"
                            ? "border-[#10b981] bg-[#0b3d2e] text-[#5ce1b6]"
                            : "border-[#0ea5e9] bg-[#0c2f3d] text-[#60cde3]"
                        }`}
                      >
                        <span className="skew-x-6">
                          {activeNote.category === "balance" ? "Atualização / Balance" : "Anúncio Oficial"}
                        </span>
                      </span>
                      <div className="inline-flex items-center gap-1.5 font-mono text-xs text-[#f4efe6] bg-[#151515] border border-[#333333] px-3 py-1 rounded-none shadow-[4px_4px_0_rgba(0,0,0,0.35)]">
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
                              className={`absolute right-0 top-full z-40 mt-2 w-48 origin-top-right overflow-hidden rounded-[8px] border border-neutral-800 bg-[#0f0f0f] shadow-[0_12px_32px_rgba(0,0,0,0.85)] backdrop-blur-md transition-all duration-200 ease-out ${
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

                  <h2 className="font-deadlock font-title-official text-3xl sm:text-5xl font-black uppercase italic leading-[1.05] tracking-tight text-[#f7e9d5] drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
                    {activeDisplayTitle}
                  </h2>

                  {/* Divisor com Losango */}
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className="h-2 w-2 shrink-0 rotate-45 rounded-[1px] bg-[#d95b2a] shadow-[0_0_8px_rgba(217,91,42,0.8)]"
                    />
                    <div className="h-px flex-1 bg-gradient-to-r from-[#d95b2a]/70 via-[#ffe14d]/20 to-transparent" />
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
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          if (e.shiftKey) {
                            handleSearchPrev?.();
                          } else {
                            handleSearchNext?.();
                          }
                        } else if (e.key === "Escape") {
                          e.preventDefault();
                          setNoteSearch("");
                        }
                      }}
                      placeholder="Filtrar linhas, heróis ou itens nesta atualização..."
                      className="w-full rounded-[5px] border border-[#f7e9d5]/15 bg-[#0d0d0d] py-2.5 pl-9 pr-28 text-sm text-[#f7e9d5] placeholder:text-[#f7e9d5]/40 outline-none transition-all shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)] focus:border-[#d95b2a] focus:shadow-[0_0_0_3px_rgba(217,91,42,0.22)]"
                    />
                    {noteSearch && (
                      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5 bg-[#0d0d0d]/90 pl-1 rounded-[3px]">
                        <span className="font-mono text-[11px] text-neutral-400 select-none px-1">
                          {searchTotalMatches > 0
                            ? `${searchMatchIndex + 1}/${searchTotalMatches}`
                            : "0/0"}
                        </span>
                        <button
                          type="button"
                          onClick={handleSearchPrev}
                          title="Anterior (Shift+Enter)"
                          aria-label="Ocorrência anterior"
                          className="p-1 text-neutral-400 hover:text-amber-300 transition-colors cursor-pointer"
                        >
                          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="m18 15-6-6-6 6"/>
                          </svg>
                        </button>
                        <button
                          type="button"
                          onClick={handleSearchNext}
                          title="Próxima (Enter)"
                          aria-label="Próxima ocorrência"
                          className="p-1 text-neutral-400 hover:text-amber-300 transition-colors cursor-pointer"
                        >
                          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="m6 9 6 6 6-6"/>
                          </svg>
                        </button>
                        <button
                          type="button"
                          onClick={() => setNoteSearch("")}
                          title="Limpar (Esc)"
                          aria-label="Limpar busca"
                          className="p-1 text-neutral-400 hover:text-white transition-colors cursor-pointer"
                        >
                          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <path d="M18 6 6 18M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    )}
                  </div>

                  {showHighlights && (
                    <div className="flex flex-wrap gap-2">
                      {patchHighlights.bands.map((band) => {
                        const solidBandClass =
                          band.kind === "buff"
                            ? "border-[#10b981] bg-[#0a3a2a] text-[#6ee7b7]"
                            : band.kind === "nerf"
                              ? "border-[#f43f5e] bg-[#3d0c18] text-[#fda4af]"
                              : band.kind === "new"
                                ? "border-[#f59e0b] bg-[#3d2607] text-[#fde68a]"
                                : "border-[#f59e0b] bg-[#332208] text-[#fcd34d]";
                        return (
                          <a
                            key={band.kind}
                            href={`#band-${band.kind}`}
                            onClick={(e) => handleJumpToPatchCard(e, `band-${band.kind}`)}
                            className={`inline-flex items-center gap-2 rounded-none border px-3 py-1.5 font-deadlock text-[11px] font-black uppercase tracking-wider shadow-[4px_4px_0_rgba(0,0,0,0.35)] transition-[transform,filter] duration-150 hover:-translate-y-0.5 hover:brightness-115 ${solidBandClass}`}
                          >
                            <WikiChangeIcon kind={band.kind} className="h-2.5 w-2.5" />
                            <span>{band.title}</span>
                            <span className="opacity-85">
                              {[
                                band.heroes.length > 0 ? `${band.heroes.length} heróis` : "",
                                band.itemsCount > 0 ? `${band.itemsCount} itens` : "",
                              ]
                                .filter(Boolean)
                                .join(" • ")}
                            </span>
                          </a>
                        );
                      })}
                    </div>
                  )}

                  {sections.length > 0 && !highlight && (
                    <div className="flex flex-wrap gap-2">
                      {sections.map((sec) => (
                        <a
                          key={sec.id}
                          href={`#${sec.id}`}
                          onClick={(e) => handleJumpToPatchCard(e, sec.id)}
                          className="rounded-none border border-[#323232] bg-[#131313] px-3.5 py-1.5 font-deadlock text-[11px] font-black uppercase tracking-wider text-[#f7e9d5] shadow-[4px_4px_0_rgba(0,0,0,0.35)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#d95b2a] hover:bg-[#1a120c] hover:text-[#f59e0b]"
                        >
                          {translateSectionTitle(sec.title)}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
  );
}
