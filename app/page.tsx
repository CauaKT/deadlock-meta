import type { Metadata } from "next";
import { getServerCachedPatchNoteTranslation } from "@/lib/backend/server";
import {
  calculateTier,
  computeHeroMatchStats,
  fetchHeroesAnalytics,
  fetchHeroesAssets,
  fetchShopItems,
  fetchSteamPatchNotes,
  getDefaultRank,
  getPlayableHeroes,
  isPlayableHero,
  minMatchesForRank,
  resolveActivePatches,
  resolvePatchWindow,
} from "@/lib/deadlock";
import type { HomeLatestPatch } from "./HomePatchNotesCard";
import HomeTracker, {
  type HomeMetaHero,
  type HomeTrackerHero,
  type HomeTrackerItem,
} from "./HomeTracker";
import { SECTION_STYLE_META } from "./patch-notes/patchShared";
import {
  buildTranslatedPatchPlainText,
  cleanPatchTitle,
  extractPatchImages,
  extractPatchSummary,
  lookupPatchTranslation,
  summarizePatchLanes,
} from "./patch-notes/patchText";

export const instant = false;

export const metadata: Metadata = {
  title: "LockPro • Tracker & Estatísticas de Deadlock",
  description:
    "Busque jogadores por link da Steam, Steam ID ou @handle, compare perfis 1v1, confira partidas e acompanhe o meta e o leaderboard.",
};

export default async function Home() {
  const defaultRank = getDefaultRank();
  const minMetaMatches = minMatchesForRank(defaultRank.tier);
  const { allPatches, readyPatches } = await resolveActivePatches({
    rankTier: defaultRank.tier,
    minAverageBadge: defaultRank.minBadge,
  });
  const datedPatches = readyPatches.filter((p) => typeof p.since === "number");
  const currentPatch = datedPatches[0];
  const { patchUntil } = resolvePatchWindow(allPatches, currentPatch?.id);

  const [heroesMap, shopItems, statsNow, patchNotes] = await Promise.all([
    fetchHeroesAssets(),
    fetchShopItems(),
    currentPatch
      ? fetchHeroesAnalytics(currentPatch.since, patchUntil, defaultRank.minBadge)
      : fetchHeroesAnalytics(undefined, undefined, defaultRank.minBadge),
    fetchSteamPatchNotes().catch(() => []),
  ]);

  const heroes: HomeTrackerHero[] = getPlayableHeroes(heroesMap).map((h) => ({
    id: h.id,
    name: h.name,
    image: h.images?.icon_image_small ?? h.images?.icon_hero_card ?? null,
  }));

  const metaTop: HomeMetaHero[] = statsNow
    .map((s): HomeMetaHero | null => {
      const h = heroesMap[s.hero_id];
      if (!isPlayableHero(h)) return null;
      const { matches, winRate } = computeHeroMatchStats(s);
      if (matches < minMetaMatches) return null;
      return {
        id: h.id,
        name: h.name,
        image: h.images?.icon_image_small ?? h.images?.icon_hero_card ?? null,
        cardImage: h.images?.icon_hero_card_webp ?? h.images?.icon_hero_card ?? h.images?.icon_image_small ?? null,
        matches,
        winRate,
        tier: calculateTier(winRate),
      };
    })
    .filter((x): x is HomeMetaHero => x !== null)
    .sort((a, b) => b.winRate - a.winRate)
    .slice(0, 6);

  const heroKeys = new Set<string>();
  for (const h of Object.values(heroesMap)) {
    if (!h?.name || h.name.startsWith("hero_")) continue;
    heroKeys.add(h.name.toLowerCase());
    if (/^the\s+/i.test(h.name)) {
      heroKeys.add(h.name.replace(/^the\s+/i, "").toLowerCase());
    }
  }

  const itemKeys = new Set<string>();
  for (const item of shopItems) {
    if (item.sortName) itemKeys.add(item.sortName.toLowerCase());
    if (item.name) itemKeys.add(item.name.toLowerCase());
  }

  const latestNote = patchNotes[0] ?? null;

  let latestPatch: HomeLatestPatch | null = null;
  if (latestNote) {
    const cachedTranslation = await getServerCachedPatchNoteTranslation(
      latestNote.id,
      1000,
    ).catch(() => null);
    const trMap = cachedTranslation?.translations ?? {};
    const rawLanes = summarizePatchLanes(latestNote.blocks, { heroKeys, itemKeys });

    const lanes = rawLanes.slice(0, 3).map((lane) => {
      const translatedPreview = lane.firstPreview
        ? lookupPatchTranslation(trMap, lane.firstPreview)
        : null;
      const firstPreview =
        translatedPreview && translatedPreview !== lane.firstPreview
          ? translatedPreview
          : lane.firstPreview;

      return {
        ...lane,
        firstPreview,
        color:
          SECTION_STYLE_META[lane.styleKey]?.color ??
          SECTION_STYLE_META[lane.laneTitle.trim().toLowerCase()]?.color ??
          SECTION_STYLE_META.general.color,
      };
    });

    const fallbackTitle = cleanPatchTitle(latestNote.title) || latestNote.title;
    const translatedTitleRaw = cachedTranslation?.titlePt
      ? cleanPatchTitle(cachedTranslation.titlePt)
      : "";
    const title =
      translatedTitleRaw && translatedTitleRaw !== fallbackTitle
        ? translatedTitleRaw
        : fallbackTitle;

    let summary: string | null = null;
    if (lanes.length === 0) {
      const fallbackSummary = extractPatchSummary(latestNote.plainText, 360, false) || null;
      if (Object.keys(trMap).length > 0) {
        const { text: plainForSummary, translatedAny } = buildTranslatedPatchPlainText(
          latestNote.blocks,
          latestNote.plainText,
          trMap,
        );
        summary = translatedAny
          ? extractPatchSummary(plainForSummary, 360, false) || null
          : fallbackSummary;
      } else {
        summary = fallbackSummary;
      }
    }

    latestPatch = {
      id: latestNote.id,
      title,
      publishedAt: latestNote.publishedAt,
      images: extractPatchImages(latestNote.blocks, latestNote.heroImage, 4),
      summary,
      lanes,
    };
  }

  const items: HomeTrackerItem[] = shopItems.map((item) => ({
    className: item.className,
    name: item.name,
    image: item.image,
    slot: item.slot,
    cost: item.cost,
  }));

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-8">
      <HomeTracker
        heroes={heroes}
        items={items}
        metaTop={metaTop}
        patchLabel={currentPatch?.label ?? "Patch Atual"}
        latestPatch={latestPatch}
      />
    </div>
  );
}