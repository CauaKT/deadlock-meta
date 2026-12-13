import type { PatchHeroAbilityRef, PatchNoteBlock } from "@/lib/deadlock";

export type PatchBandKind = "nerf" | "adj" | "buff" | "new";

export interface ImpactCounters {
  buffs: number;
  nerfs: number;
  adjs: number;
  fixes: number;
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

export interface HighlightPreview {
  text: string;
  impact: "buff" | "nerf" | "adj" | "fix" | undefined;
  ability?: PatchHeroAbilityRef | null;
}

export const WIKI_BADGE_META: Record<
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

export type BulletBlock = Extract<PatchNoteBlock, { type: "bullet" }>;

export interface HeroBulletEntry {
  block: BulletBlock;
  originalPlain: string;
  skipChars: number;
}

export interface HeroAbilitySubGroup {
  ability: PatchHeroAbilityRef | null;
  entries: HeroBulletEntry[];
}

export interface ItemBulletEntry {
  block: BulletBlock;
  originalPlain: string;
  skipChars: number;
  nested: boolean;
}

export interface GeneralBulletEntry {
  block: BulletBlock;
  originalPlain: string;
  nested: boolean;
  topicPrefix: string | null;
  hasColonPrefix: boolean;
}

export type EditorialNode =
  | { kind: "quote"; blocks: PatchNoteBlock[] }
  | { kind: "section"; id: string; title: string }
  | { kind: "heading"; text: string }
  | { kind: "divider" }
  | { kind: "image"; src: string; alt: string; href?: string }
  | { kind: "paragraph"; blocks: Extract<PatchNoteBlock, { type: "paragraph" }>[] }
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

export type LanguageMode = "pt" | "en";

export type CategoryFilter = "all" | "balance" | "feature";

export const SECTION_STYLE_META: Record<string, { color: string }> = {
  general: { color: "#60cde3" },
  geral: { color: "#60cde3" },
  heroes: { color: "#ffe14d" },
  "heróis": { color: "#ffe14d" },
  items: { color: "#97da79" },
  itens: { color: "#97da79" },
  "bug fixes": { color: "#d95b2a" },
  "correções de bugs": { color: "#d95b2a" },
};

