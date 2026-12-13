"use client";

import Link from "next/link";
import type { Dispatch, SetStateAction } from "react";
import DeadlockLoadingLogo from "@/components/ui/DeadlockLoadingLogo";
import type { SteamPatchNote } from "@/lib/deadlock";
import type { PatchNoteTranslationResponse } from "@/lib/backend/types";
import { cleanPatchTitle, formatShortDate, translatePatchTitle } from "../patchText";
import type { CategoryFilter, LanguageMode } from "../patchShared";

interface Props {
  listSearch: string;
  setListSearch: Dispatch<SetStateAction<CategoryFilter extends any ? string : string>>;
  setCategory: Dispatch<SetStateAction<CategoryFilter>>;
  category: CategoryFilter;
  activeNote: SteamPatchNote;
  selectPatch: (id: string) => void;
  filteredNotes: SteamPatchNote[];
  latestId: string;
  lang: LanguageMode;
  translationsByGid: Record<string, PatchNoteTranslationResponse>;
  titleTranslationsByGid?: Record<string, string>;
  className?: string;
}

export function PatchNotesSidebar({
  listSearch,
  setListSearch,
  setCategory,
  category,
  activeNote,
  selectPatch,
  filteredNotes,
  latestId,
  lang,
  translationsByGid,
  titleTranslationsByGid = {},
  className,
}: Props) {
  return (
    <aside className={`dl-noise dl-halftone relative z-20 rounded-[3px_8px_3px_6px] border border-white/12 bg-[#080808] p-3.5 sm:p-4 space-y-3.5 shadow-[inset_0_0_24px_rgba(0,0,0,0.5),6px_6px_0_rgba(0,0,0,0.25)] sm:shadow-[inset_0_0_24px_rgba(0,0,0,0.5),12px_12px_0_rgba(0,0,0,0.25)] lg:sticky lg:top-[calc(var(--topbar-h)+1.5rem)] ${className || ""}`}>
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
                className="w-full rounded-[5px] border border-[#f7e9d5]/15 bg-[#070707] py-2 pl-8 pr-7 text-xs text-[#f7e9d5] placeholder:text-[#f7e9d5]/40 outline-none transition-all focus:border-[#60cde3]/70 focus:shadow-[0_0_0_3px_rgba(96,205,227,0.12)]"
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
            <div className="grid grid-cols-3 gap-1 rounded-[5px] border border-white/10 bg-[#0a0a0a] p-1">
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
                      ? "bg-[#d95b2a] text-[#f7e9d5] shadow-[0_2px_8px_rgba(217,91,42,0.35)]"
                      : "text-[#f7e9d5]/60 hover:text-[#f7e9d5] hover:bg-white/[0.04]"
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
                className="w-full rounded-[5px] border border-[#f7e9d5]/15 bg-[#070707] px-3 py-2.5 text-xs font-bold text-[#f7e9d5] outline-none focus:border-[#d95b2a]/70"
              >
                {filteredNotes.map((n) => {
                  const rawTitle =
                    lang === "pt"
                      ? translationsByGid[n.id]?.titlePt ||
                        titleTranslationsByGid[n.id] ||
                        translatePatchTitle(n.title)
                      : n.title;
                  const itemTitle = cleanPatchTitle(rawTitle);
                  return (
                    <option key={n.id} value={n.id}>
                      {formatShortDate(n.publishedAt)} — {itemTitle}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Lista rolável no desktop */}
            <div className="hidden lg:block lp-scroll max-h-[calc(100svh-17rem)] overflow-y-auto space-y-1.5 pr-1.5">
              {filteredNotes.length === 0 ? (
                <div className="rounded-[4px] border border-white/10 bg-[#0a0a0a] p-6 text-center">
                  <p className="text-xs text-neutral-500">
                    Nenhuma nota encontrada.
                  </p>
                </div>
              ) : (
                filteredNotes.map((n) => {
                  const isActive = activeNote?.id === n.id;
                  const isLatest = n.id === latestId;
                  const rawTitle =
                    lang === "pt"
                      ? translationsByGid[n.id]?.titlePt ||
                        titleTranslationsByGid[n.id] ||
                        translatePatchTitle(n.title)
                      : n.title;
                  const itemTitle = cleanPatchTitle(rawTitle);

                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => selectPatch(n.id)}
                      className={`group relative w-full text-left rounded-[3px_6px_3px_5px] border p-2.5 transition-all cursor-pointer space-y-1.5 ${
                        isActive
                          ? "border-amber-500/60 border-l-[3px] border-l-amber-400 bg-gradient-to-r from-[#281d0c] via-[#111111] to-[#0a0a0a] shadow-[inset_0_0_16px_rgba(245,158,11,0.12),0_4px_16px_rgba(0,0,0,0.5)]"
                          : "border-white/[0.08] bg-[#0a0a0a] hover:border-white/20 hover:bg-[#0f0f0f] shadow-[0_2px_8px_rgba(0,0,0,0.35)]"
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
                        {itemTitle}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </aside>
  );
}
