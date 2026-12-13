"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { TierKey } from "@/app/tiers";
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

function getTierBadge(tier: string): { label: string; bg: string } {
  const known = TIER_BADGE_STYLES[tier as TierKey];
  if (known) return known;
  return { label: tier, bg: "bg-white/10 text-[#f7e9d5] border-white/20" };
}

function winRateWidthPct(winRate: number): number {
  return Math.max(0, Math.min(100, winRate));
}

function MetaSpotlight({
  hero,
  patchLabel,
}: {
  hero: HomeMetaHero;
  patchLabel: string;
}) {
  const img = hero.cardImage ?? hero.image;
  const tier = getTierBadge(hero.tier);
  const isPositive = hero.winRate >= 50;
  const barWidth = `${winRateWidthPct(hero.winRate).toFixed(1)}%`;

  return (
    <Link
      href={`/heroes/${hero.id}`}
      className="group flex items-stretch gap-3 rounded-[4px] border border-white/12 bg-[#0a0a0a] p-3 hover:border-[#60cde3]/55 transition-colors"
    >
      <div className="w-[54px] shrink-0 aspect-[3/4] overflow-hidden rounded-[3px] border border-white/15 bg-black/60 flex items-center justify-center">
        {img ? (
          <img
            src={img}
            alt={hero.name}
            loading="lazy"
            decoding="async"
            width={54}
            height={72}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="font-deadlock text-sm font-black text-[#60cde3]">
            {hero.name.slice(0, 2).toUpperCase()}
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-black uppercase tracking-wider text-[#60cde3]">
            #1 Meta
          </span>
          <span
            title={patchLabel}
            className="max-w-[165px] truncate rounded-[3px] border border-[#f7e9d5]/20 bg-[#0d0d0d] px-1.5 py-0.5 font-deadlock text-[9px] font-black uppercase tracking-[0.08em] leading-none text-[#f7e9d5]/85"
          >
            {patchLabel}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 min-w-0">
          <p className="truncate font-deadlock font-title-official text-base font-black uppercase tracking-wide text-[#f7e9d5] group-hover:text-[#60cde3] transition-colors">
            {hero.name}
          </p>
          <span
            className={`shrink-0 rounded-[3px] border px-1.5 py-0.5 font-deadlock text-[9px] font-black uppercase leading-none ${tier.bg}`}
          >
            {tier.label}
          </span>
        </div>

        <div className="space-y-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[10px] text-neutral-400">
              {hero.matches.toLocaleString("pt-BR")} jogos
            </span>
            <span
              className={`font-mono text-xs font-black ${
                isPositive ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {hero.winRate.toFixed(1)}% WR
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-[2px] bg-white/10">
            <div
              className={`h-full rounded-[2px] ${
                isPositive ? "bg-[#60cde3]" : "bg-rose-400"
              }`}
              style={{ width: barWidth }}
            />
          </div>
        </div>
      </div>
    </Link>
  );
}

function MetaRow({ hero, pos }: { hero: HomeMetaHero; pos: number }) {
  const tierBadge = getTierBadge(hero.tier);
  const isPositive = hero.winRate >= 50;
  const barWidth = `${winRateWidthPct(hero.winRate).toFixed(1)}%`;

  return (
    <Link
      href={`/heroes/${hero.id}`}
      className="group flex items-center justify-between gap-2.5 rounded-[4px] border border-white/10 bg-black/40 px-2.5 py-2 hover:border-[#60cde3]/45 transition-colors"
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="w-4 shrink-0 font-mono text-[10px] font-black text-neutral-500">
          #{pos}
        </span>
        {hero.image ? (
          <img
            src={hero.image}
            alt={hero.name}
            loading="lazy"
            decoding="async"
            width={28}
            height={28}
            className="h-7 w-7 shrink-0 rounded-[3px] border border-white/12 object-cover"
          />
        ) : (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[3px] border border-white/12 bg-[#0a0a0a] font-deadlock text-[10px] font-black text-[#60cde3]">
            {hero.name.slice(0, 2).toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-[#f7e9d5] group-hover:text-[#60cde3] transition-colors">
            {hero.name}
          </p>
          <p className="text-[10px] text-neutral-400">
            {hero.matches.toLocaleString("pt-BR")} jogos
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <div className="w-16 text-right">
          <p
            className={`font-mono text-[11px] font-black leading-none ${
              isPositive ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {hero.winRate.toFixed(1)}%
          </p>
          <div className="mt-1 h-1 w-full overflow-hidden rounded-[2px] bg-white/10">
            <div
              className={`h-full rounded-[2px] ${
                isPositive ? "bg-[#60cde3]" : "bg-rose-400"
              }`}
              style={{ width: barWidth }}
            />
          </div>
        </div>
        <span
          className={`rounded-[3px] border px-1.5 py-0.5 font-deadlock text-[9px] font-black uppercase leading-none ${tierBadge.bg}`}
        >
          {tierBadge.label}
        </span>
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
  const rest = metaTop.slice(1, 5);

  return (
    <div className="lg:col-span-4 dl-noise dl-halftone relative rounded-[4px] border border-[#f7e9d5]/12 border-t-2 border-t-[#60cde3]/70 bg-[#0d0d0d] p-4 flex flex-col gap-3 shadow-[6px_6px_0_rgba(0,0,0,0.3)] sm:shadow-[12px_12px_0_rgba(0,0,0,0.3)]">
      <HomeCardHeader
        title="Meta"
        href="/tier-list"
        dividerClassName="border-[#60cde3]/15"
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
        <div className="flex-1 flex flex-col gap-2.5">
          <MetaSpotlight hero={spotlight} patchLabel={patchLabel} />
          {rest.length > 0 && (
            <div className="space-y-1.5">
              {rest.map((h, idx) => (
                <MetaRow key={h.id} hero={h} pos={idx + 2} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

