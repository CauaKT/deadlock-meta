"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { TIERS, type TierKey } from "@/app/tiers";
import { TIER_BADGE_STYLES } from "@/lib/data/config";
import HomeCardHeader from "./HomeCardHeader";

export interface HomeMetaHero {
  id: number;
  name: string;
  image: string | null;
  cardImage?: string | null;
  matches: number;
  winRate: number;
  tier: string;
}

const ACCENT = "#60cde3";

function MetaSpotlight({
  hero,
  patchLabel,
}: {
  hero: HomeMetaHero;
  patchLabel: string;
}) {
  const img = hero.cardImage ?? hero.image;
  const tierStyle = TIER_BADGE_STYLES[hero.tier as TierKey] ?? {
    label: hero.tier,
    bg: "bg-white/10 text-[#f7e9d5] border-white/20",
  };
  const barWidth = `${Math.max(0, Math.min(100, hero.winRate)).toFixed(1)}%`;

  return (
    <Link
      href={`/heroes/${hero.id}`}
      className="group relative overflow-hidden flex items-stretch gap-2.5 rounded-[4px] border border-[rgba(255,255,255,0.08)] bg-[#0a0a0a] p-2.5 shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)] hover:border-white/25 transition-all duration-200 motion-reduce:transition-none"
    >
      {img && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 z-0 w-32 sm:w-36 opacity-35 group-hover:opacity-50 transition-opacity duration-200 motion-reduce:transition-none"
        >
          <img
            src={img}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-top"
            style={{
              WebkitMaskImage:
                "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.55) 18%, black 42%, black 85%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)",
              maskImage:
                "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.55) 18%, black 42%, black 85%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)",
              WebkitMaskComposite: "source-in",
              maskComposite: "intersect",
              WebkitMaskRepeat: "no-repeat, no-repeat",
              maskRepeat: "no-repeat, no-repeat",
              WebkitMaskSize: "100% 100%, 100% 100%",
              maskSize: "100% 100%, 100% 100%",
            }}
          />
        </div>
      )}

      <div className="relative z-[1] w-[44px] shrink-0 aspect-[3/4] overflow-hidden rounded-[3px] border border-white/15 bg-black/60 flex items-center justify-center">
        {img ? (
          <img
            src={img}
            alt={hero.name}
            loading="lazy"
            decoding="async"
            width={44}
            height={58}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="font-deadlock text-sm font-black text-[#60cde3]">
            {hero.name.slice(0, 2).toUpperCase()}
          </span>
        )}
      </div>

      <div className="relative z-[1] min-w-0 flex-1 flex flex-col justify-between gap-1">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-black uppercase tracking-wider text-[#60cde3]">
            #1 Top Meta
          </span>
          <span
            title={patchLabel}
            className="max-w-[150px] truncate rounded-[3px] border border-[#f7e9d5]/20 bg-[#0d0d0d] px-1.5 py-0.5 font-deadlock text-[9px] font-black uppercase tracking-[0.08em] leading-none text-[#f7e9d5]/85"
          >
            {patchLabel}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 min-w-0">
          <p className="truncate font-deadlock font-title-official text-base font-black uppercase tracking-wide text-[#f7e9d5] drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] group-hover:text-[#60cde3] transition-colors duration-200 motion-reduce:transition-none">
            {hero.name}
          </p>
          <span
            className={`shrink-0 rounded-[3px] border px-1.5 py-0.5 font-deadlock text-[9px] font-black uppercase leading-none ${tierStyle.bg}`}
          >
            {tierStyle.label}
          </span>
        </div>

        <div className="space-y-0.5">
          <div className="flex items-baseline justify-between gap-2 text-[10px]">
            <span className="text-neutral-300">
              {hero.matches.toLocaleString("pt-BR")}j
            </span>
            <span className="font-mono font-black text-[#60cde3]">
              {hero.winRate.toFixed(1)}% WR
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-[2px] bg-white/10">
            <div
              className="h-full rounded-[2px] bg-[#60cde3]"
              style={{ width: barWidth }}
            />
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function HomeMetaCard({
  metaTop,
  patchLabel,
}: {
  metaTop: HomeMetaHero[];
  patchLabel: string;
}) {
  const spotlight = metaTop[0] ?? null;

  // Agrupa os heróis por tier conforme TIERS
  const heroesByTier = TIERS.reduce(
    (acc, t) => {
      acc[t.key] = metaTop.filter((h) => h.tier === t.key);
      return acc;
    },
    {} as Record<TierKey, HomeMetaHero[]>,
  );

  // Exibe apenas tiers que têm pelo menos 1 herói nos dados
  const activeTiers = TIERS.filter((t) => (heroesByTier[t.key] ?? []).length > 0);

  return (
    <div
      style={{ borderTopColor: ACCENT }}
      className="lg:col-span-4 h-full dl-noise dl-halftone relative rounded-[4px] border border-[#222222] border-t-2 bg-[#0d0d0d] p-4 flex flex-col justify-between gap-2.5 shadow-[6px_6px_0_rgba(0,0,0,0.3)] sm:shadow-[12px_12px_0_rgba(0,0,0,0.3)]"
    >
      <HomeCardHeader
        title="TIER LIST"
        href="/tier-list"
        accentColor={ACCENT}
        linkClassName="hover:text-[#60cde3] focus-visible:ring-[#60cde3]"
      />

      {!spotlight ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 py-6 text-center">
          <p className="text-xs text-neutral-400">
            Dados de desempenho do meta indisponíveis para este patch.
          </p>
          <Link
            href="/tier-list"
            className="inline-flex items-center justify-center rounded-[3px] border border-[#60cde3]/40 bg-[#0a0a0a] px-3 py-1.5 font-deadlock text-[10px] font-black uppercase tracking-wider text-[#60cde3] hover:border-[#60cde3] hover:text-[#f7e9d5] transition-colors"
          >
            Abrir Tier List
          </Link>
        </div>
      ) : (
        <div className="flex-1 flex flex-col justify-between gap-2">
          {/* Spotlight Top #1 */}
          <MetaSpotlight hero={spotlight} patchLabel={patchLabel} />

          {/* Mini Tier List */}
          <div className="flex-1 flex flex-col justify-center gap-1.5 py-1">
            {activeTiers.map((tier) => {
              const heroes = heroesByTier[tier.key] ?? [];
              const maxVisible = 5;
              const visible = heroes.slice(0, maxVisible);
              const extraCount = heroes.length - maxVisible;

              return (
                <div
                  key={tier.key}
                  className="flex items-center gap-2 rounded-[3px] border border-white/5 bg-[#0a0a0a] p-1.5 shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)]"
                >
                  <span
                    className={`shrink-0 w-11 py-0.5 text-center font-deadlock text-[10px] font-black uppercase rounded-[2px] ${tier.badgeBg} ${tier.badgeText}`}
                  >
                    {tier.label}
                  </span>

                  <div className="flex-1 flex flex-wrap items-center gap-1 min-w-0">
                    {visible.map((h) => (
                      <Link
                        key={h.id}
                        href={`/heroes/${h.id}`}
                        title={`${h.name} - ${h.winRate.toFixed(1)}% WR`}
                        className="group/hero relative h-7 w-7 shrink-0 overflow-hidden rounded-[2px] border border-white/12 bg-black/60 hover:border-[#60cde3] transition-colors"
                      >
                        {h.image ? (
                          <img
                            src={h.image}
                            alt={h.name}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover group-hover/hero:scale-110 transition-transform"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center font-deadlock text-[9px] font-black text-neutral-400">
                            {h.name.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                      </Link>
                    ))}

                    {extraCount > 0 && (
                      <Link
                        href="/tier-list"
                        title="Ver heróis restantes na Tier List completa"
                        className="flex h-7 px-1.5 items-center justify-center rounded-[2px] border border-white/10 bg-white/5 font-mono text-[10px] font-bold text-neutral-300 hover:border-[#60cde3]/50 hover:text-[#60cde3] transition-colors"
                      >
                        +{extraCount}
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Rodapé preenchendo a altura */}
          <Link
            href="/tier-list"
            className="flex items-center justify-center gap-1.5 rounded-[4px] border border-[rgba(255,255,255,0.08)] bg-[#0a0a0a] py-2 px-3 shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)] hover:border-white/20 transition-colors group/foot"
          >
            <span className="font-deadlock font-title-official text-xs font-black uppercase tracking-wider text-[#f7e9d5] group-hover/foot:text-[#60cde3] transition-colors">
              Ver tier list completa
            </span>
            <span className="font-deadlock text-xs font-black text-[#60cde3] group-hover/foot:translate-x-0.5 transition-transform">
              →
            </span>
          </Link>
        </div>
      )}
    </div>
  );
}

