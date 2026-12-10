"use client";

import { useMemo } from "react";
import type { LanguageMode, HighlightPreview, ImpactCounters, PatchBandKind, PatchHeroRef, PatchItemRef, WikiHeroChangeKind } from "../patchShared";
import { classifyItemBand, getRunsPlainText, matchHeroAbility, stripAbilityDashPrefix, stripLeadingPrefix } from "../patchText";
import type { PatchNoteTranslationResponse } from "@/lib/backend/types";
import type { SteamPatchNote } from "@/lib/deadlock";

export interface WikiPatchClassificationView {
  dateIso: string;
  undocumented: boolean;
  buffs: string[];
  nerfs: string[];
  adjs: string[];
  fixes: string[];
  newHeroes: string[];
}

export interface HighlightHeroEntry {
  key: string;
  name: string;
  hero: PatchHeroRef | null;
  inPatchBody: boolean;
  wikiKinds: WikiHeroChangeKind[];
  counters: ImpactCounters;
  previews: HighlightPreview[];
}

export interface HighlightItemEntry {
  item: PatchItemRef;
  counters: ImpactCounters;
  previews: HighlightPreview[];
}

export interface PatchImpactBand {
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

export const BAND_META: Record<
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

type Args = {
  activeNote: SteamPatchNote | null;
  activeCached: PatchNoteTranslationResponse | undefined;
  lang: LanguageMode;
  heroLinks: Record<string, PatchHeroRef>;
  itemLinks: Record<string, PatchItemRef>;
  wikiByGid: Record<string, WikiPatchClassificationView>;
};

export function usePatchHighlights({ activeNote, activeCached, lang, heroLinks, itemLinks, wikiByGid }: Args) {
  return useMemo(() => {
    const empty = {
      heroesCount: 0,
      itemsCount: 0,
      bands: [] as PatchImpactBand[],
      heroWikiKinds: new Map<number, WikiHeroChangeKind[]>(),
      itemBandByClass: new Map<string, { band: PatchBandKind; counters: ImpactCounters }>(),
      heroBandById: new Map<number, PatchBandKind>(),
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
      heroBandById: new Map(
        Array.from(heroBandByKey.entries())
          .filter(([k]) => k.startsWith("id:"))
          .map(([k, v]) => [Number(k.slice(3)), v.band])
      ),
      hasClassification: Object.keys(impacts).length > 0 || Boolean(wikiRow),
    };
  }, [activeNote, activeCached, lang, heroLinks, itemLinks, wikiByGid]);
}
