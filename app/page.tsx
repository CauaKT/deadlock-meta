import type { Metadata } from "next";
import { getServerCachedPatchNoteTranslation } from "@/lib/backend/server";
import {
  calculateTier,
  computeHeroMatchStats,
  extractColor,
  fetchHeroesAnalytics,
  fetchHeroesAssets,
  fetchShopItems,
  fetchSteamPatchNotes,
  fetchWikiColors,
  getDefaultRank,
  getPlayableHeroes,
  isPlayableHero,
  minMatchesForRank,
  resolveActivePatches,
  resolvePatchWindow,
  type WikiHeroTheme,
} from "@/lib/deadlock";
import type { HomeLatestPatch } from "./HomePatchNotesCard";
import HomeTracker, {
  type HomeMetaHero,
  type HomeTrackerHero,
  type HomeTrackerItem,
} from "./HomeTracker";
import { SECTION_STYLE_META } from "./patch-notes/patchShared";
import {
  buildPatchDescriptionBlocks,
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

  const [heroesMap, shopItems, statsNow, patchNotes, wikiColors] = await Promise.all([
    fetchHeroesAssets(),
    fetchShopItems(),
    currentPatch
      ? fetchHeroesAnalytics(currentPatch.since, patchUntil, defaultRank.minBadge)
      : fetchHeroesAnalytics(undefined, undefined, defaultRank.minBadge),
    fetchSteamPatchNotes().catch(() => []),
    fetchWikiColors().catch(() => ({} as Record<string, WikiHeroTheme>)),
  ]);

  const heroes: HomeTrackerHero[] = getPlayableHeroes(heroesMap).map((h) => ({
    id: h.id,
    name: h.name,
    image: h.images?.icon_image_small ?? h.images?.icon_hero_card ?? null,
    rgb: extractColor(h, wikiColors),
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
    .slice(0, 14);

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

    const summaryBlocks =
      lanes.length === 0
        ? buildPatchDescriptionBlocks(
            latestNote.blocks,
            latestNote.plainText,
            trMap,
          )
        : [];

    const paragraphText = summaryBlocks
      .filter((b) => b.kind === "paragraph")
      .map((b) => b.text)
      .join(" ");

    const summaryText = extractPatchSummary(
      paragraphText || latestNote.plainText,
      900,
      false,
    );

    latestPatch = {
      id: latestNote.id,
      title,
      publishedAt: latestNote.publishedAt,
      images: extractPatchImages(latestNote.blocks, latestNote.heroImage, 4),
      summaryText,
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