"use client";
/* eslint-disable @next/next/no-img-element */
import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect } from "react";
import { PatchSectionGroup } from "./components/PatchSectionGroup";
import { SECTION_STYLE_META } from "./patchShared";

import { useEffect, useMemo, useState, useRef, useCallback, type CSSProperties, type MouseEvent } from "react";
import { getHeroAbilities } from "./actions";
import DeadlockLoadingLogo from "@/components/ui/DeadlockLoadingLogo";
import { getPatchNoteTranslation, getPatchNoteTitles } from "@/lib/backend/client";
import type { PatchNoteTranslationResponse } from "@/lib/backend/types";
import { getPatchTopicVisual, getPatchTopicVisualFromSubject, PATCH_TEXTURES, SLOT_META, type PatchTopicVisual } from "@/lib/data/config";
import { exportPatchHighlightsToPng } from "./exportPatchHighlightsPng";
import { renderFormattedLine, renderHighlightedText, renderRuns, renderStatTransitions } from "./components/patchRender";
import { WikiChangeIcon } from "./components/WikiChangeIcon";
import { TopicCard } from "./components/TopicCard";
import { HighlightTip, HighlightTileBox } from "./components/HighlightTip";
import { AbilityTooltip } from "./components/AbilityTooltip";
import { type CategoryFilter, type LanguageMode, type ImpactCounters, type PatchBandKind, type PatchHeroRef, type PatchItemRef, type WikiHeroChangeKind, type HighlightPreview, WIKI_BADGE_META, type HeroBulletEntry, type HeroAbilitySubGroup, type ItemBulletEntry, type GeneralBulletEntry, type EditorialNode } from "./patchShared";
import { PatchHighlightsSection } from "./components/PatchHighlightsSection";
import { usePatchHighlights, type PatchImpactBand, type WikiPatchClassificationView } from "./hooks/usePatchHighlights";
import { useEditorialNodes } from "./hooks/useEditorialNodes";
import { classifyItemBand, cleanPatchTitle, formatFullDate, formatShortDate, getRunsPlainText, isPatchNoteChangeText, matchHeroAbility, stripAbilityDashPrefix, stripLeadingPrefix } from "./patchText";

import type { PatchHeroAbilityRef, PatchNoteBlock, PatchNoteInline, SteamPatchNote, HeroAbilityFull } from "@/lib/deadlock";



interface Props {
  notes: SteamPatchNote[];
  heroLinks: Record<string, PatchHeroRef>;
  itemLinks: Record<string, PatchItemRef>;
  wikiByGid: Record<string, WikiPatchClassificationView>;
  initialPatchId?: string;
  initialTranslations?: Record<string, PatchNoteTranslationResponse>;
  initialTitleTranslations?: Record<string, string>;
}

import { PatchNotesSidebar } from "./components/PatchNotesSidebar";
import { PatchEditorialHeader } from "./components/PatchEditorialHeader";
import { GroupedEditorialNodesItem } from "./components/GroupedEditorialNodesItem";

export default function PatchNotesClient({
  wikiByGid,
  notes,
  heroLinks,
  itemLinks,
  initialPatchId,
  initialTranslations,
  initialTitleTranslations,
}: Props) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const articleRef = useRef<HTMLElement | null>(null);

  const useIsomorphicLayoutEffect =
    typeof window !== "undefined" ? useLayoutEffect : useEffect;
  const [selectedId, setSelectedId] = useState<string>(() => {
    if (initialPatchId && notes.some((n) => n.id === initialPatchId)) {
      return initialPatchId;
    }
    return notes[0]?.id ?? "";
  });
  const [listSearch, setListSearch] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [noteSearch, setNoteSearch] = useState("");
  const [searchMatchIndex, setSearchMatchIndex] = useState(0);
  const [searchTotalMatches, setSearchTotalMatches] = useState(0);

  const [copied, setCopied] = useState(false);
  const [lang, setLang] = useState<LanguageMode>("pt");
  const [translationsByGid, setTranslationsByGid] = useState<
    Record<string, PatchNoteTranslationResponse>
  >(() => initialTranslations ?? {});
  const [titleTranslationsByGid, setTitleTranslationsByGid] = useState<
    Record<string, string>
  >(() => initialTitleTranslations ?? {});

  useEffect(() => {
    // Se não temos quase nada de títulos (ex: SSR timeout), busca do client
    if (Object.keys(titleTranslationsByGid).length < Math.min(notes.length, 5)) {
      void getPatchNoteTitles().then((res) => {
        if (res && Object.keys(res).length > 0) {
          setTitleTranslationsByGid((prev) => ({ ...prev, ...res }));
        }
      });
    }
  }, [notes.length]);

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
      const titlePt = tr?.titlePt || titleTranslationsByGid[n.id];
      const ptMatch =
        (titlePt && titlePt.toLowerCase().includes(q)) ||
        (tr && Object.values(tr.translations).some((v) => v.toLowerCase().includes(q)));
      return (
        n.title.toLowerCase().includes(q) ||
        n.plainText.toLowerCase().includes(q) ||
        Boolean(ptMatch)
      );
    });
  }, [notes, listSearch, category, translationsByGid, titleTranslationsByGid]);

  const activeNote =
    notes.find((n) => n.id === selectedId) ?? filteredNotes[0] ?? notes[0] ?? null;
  const activeGid = activeNote?.id ?? "";

  // Derivação de animação (ajuste de estado durante o render)
  const [prevActiveId, setPrevActiveId] = useState(activeGid);
  const [transitionCount, setTransitionCount] = useState(0);

  if (activeGid && activeGid !== prevActiveId) {
    setPrevActiveId(activeGid);
    setTransitionCount((c) => c + 1);
  }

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
    return activeNote?.blocks ?? [];
  }, [activeNote]);

  const patchHighlights = usePatchHighlights({ activeNote, activeCached, lang, heroLinks, itemLinks, wikiByGid });

  const editorialNodes = useEditorialNodes({
    activeNote,
    visibleBlocks,
    noteSearch,
    heroLinks,
    itemLinks,
    translateText,
    patchHighlights,
  });

  const updateSearchMatchHighlight = useCallback((index: number) => {
    const article = articleRef.current;
    if (!article) return;
    const matches = article.querySelectorAll('[data-patch-match="true"]');
    if (!matches || matches.length === 0) {
      setSearchTotalMatches(0);
      setSearchMatchIndex(0);
      return;
    }
    const total = matches.length;
    setSearchTotalMatches(total);
    const validIdx = index >= total ? 0 : index < 0 ? total - 1 : index;
    setSearchMatchIndex(validIdx);

    matches.forEach((el, idx) => {
      if (idx === validIdx) {
        el.classList.add("lp-search-match-active");
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      } else {
        el.classList.remove("lp-search-match-active");
      }
    });
  }, []);

  const handleSearchNext = useCallback(() => {
    if (searchTotalMatches === 0) return;
    updateSearchMatchHighlight((searchMatchIndex + 1) % searchTotalMatches);
  }, [searchMatchIndex, searchTotalMatches, updateSearchMatchHighlight]);

  const handleSearchPrev = useCallback(() => {
    if (searchTotalMatches === 0) return;
    updateSearchMatchHighlight((searchMatchIndex - 1 + searchTotalMatches) % searchTotalMatches);
  }, [searchMatchIndex, searchTotalMatches, updateSearchMatchHighlight]);

  useEffect(() => {
    if (!noteSearch.trim()) {
      setSearchTotalMatches(0);
      setSearchMatchIndex(0);
      const active = articleRef.current?.querySelectorAll(".lp-search-match-active");
      active?.forEach((el) => el.classList.remove("lp-search-match-active"));
      return;
    }
    const timer = setTimeout(() => {
      updateSearchMatchHighlight(0);
    }, 60);
    return () => clearTimeout(timer);
  }, [noteSearch, activeNote?.id, lang, updateSearchMatchHighlight]);

  const sectionGroups = useMemo(() => {
    const result: {
      id: string;
      title: string;
      translatedTitle: string;
      color: string;
      groups: { isGrid: boolean; nodes: { node: EditorialNode; idx: number }[] }[];
    }[] = [];
    let currentSection: (typeof result)[0] | null = null;
    let currentGridGroup: { node: EditorialNode; idx: number }[] = [];

    const flushGridGroup = () => {
      if (currentGridGroup.length > 0) {
        if (currentSection) {
          currentSection.groups.push({
            isGrid: currentGridGroup.length > 1,
            nodes: currentGridGroup,
          });
        }
        currentGridGroup = [];
      }
    };

    const isSmall = (node: EditorialNode) => {
      if (node.kind === "topic-card") return node.entries.length <= 2;
      if (node.kind === "item-card") return node.entries.length <= 2;
      return false;
    };

    editorialNodes.forEach((node, idx) => {
      if (node.kind === "section") {
        flushGridGroup();
        const translatedTitle = translateSectionTitle(node.title);
        const normalizedTitle = node.title.trim().toLowerCase();
        const normalizedTranslated = translatedTitle.trim().toLowerCase();
        const isSameAsCurrent =
          currentSection !== null &&
          (currentSection.title.trim().toLowerCase() === normalizedTitle ||
            currentSection.translatedTitle.trim().toLowerCase() === normalizedTranslated);

        if (isSameAsCurrent && currentSection) {
          if (currentSection.id === "intro") {
            currentSection.id = node.id;
          }
          return;
        }

        const topicVisual = getPatchTopicVisual(node.title, translatedTitle);
        const sectionMeta =
          SECTION_STYLE_META[normalizedTitle] ??
          SECTION_STYLE_META[normalizedTranslated];
        const color = topicVisual?.accent ?? sectionMeta?.color ?? "#60cde3";

        currentSection = {
          id: node.id,
          title: node.title,
          translatedTitle,
          color,
          groups: [],
        };
        result.push(currentSection);
      } else {
        if (!currentSection) {
          currentSection = {
            id: "intro",
            title: "General",
            translatedTitle: translateSectionTitle("General"),
            color: "#60cde3",
            groups: [],
          };
          result.push(currentSection);
        }

        if (isSmall(node)) {
          currentGridGroup.push({ node, idx });
        } else {
          flushGridGroup();
          currentSection.groups.push({ isGrid: false, nodes: [{ node, idx }] });
        }
      }
    });

    flushGridGroup();
    return result;
  }, [editorialNodes, translateSectionTitle]);

  const editorialSections = useMemo(
    () =>
      sectionGroups.map((s) => ({
        kind: "section" as const,
        id: s.id,
        title: s.title,
      })),
    [sectionGroups],
  );


  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    const article = articleRef.current;
    if (!root || !article) return;

    let rafId: number | null = null;
    let lastOffset: string | null = null;
    let lastWidth: string | null = null;
    let lastReady: string | null = null;

    const updateOffset = () => {
      const rootRect = root.getBoundingClientRect();
      const articleRect = article.getBoundingClientRect();
      const offsetStr = `${Math.max(0, articleRect.left - rootRect.left)}px`;
      const widthStr = `${rootRect.width}px`;
      const readyStr = "1";

      if (offsetStr !== lastOffset) {
        root.style.setProperty("--wide-offset", offsetStr);
        lastOffset = offsetStr;
      }
      if (widthStr !== lastWidth) {
        root.style.setProperty("--wide-w", widthStr);
        lastWidth = widthStr;
      }
      if (readyStr !== lastReady) {
        root.style.setProperty("--wide-ready", readyStr);
        lastReady = readyStr;
      }
    };

    const scheduleUpdate = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = null;
        updateOffset();
      });
    };

    scheduleUpdate();

    const observer = new ResizeObserver(() => {
      scheduleUpdate();
    });

    observer.observe(root);
    observer.observe(article);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [activeNote?.id, lang, !!activeTranslation, editorialNodes.length]);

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
  const rawDisplayTitle = activeNote
    ? lang === "pt"
      ? activeTranslation?.titlePt || titleTranslationsByGid[activeNote.id] || activeNote.title
      : activeNote.title
    : "";
  const activeDisplayTitle = cleanPatchTitle(rawDisplayTitle);
  const highlight = noteSearch.trim();
  const showHighlights = !highlight && !isWaitingPt && patchHighlights.bands.length > 0;

  return (
    <div
      ref={rootRef}
      style={
        {
          "--skyline-h": "clamp(130px, 13vw, 165px)",
        } as CSSProperties
      }
      className="lp-patch-notes-root relative w-full overflow-x-clip [--wrapper-pb:1rem] md:[--wrapper-pb:2rem] lg:[--wrapper-pb:2.5rem]"
    >
      <div className="max-w-7xl mx-auto pt-4 md:pt-8 lg:pt-10 px-4 md:px-8 lg:px-10 pb-[var(--wrapper-pb)] space-y-6">
        <header className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#f7e9d5]/12 pb-5">
          <div className="space-y-1.5">
            <h1 className="font-title-official text-3xl md:text-5xl font-black tracking-tight text-[#f7e9d5]">
              Patch <span className="text-[#d95b2a]">Notes</span>
            </h1>
            <p className="text-[#f7e9d5]/60 text-xs md:text-sm max-w-2xl font-medium tracking-wide">
              Notas oficiais de atualização do Deadlock publicadas na Steam, organizadas por seção, herói, habilidade e item.
            </p>
          </div>

          <Link
            href="/patches"
            className="group inline-flex w-fit shrink-0 items-center gap-2 rounded-[4px] border border-[#d95b2a]/50 bg-[#d95b2a]/15 px-4 py-2 font-deadlock text-xs font-black uppercase tracking-wider text-[#ffe14d] transition-colors hover:border-[#ffe14d] hover:bg-[#d95b2a]/25"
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
          <div className="relative z-10 rounded-[5px] border border-neutral-800/90 bg-[#0d0d0d]/95 p-8 text-center">
            <p className="text-sm text-rose-400">
              Não foi possível carregar as notas oficiais da Steam agora. Tente novamente em alguns minutos.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_290px] gap-6 items-start">
            {/* COLUNA SIDEBAR (Direita no Desktop) */}
            <PatchNotesSidebar
              listSearch={listSearch}
              setListSearch={setListSearch}
              setCategory={setCategory}
              category={category}
              activeNote={activeNote}
              selectPatch={selectPatch}
              filteredNotes={filteredNotes}
              latestId={latestId}
              lang={lang}
              translationsByGid={translationsByGid}
              titleTranslationsByGid={titleTranslationsByGid}
              className="lg:col-start-2 lg:row-start-1"
            />

            {/* COLUNA EDITORIAL (Esquerda no Desktop) */}
            {activeNote && (
              <article ref={articleRef} className="min-w-0 flex flex-col gap-6 relative lg:self-stretch lg:col-start-1 lg:row-start-1">
                <div key={activeNote.id} className={transitionCount > 0 ? "lp-patch-transition flex flex-col gap-6" : "flex flex-col gap-6"}>
                  {/* CABEÇALHO EDITORIAL + BANNER OPCIONAL */}
                  <PatchEditorialHeader
                  activeNote={activeNote}
                  activeDisplayTitle={activeDisplayTitle}
                  latestId={latestId}
                  menuRef={menuRef}
                  setMenuOpen={setMenuOpen}
                  menuOpen={menuOpen}
                  copyShareLink={copyShareLink}
                  copied={copied}
                  patchHighlights={patchHighlights}
                  isWaitingPt={isWaitingPt}
                  isExportingHighlights={isExportingHighlights}
                  handleExportHighlights={handleExportHighlights}
                  noteSearch={noteSearch}
                  setNoteSearch={setNoteSearch}
                  searchMatchIndex={searchMatchIndex}
                  searchTotalMatches={searchTotalMatches}
                  handleSearchNext={handleSearchNext}
                  handleSearchPrev={handleSearchPrev}
                  showHighlights={showHighlights}
                  handleJumpToPatchCard={handleJumpToPatchCard}
                  sections={editorialSections}
                  highlight={highlight}
                  translateSectionTitle={translateSectionTitle}
                />

                {isWaitingPt ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="dl-noise relative z-10 overflow-hidden rounded-[4px] border border-[#d95b2a]/35 bg-[#0e1316]/92 px-6 py-14 text-center shadow-[6px_6px_0_rgba(0,0,0,0.25)] sm:shadow-[12px_12px_0_rgba(0,0,0,0.25)]"
                  >
                    <div className="pointer-events-none absolute top-0 inset-x-0 h-0.5 overflow-hidden bg-[#d95b2a]/15">
                      <div className="lp-bar h-full w-1/3 bg-[#d95b2a] shadow-[0_0_8px_rgba(217,91,42,0.8)]" />
                    </div>

                    <div className="relative flex flex-col items-center gap-5">
                      <DeadlockLoadingLogo size="sm" />
                      <div className="space-y-1.5">
                        <p className="font-deadlock text-base sm:text-lg font-black uppercase tracking-[0.2em] text-[#f7e9d5]">
                          Traduzindo <span className="text-[#d95b2a]">Patch Notes</span>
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
                      <PatchHighlightsSection
                        patchHighlights={patchHighlights}
                        highlightedTarget={highlightedTarget}
                        handleJumpToPatchCard={handleJumpToPatchCard}
                      />
                    )}

                    {/* CORPO EDITORIAL AGRUPADO POR SEÇÃO */}
                    {editorialNodes.length === 0 ? (
                      <div className="relative z-10 rounded-[5px] border border-neutral-800/90 bg-[#0d0d0d]/92 p-10 text-center space-y-3">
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
                      <div className="relative grow flex flex-col">
                        {sectionGroups.map((section, sIdx) => (
                          <PatchSectionGroup
                            key={`${section.id}-${sIdx}`}
                            id={section.id}
                            translatedTitle={section.translatedTitle}
                            color={section.color}
                            index={sIdx}
                            isFirst={sIdx === 0}
                            isLast={sIdx === sectionGroups.length - 1}
                          >
                            {section.groups.map((group, gIdx) => (
                              <GroupedEditorialNodesItem
                                key={`s${sIdx}-g${gIdx}`}
                                group={group}
                                gIdx={gIdx}
                                translateText={translateText}
                                highlight={highlight}
                                translateSectionTitle={translateSectionTitle}
                                renderInlineLinksRow={renderInlineLinksRow}
                                patchHighlights={patchHighlights}
                                highlightedTarget={highlightedTarget}
                                lang={lang}
                                activeAbility={activeAbility}
                                handleAbilityClick={handleAbilityClick}
                              />
                            ))}
                          </PatchSectionGroup>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </article>
            )}
          </div>
        )}
      </div>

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

