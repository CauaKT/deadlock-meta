import type { PatchHeroAbilityRef, PatchNoteBlock, PatchNoteInline } from "@/lib/deadlock";
import type { ImpactCounters, PatchBandKind } from "./patchShared";

export function isPatchNoteChangeText(text: string): boolean {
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

export function classifyItemBand(counters: ImpactCounters): PatchBandKind {
  if (counters.buffs > 0 && counters.nerfs === 0) return "buff";
  if (counters.nerfs > 0 && counters.buffs === 0) return "nerf";
  return "adj";
}

const MONTHS_PT_ABBR = [
  "JAN",
  "FEV",
  "MAR",
  "ABR",
  "MAI",
  "JUN",
  "JUL",
  "AGO",
  "SET",
  "OUT",
  "NOV",
  "DEZ",
] as const;

// Deslocamento fixo UTC-3 (America/Sao_Paulo) evita mismatch SSR/cliente e coincide com /patch-notes em pt-BR
export function formatPatchBadgeDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const brt = new Date(d.getTime() - 3 * 60 * 60 * 1000);
  const day = String(brt.getUTCDate()).padStart(2, "0");
  const month = MONTHS_PT_ABBR[brt.getUTCMonth()];
  const year = brt.getUTCFullYear();
  return `${day} ${month} ${year}`;
}

export function formatRelativePt(iso: string, nowMs: number): string {
  const d = new Date(iso);
  const ts = d.getTime();
  if (Number.isNaN(ts)) return "—";
  const diffMs = nowMs - ts;
  if (diffMs < 60_000) return "há poucos minutos";
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffHours = Math.floor(diffMs / 3_600_000);
  if (diffHours < 24) return `há ${diffHours} h`;
  const diffDays = Math.floor(diffMs / 86_400_000);
  if (diffDays <= 30) {
    return diffDays === 1 ? "há 1 dia" : `há ${diffDays} dias`;
  }
  return formatPatchBadgeDate(iso);
}

export function isFreshPatch(
  dateISO?: string | null,
  nowMs = Date.now(),
  maxDays = 3,
): boolean {
  if (!dateISO) return false;
  const ts = new Date(dateISO).getTime();
  if (Number.isNaN(ts)) return false;
  const diffMs = nowMs - ts;
  if (diffMs < 0) return true;
  return Math.floor(diffMs / 86_400_000) <= maxDays;
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatFullDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function getRunsPlainText(runs: PatchNoteInline[]): string {
  return runs.map((r) => r.text).join("");
}

export function cleanPatchTitle(title: string): string {
  if (!title) return "";
  let cleaned = title;
  if (cleaned.includes("\n")) {
    const parts = cleaned
      .split("\n")
      .map((p) => p.trim())
      .filter(Boolean);
    cleaned = parts[0] || cleaned;
  }
  cleaned = cleaned.replace(/(?:\s*[-–—]\s*|\s*\(\s*|\s+)\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\s*\)?\s*$/i, "");
  return cleaned.trim();
}

export function normalizeAbilityKey(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function editDistance(a: string, b: string): number {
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

export function matchHeroAbility(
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

export function stripLeadingPrefix(text: string, maxColon = 40): string {
  const colonIdx = text.indexOf(":");
  if (colonIdx > 0 && colonIdx <= maxColon) {
    return text.slice(colonIdx + 1).trim();
  }
  return text;
}

export function stripAbilityDashPrefix(text: string): string {
  const dashIdx = text.indexOf(" - ");
  if (dashIdx > 0 && dashIdx <= 48) {
    return text.slice(dashIdx + 3).trim();
  }
  return text;
}

export function translatePatchTitle(rawTitle: string): string {
  return cleanPatchTitle(rawTitle).trim();
}

export interface PatchLaneSummary {
  styleKey: string;
  laneTitle: string;
  sectionId: string;
  count: number;
  firstPreview: string;
}

function translateHomeSectionTitle(title: string): string {
  const k = title.trim().toLowerCase();
  if (k === "general") return "Geral";
  if (k === "heroes") return "Heróis";
  if (k === "items") return "Itens";
  if (k === "bug fixes") return "Correções de Bugs";
  return title;
}

export function summarizePatchLanes(
  blocks: PatchNoteBlock[],
  options?: {
    heroKeys?: Set<string>;
    itemKeys?: Set<string>;
  },
): PatchLaneSummary[] {
  const heroKeys = options?.heroKeys;
  const itemKeys = options?.itemKeys;

  type GroupAcc = {
    styleKey: string;
    laneTitle: string;
    sectionId: string;
    count: number;
    firstPreview: string;
  };

  const generalOrder: string[] = [];
  const generalGroups = new Map<string, GroupAcc>();
  let heroesGroup: GroupAcc | null = null;
  let itemsGroup: GroupAcc | null = null;

  const ensureGeneralGroup = (key: string, title: string, sectionId: string): GroupAcc => {
    let grp = generalGroups.get(key);
    if (!grp) {
      grp = {
        styleKey: key,
        laneTitle: translateHomeSectionTitle(title),
        sectionId,
        count: 0,
        firstPreview: "",
      };
      generalGroups.set(key, grp);
      generalOrder.push(key);
    } else if (!grp.sectionId && sectionId) {
      grp.sectionId = sectionId;
    }
    return grp;
  };

  const ensureHeroesGroup = (title = "Heroes", sectionId = ""): GroupAcc => {
    if (!heroesGroup) {
      heroesGroup = {
        styleKey: title.trim().toLowerCase() || "heroes",
        laneTitle: translateHomeSectionTitle(title),
        sectionId,
        count: 0,
        firstPreview: "",
      };
    } else if (!heroesGroup.sectionId && sectionId) {
      heroesGroup.sectionId = sectionId;
    }
    return heroesGroup;
  };

  const ensureItemsGroup = (title = "Items", sectionId = ""): GroupAcc => {
    if (!itemsGroup) {
      itemsGroup = {
        styleKey: title.trim().toLowerCase() || "items",
        laneTitle: translateHomeSectionTitle(title),
        sectionId,
        count: 0,
        firstPreview: "",
      };
    } else if (!itemsGroup.sectionId && sectionId) {
      itemsGroup.sectionId = sectionId;
    }
    return itemsGroup;
  };

  let currentBucket: "general" | "heroes" | "items" = "general";
  let currentGeneralKey = "general";
  let currentGeneralTitle = "General";
  let currentGeneralSectionId = "";

  const pushBullet = (grp: GroupAcc, text: string) => {
    grp.count += 1;
    if (!grp.firstPreview && text) {
      grp.firstPreview = text;
    }
  };

  let i = 0;
  while (i < blocks.length) {
    const b = blocks[i];

    if (b.type === "section") {
      const t = b.title.toLowerCase();
      const rawTitle = b.title.trim() || "General";
      const key = rawTitle.toLowerCase();
      if (t.includes("hero") || t.includes("heró")) {
        currentBucket = "heroes";
        ensureHeroesGroup(rawTitle, b.id);
      } else if (t.includes("item") || t.includes("ite")) {
        currentBucket = "items";
        ensureItemsGroup(rawTitle, b.id);
      } else {
        currentBucket = "general";
        currentGeneralKey = key;
        currentGeneralTitle = rawTitle;
        currentGeneralSectionId = b.id;
        ensureGeneralGroup(key, rawTitle, b.id);
      }
      i += 1;
      continue;
    }

    if (b.type !== "bullet") {
      i += 1;
      continue;
    }

    const full = getRunsPlainText(b.runs).trim();
    const colonIdx = !b.nested ? full.indexOf(":") : -1;
    const prefixKey =
      colonIdx > 1 && colonIdx <= 32 ? full.slice(0, colonIdx).trim().toLowerCase() : "";

    if (prefixKey && heroKeys?.has(prefixKey)) {
      const grp = ensureHeroesGroup();
      while (i < blocks.length) {
        const cur = blocks[i];
        if (cur.type !== "bullet") break;
        const curFull = getRunsPlainText(cur.runs).trim();
        const curColon = !cur.nested ? curFull.indexOf(":") : -1;
        const curKey =
          curColon > 1 && curColon <= 32 ? curFull.slice(0, curColon).trim().toLowerCase() : "";
        if (!cur.nested && curKey !== prefixKey) break;
        pushBullet(grp, curFull);
        i += 1;
      }
      continue;
    }

    if (prefixKey && itemKeys?.has(prefixKey)) {
      const grp = ensureItemsGroup();
      while (i < blocks.length) {
        const cur = blocks[i];
        if (cur.type !== "bullet") break;
        const curFull = getRunsPlainText(cur.runs).trim();
        const curColon = !cur.nested ? curFull.indexOf(":") : -1;
        const curKey =
          curColon > 1 && curColon <= 32 ? curFull.slice(0, curColon).trim().toLowerCase() : "";
        if (!cur.nested && curKey !== prefixKey) break;
        pushBullet(grp, curFull);
        i += 1;
      }
      continue;
    }

    if (currentBucket === "heroes") {
      pushBullet(ensureHeroesGroup(), full);
    } else if (currentBucket === "items") {
      pushBullet(ensureItemsGroup(), full);
    } else {
      const grp = ensureGeneralGroup(
        currentGeneralKey,
        currentGeneralTitle,
        currentGeneralSectionId,
      );
      pushBullet(grp, full);
    }
    i += 1;
  }

  const result: PatchLaneSummary[] = [];
  for (const key of generalOrder) {
    const grp = generalGroups.get(key);
    if (grp && grp.count > 0) result.push(grp);
  }
  if (heroesGroup && (heroesGroup as GroupAcc).count > 0) result.push(heroesGroup);
  if (itemsGroup && (itemsGroup as GroupAcc).count > 0) result.push(itemsGroup);
  return result;
}

export interface PatchDescriptionBlock {
  kind: "heading" | "paragraph" | "bullet";
  text: string;
}

function cleanPatchBlockText(raw: string): string {
  return raw
    .replace(/\[\/?[a-z0-9*]+(?:=[^\]]*|\s+[^\]]*)?\]/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\u00a0/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/[ \t]+/g, " ")
    .trim();
}

export function buildPatchDescriptionBlocks(
  blocks: PatchNoteBlock[],
  fallbackPlainText: string,
  translations: Record<string, string>,
): PatchDescriptionBlock[] {
  const result: PatchDescriptionBlock[] = [];

  for (const block of blocks) {
    if (block.type === "image" || block.type === "divider") {
      continue;
    }

    if (block.type === "heading") {
      const original = block.text.trim();
      if (!original) continue;
      const translated = lookupPatchTranslation(translations, original);
      const text = cleanPatchBlockText(translated && translated !== original ? translated : original);
      if (text) result.push({ kind: "heading", text });
      continue;
    }

    if (block.type === "section") {
      const original = block.title.trim();
      if (!original) continue;
      const translated = lookupPatchTranslation(translations, original);
      const text = cleanPatchBlockText(translated && translated !== original ? translated : original);
      if (text) result.push({ kind: "heading", text });
      continue;
    }

    if (block.type === "paragraph") {
      const original = getRunsPlainText(block.runs).trim();
      if (!original) continue;
      const translated = lookupPatchTranslation(translations, original);
      const text = cleanPatchBlockText(translated && translated !== original ? translated : original);
      if (!text) continue;
      const nonSpaceRuns = block.runs.filter((r) => r.text.trim().length > 0);
      const isBoldSubheading =
        original.length <= 90 &&
        nonSpaceRuns.length > 0 &&
        nonSpaceRuns.every((r) => Boolean(r.bold));
      result.push({
        kind: isBoldSubheading ? "heading" : "paragraph",
        text,
      });
      continue;
    }

    if (block.type === "bullet") {
      const original = getRunsPlainText(block.runs).trim();
      if (!original) continue;
      const translated = lookupPatchTranslation(translations, original);
      const text = cleanPatchBlockText(translated && translated !== original ? translated : original);
      if (text) result.push({ kind: "bullet", text });
    }
  }

  if (result.length === 0 && fallbackPlainText) {
    for (const line of fallbackPlainText.split(/\r?\n+/)) {
      const text = cleanPatchBlockText(line);
      if (text) {
        result.push({ kind: "paragraph", text });
      }
    }
  }

  return result;
}

export function extractPatchSummary(
  plainText: string,
  maxChars = 160,
  appendEllipsis = true,
): string {
  if (!plainText) return "";

  const cleaned = plainText
    .replace(/\[\/?[a-z0-9*]+(?:=[^\]]*|\s+[^\]]*)?\]/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\u00a0/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "";
  if (cleaned.length <= maxChars) return cleaned;

  const sliced = cleaned.slice(0, maxChars);
  const lastSpace = sliced.lastIndexOf(" ");
  const boundary = lastSpace >= Math.floor(maxChars * 0.65) ? sliced.slice(0, lastSpace) : sliced;
  const trimmedBoundary = boundary.replace(/[,:;.\-\s]+$/, "");
  return appendEllipsis ? `${trimmedBoundary}…` : trimmedBoundary;
}

const PATCH_EMOJI_URL_RE = /(?:^|\/)(?:emoticons?|emojis?)(?:\/|$|\.)/i;

function isValidCarouselImageUrl(raw: string): string | null {
  const url = raw.trim();
  if (!/^https?:\/\//i.test(url)) return null;
  if (/\.svg(?:[?#]|$)/i.test(url)) return null;
  if (PATCH_EMOJI_URL_RE.test(url)) return null;
  return url;
}

export function extractPatchImages(
  blocks: PatchNoteBlock[],
  heroImage: string | null,
  max = 4,
): string[] {
  if (max <= 0) return [];
  const seen = new Set<string>();
  const result: string[] = [];

  const pushIfValid = (candidate: string | null | undefined) => {
    if (!candidate || result.length >= max) return;
    const valid = isValidCarouselImageUrl(candidate);
    if (!valid || seen.has(valid)) return;
    seen.add(valid);
    result.push(valid);
  };

  pushIfValid(heroImage);
  for (const block of blocks) {
    if (result.length >= max) break;
    if (block.type === "image") {
      pushIfValid(block.src);
    }
  }

  return result;
}

export function lookupPatchTranslation(
  translations: Record<string, string>,
  original: string,
): string | null {
  const key = original.trim();
  if (!key) return null;
  if (translations[key]) {
    return translations[key];
  }
  if (translations[`-- ${key}`]) {
    return translations[`-- ${key}`].replace(/^--\s+/, "").trim();
  }
  if (translations[`${key}:`]) {
    return translations[`${key}:`].replace(/:$/, "").trim();
  }
  return null;
}

export function buildTranslatedPatchPlainText(
  blocks: PatchNoteBlock[],
  fallbackPlainText: string,
  translations: Record<string, string>,
): { text: string; translatedAny: boolean } {
  const parts: string[] = [];
  let translatedAny = false;

  for (const block of blocks) {
    let original = "";
    if (block.type === "heading") original = block.text;
    else if (block.type === "section") original = block.title;
    else if (block.type === "bullet" || block.type === "paragraph") {
      original = getRunsPlainText(block.runs);
    }
    const trimmed = original.trim();
    if (!trimmed) continue;

    const translated = lookupPatchTranslation(translations, trimmed);
    if (translated && translated !== trimmed) {
      parts.push(translated);
      translatedAny = true;
    } else {
      parts.push(trimmed);
    }
  }

  if (parts.length === 0 || !translatedAny) {
    return { text: fallbackPlainText, translatedAny: false };
  }
  return { text: parts.join("\n"), translatedAny: true };
}


