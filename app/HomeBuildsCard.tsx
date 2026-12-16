"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ArrowRightIcon } from "@/components/ui/ArrowIcon";
import HomeCardHeader from "./HomeCardHeader";

const ACCENT = "var(--dl-orange)";

export interface BuildSummaryItem {
  id: string;
  heroId: number;
  title: string;
  author: string;
  phases?: {
    early?: string[];
    mid?: string[];
    late?: string[];
    situational?: string[];
  };
}

export interface BuildHeroInfo {
  id: number;
  name: string;
  image: string | null;
}

export interface BuildItemInfo {
  className: string;
  name: string;
  image: string | null;
}

function WrenchIcon({ className = "h-4 w-4 text-[var(--dl-orange)]" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
    </svg>
  );
}

function extractBuildItemNames(b: BuildSummaryItem): string[] {
  if (!b.phases) return [];
  const list = [
    ...(b.phases.early ?? []),
    ...(b.phases.mid ?? []),
    ...(b.phases.late ?? []),
    ...(b.phases.situational ?? []),
  ];
  return Array.from(new Set(list));
}

function EmptyBuildsState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-2.5 py-4 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-[4px] border border-[rgba(255,255,255,0.08)] bg-[#0a0a0a] shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)]">
        <WrenchIcon className="h-5 w-5 text-[var(--dl-orange)]" />
      </div>
      <div className="space-y-0.5">
        <p className="text-xs font-bold text-[#f7e9d5]">Nenhuma build publicada ainda</p>
        <p className="text-[11px] text-neutral-400">
          Monte estratégias completas por fase de jogo e compartilhe com a comunidade.
        </p>
      </div>
      <Link
        href="/builds"
        className="mt-1 inline-flex items-center justify-center rounded-[3px] border border-[var(--dl-orange)]/45 bg-[#0a0a0a] px-3.5 py-1.5 font-deadlock text-[10px] font-black uppercase tracking-wider text-[var(--dl-orange)] hover:border-[var(--dl-orange)] hover:text-[#f7e9d5] transition-colors"
      >
        Abrir Editor de Builds
      </Link>
    </div>
  );
}

export default function HomeBuildsCard({
  builds,
  loading,
  heroMap,
  itemMap,
}: {
  builds: BuildSummaryItem[];
  loading: boolean;
  heroMap: Map<number, BuildHeroInfo>;
  itemMap: Map<string, BuildItemInfo>;
}) {
  const spotlight = builds[0] ?? null;
  const rest = builds.slice(1, 3);
  const spotlightHero = spotlight ? heroMap.get(spotlight.heroId) : null;
  const spotlightItems = spotlight
    ? extractBuildItemNames(spotlight)
        .map((cn) => itemMap.get(cn))
        .filter((it): it is BuildItemInfo => Boolean(it?.image))
        .slice(0, 5)
    : [];

  return (
    <div
      style={{ borderTopColor: ACCENT }}
      className="lg:col-span-4 dl-noise relative rounded-[4px] border border-[#222222] border-t-2 bg-[#0d0d0d] p-4 flex flex-col gap-3 shadow-[6px_6px_0_rgba(0,0,0,0.3)] sm:shadow-[12px_12px_0_rgba(0,0,0,0.3)]"
    >
      <HomeCardHeader
        title="Builds"
        href="/builds"
        accentColor={ACCENT}
        linkClassName="hover:text-[var(--dl-orange)] focus-visible:ring-[var(--dl-orange)]"
      />

      <div className="flex-1 flex flex-col justify-start gap-2">
        {loading ? (
          <>
            <div className="h-[92px] rounded-[4px] border border-[rgba(255,255,255,0.08)] bg-[#0a0a0a] shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)]" />
            <div className="h-11 rounded-[4px] border border-[rgba(255,255,255,0.08)] bg-[#0a0a0a] shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)]" />
            <div className="h-11 rounded-[4px] border border-[rgba(255,255,255,0.08)] bg-[#0a0a0a] shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)]" />
          </>
        ) : !spotlight ? (
          <EmptyBuildsState />
        ) : (
          <>
            <Link
              href={`/builds/${spotlight.id}`}
              className="group rounded-[4px] border border-[rgba(255,255,255,0.08)] bg-[#0a0a0a] p-2.5 shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)] hover:border-white/25 transition-colors space-y-2"
            >
              <div className="flex items-center gap-3 min-w-0">
                {spotlightHero?.image ? (
                  <img
                    src={spotlightHero.image}
                    alt={spotlightHero.name}
                    loading="lazy"
                    decoding="async"
                    width={44}
                    height={44}
                    className="h-11 w-11 shrink-0 rounded-[3px] border border-white/15 object-cover"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-white/15 bg-black/60 font-deadlock text-xs font-black text-[var(--dl-orange)]">
                    #
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <span className="font-mono text-[9px] font-black uppercase tracking-wider text-[var(--dl-orange)]">
                    Build em Destaque
                  </span>
                  <p className="truncate font-deadlock font-title-official text-sm font-black uppercase tracking-wide text-[#f7e9d5] group-hover:text-[var(--dl-orange)] transition-colors">
                    {spotlight.title}
                  </p>
                  <p className="truncate text-[10px] text-neutral-400">
                    {spotlightHero?.name ?? `Herói #${spotlight.heroId}`} • por {spotlight.author}
                  </p>
                </div>
              </div>

              {spotlightItems.length > 0 && (
                <div className="flex items-center gap-1.5 pt-1 border-t border-white/5">
                  {spotlightItems.map((it) => (
                    <img
                      key={it.className}
                      src={it.image!}
                      alt={it.name}
                      title={it.name}
                      loading="lazy"
                      decoding="async"
                      width={24}
                      height={24}
                      className="h-6 w-6 rounded-[2px] border border-white/10 bg-black/40 object-cover"
                    />
                  ))}
                  <span className="font-mono text-[9px] text-neutral-500 ml-1">
                    itens da build
                  </span>
                </div>
              )}
            </Link>

            {rest.map((b) => {
              const h = heroMap.get(b.heroId);
              return (
                <Link
                  key={b.id}
                  href={`/builds/${b.id}`}
                  className="group flex items-center justify-between gap-2.5 rounded-[4px] border border-[rgba(255,255,255,0.08)] bg-[#0a0a0a] p-2 shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)] hover:border-white/25 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {h?.image && (
                      <img
                        src={h.image}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        width={28}
                        height={28}
                        className="h-7 w-7 rounded-[3px] border border-white/12 object-cover shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#f7e9d5] group-hover:text-[var(--dl-orange)] transition-colors">
                        {b.title}
                      </p>
                      <p className="truncate text-[10px] text-neutral-400 mt-0.5">
                        {h?.name ?? `Herói #${b.heroId}`} • por {b.author}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 font-deadlock text-[10px] font-black uppercase text-neutral-400 group-hover:text-[var(--dl-orange)] shrink-0">
                    <span>Abrir</span>
                    <ArrowRightIcon className="h-3 w-3 shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
