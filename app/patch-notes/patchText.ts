import type { PatchHeroAbilityRef, PatchNoteInline } from "@/lib/deadlock";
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

