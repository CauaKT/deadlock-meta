"use client";

import { useMemo } from "react";
import { getPatchTopicVisual, getPatchTopicVisualFromSubject, type PatchTopicVisual } from "@/lib/data/config";
import type { EditorialNode, GeneralBulletEntry, HeroAbilitySubGroup, HeroBulletEntry, ItemBulletEntry, PatchHeroRef, PatchItemRef, LanguageMode } from "../patchShared";
import { getRunsPlainText, isPatchNoteChangeText, matchHeroAbility } from "../patchText";
import type { PatchHeroAbilityRef, PatchNoteBlock, SteamPatchNote } from "@/lib/deadlock";

type Args = {
  activeNote: SteamPatchNote | null;
  visibleBlocks: PatchNoteBlock[];
  noteSearch: string;
  heroLinks: Record<string, PatchHeroRef>;
  itemLinks: Record<string, PatchItemRef>;
  translateText: (original: string) => string | null;
  patchHighlights?: {
    heroBandById: Map<number, string>;
    itemBandByClass: Map<string, { band: string }>;
  };

};

export function useEditorialNodes({
  activeNote,
  visibleBlocks,
  noteSearch,
  heroLinks,
  itemLinks,
  translateText,
  patchHighlights,
}: Args) {
  return useMemo((): EditorialNode[] => {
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
        if (
          !seenStructure &&
          !noteSearch.trim() &&
          i < 2 &&
          plain.length < 480 &&
          activeNote.category === "balance"
        ) {
          generalNodes.push({ kind: "quote", blocks: [b] });
          i += 1;
        } else {
          const paragraphBlocks: Extract<PatchNoteBlock, { type: "paragraph" }>[] = [];
          while (i < blocks.length && blocks[i].type === "paragraph") {
            paragraphBlocks.push(
              blocks[i] as Extract<PatchNoteBlock, { type: "paragraph" }>,
            );
            i += 1;
          }
          if (paragraphBlocks.length > 0) {
            currentBucket.push({ kind: "paragraph", blocks: paragraphBlocks });
          }
        }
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
      generalNodes.unshift({ kind: "section", id: "general", title: "General" });
    }
    if (heroesNodes.length > 0 && !heroesNodes.some((n) => n.kind === "section")) {
      heroesNodes.unshift({ kind: "section", id: "heroes", title: "Heroes" });
    }
    if (itemsNodes.length > 0 && !itemsNodes.some((n) => n.kind === "section")) {
      itemsNodes.unshift({ kind: "section", id: "items", title: "Items" });
    }

    const BAND_WEIGHT: Record<string, number> = {
      buff: 1,
      nerf: 2,
      adj: 3,
      new: 4,
    };

    const sortedHeroes = (heroesNodes.filter((n) => n.kind === "hero-card") as Extract<EditorialNode, { kind: "hero-card" }>[]).sort((a, b) => {
      const bandA = patchHighlights?.heroBandById.get(a.hero.id) ?? "adj";
      const bandB = patchHighlights?.heroBandById.get(b.hero.id) ?? "adj";
      const wA = BAND_WEIGHT[bandA] ?? 3;
      const wB = BAND_WEIGHT[bandB] ?? 3;
      if (wA !== wB) return wA - wB;
      return a.hero.name.localeCompare(b.hero.name, "pt-BR");
    });
    const nonHeroNodes = heroesNodes.filter((n) => n.kind !== "hero-card");
    const finalHeroesNodes = [...nonHeroNodes, ...sortedHeroes];

    const sortedItems = (itemsNodes.filter((n) => n.kind === "item-card") as Extract<EditorialNode, { kind: "item-card" }>[]).sort((a, b) => {
      const bandA = patchHighlights?.itemBandByClass.get(a.item.className)?.band ?? "adj";
      const bandB = patchHighlights?.itemBandByClass.get(b.item.className)?.band ?? "adj";
      const wA = BAND_WEIGHT[bandA] ?? 3;
      const wB = BAND_WEIGHT[bandB] ?? 3;
      if (wA !== wB) return wA - wB;
      return a.item.nameEn.localeCompare(b.item.nameEn, "en");
    });
    const nonItemNodes = itemsNodes.filter((n) => n.kind !== "item-card");
    const finalItemsNodes = [...nonItemNodes, ...sortedItems];

    return [...generalNodes, ...finalHeroesNodes, ...finalItemsNodes];
  }, [activeNote, visibleBlocks, noteSearch, heroLinks, itemLinks, translateText, patchHighlights]);
}
