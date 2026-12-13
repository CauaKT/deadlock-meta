"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { formatRankInfo } from "@/lib/data/config";
import HomeCardHeader from "./HomeCardHeader";

export interface LeaderboardCardEntry {
  rank: number;
  accountId: number | null;
  accountName: string;
  avatarUrl?: string | null;
  badgeLevel: number | null;
  rankedRank?: number | null;
  rankedSubrank?: number | null;
  points?: number | null;
  matches?: number | null;
  winRate?: number | null;
  topHeroIds: number[];
}

export interface LeaderboardHeroLookup {
  id: number;
  name: string;
  image: string | null;
}

export interface LeaderboardRegionOption {
  id: string;
  label: string;
}

function ArrowRightIcon({ className = "h-3 w-3 shrink-0" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

function PodiumCard({
  entry,
  pos,
  heroMap,
}: {
  entry: LeaderboardCardEntry;
  pos: number;
  heroMap: Map<number, LeaderboardHeroLookup>;
}) {
  const rk = formatRankInfo(entry);
  const isFirst = pos === 1;
  const badgeCls =
    pos === 1
      ? "text-[#ffe14d] border-amber-400/40 bg-amber-400/10"
      : pos === 2
        ? "text-neutral-200 border-white/20 bg-white/10"
        : "text-amber-500 border-amber-600/30 bg-amber-600/10";

  return (
    <div
      className={`relative flex flex-col justify-between gap-2.5 rounded-[4px] border p-3 bg-[#0a0a0a] min-w-0 ${
        isFirst ? "border-[#60cde3]/35 shadow-[0_4px_12px_rgba(96,205,227,0.06)]" : "border-white/10"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center justify-center rounded-[3px] border px-1.5 py-0.5 font-mono text-[10px] font-black ${badgeCls}`}
        >
          #{pos}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          {entry.topHeroIds.slice(0, 3).map((hid) => {
            const h = heroMap.get(hid);
            if (!h?.image) return null;
            return (
              <Link key={hid} href={`/heroes/${hid}`} title={h.name}>
                <img
                  src={h.image}
                  alt={h.name}
                  loading="lazy"
                  decoding="async"
                  width={22}
                  height={22}
                  className="h-[22px] w-[22px] rounded-[2px] border border-white/12 object-cover hover:border-[#60cde3]/55 transition-colors"
                />
              </Link>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-2.5 min-w-0">
        {entry.avatarUrl ? (
          <img
            src={entry.avatarUrl}
            alt=""
            loading="lazy"
            decoding="async"
            width={40}
            height={40}
            className="h-10 w-10 shrink-0 rounded-full border border-white/15 object-cover"
          />
        ) : (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/12 bg-black/60 font-deadlock text-xs font-black text-amber-400">
            {entry.accountName.charAt(0).toUpperCase()}
          </span>
        )}

        <div className="min-w-0 flex-1">
          {entry.accountId ? (
            <Link
              href={`/player/${entry.accountId}`}
              className="block truncate font-bold text-xs text-[#f7e9d5] hover:text-[#60cde3] transition-colors"
            >
              {entry.accountName}
            </Link>
          ) : (
            <span className="block truncate font-bold text-xs text-[#f7e9d5]">
              {entry.accountName}
            </span>
          )}

          <div className="flex items-center gap-1.5 font-mono text-[10px] text-neutral-400 mt-0.5 min-w-0">
            <img
              src={rk.iconUrl}
              alt=""
              loading="lazy"
              decoding="async"
              width={14}
              height={14}
              className="h-3.5 w-3.5 object-contain shrink-0"
            />
            <span className="truncate">{rk.label}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-white/5 pt-2 font-mono text-[11px]">
        {typeof entry.points === "number" ? (
          <span className="font-black text-[#f7e9d5]">
            {entry.points.toLocaleString("pt-BR")} pts
          </span>
        ) : typeof entry.winRate === "number" ? (
          <span
            className={`font-black ${
              entry.winRate >= 50 ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {entry.winRate.toFixed(1)}% WR
          </span>
        ) : (
          <span className="text-neutral-500">—</span>
        )}

        {typeof entry.matches === "number" && (
          <span className="text-[10px] text-neutral-500">
            {entry.matches.toLocaleString("pt-BR")}j
          </span>
        )}
      </div>
    </div>
  );
}

function CompactRow({
  entry,
  pos,
  heroMap,
}: {
  entry: LeaderboardCardEntry;
  pos: number;
  heroMap: Map<number, LeaderboardHeroLookup>;
}) {
  const rk = formatRankInfo(entry);

  return (
    <div className="flex items-center justify-between gap-3 px-2 py-2 text-xs hover:bg-white/[0.025] transition-colors">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="w-5 font-mono text-xs font-black shrink-0 text-neutral-500">
          #{pos}
        </span>
        {entry.avatarUrl ? (
          <img
            src={entry.avatarUrl}
            alt=""
            loading="lazy"
            decoding="async"
            width={28}
            height={28}
            className="h-7 w-7 rounded-full border border-white/15 object-cover shrink-0"
          />
        ) : (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/12 bg-black/60 font-deadlock text-[10px] font-black text-amber-400">
            {entry.accountName.charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          {entry.accountId ? (
            <Link
              href={`/player/${entry.accountId}`}
              className="block truncate font-bold text-[#f7e9d5] hover:text-[#60cde3] transition-colors"
            >
              {entry.accountName}
            </Link>
          ) : (
            <span className="block truncate font-bold text-[#f7e9d5]">
              {entry.accountName}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-neutral-400">
            <img
              src={rk.iconUrl}
              alt=""
              loading="lazy"
              decoding="async"
              width={14}
              height={14}
              className="h-3.5 w-3.5 object-contain shrink-0"
            />
            <span className="truncate">{rk.label}</span>
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <div className="hidden sm:block text-right font-mono leading-tight">
          {typeof entry.points === "number" ? (
            <p className="text-[11px] font-black text-[#f7e9d5]">
              {entry.points.toLocaleString("pt-BR")} pts
            </p>
          ) : typeof entry.winRate === "number" ? (
            <p
              className={`text-[11px] font-black ${
                entry.winRate >= 50 ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {entry.winRate.toFixed(1)}%
            </p>
          ) : null}
          {typeof entry.matches === "number" && (
            <p className="text-[9px] text-neutral-500">
              {entry.matches.toLocaleString("pt-BR")}j
            </p>
          )}
        </div>
        <div className="flex items-center gap-1">
          {entry.topHeroIds.slice(0, 3).map((hid) => {
            const h = heroMap.get(hid);
            if (!h?.image) return null;
            return (
              <Link key={hid} href={`/heroes/${hid}`} title={h.name}>
                <img
                  src={h.image}
                  alt={h.name}
                  loading="lazy"
                  decoding="async"
                  width={24}
                  height={24}
                  className="h-6 w-6 rounded-[2px] border border-white/12 object-cover hover:border-[#60cde3]/55 transition-colors"
                />
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function HomeLeaderboardCard({
  region,
  regionLabel,
  regions,
  loading,
  entries,
  heroMap,
  onRegionChange,
}: {
  region: string;
  regionLabel: string;
  regions: LeaderboardRegionOption[];
  loading: boolean;
  entries: LeaderboardCardEntry[];
  heroMap: Map<number, LeaderboardHeroLookup>;
  onRegionChange: (nextRegion: string) => void;
}) {
  const podium = entries.slice(0, 3);
  const secondary = entries.slice(3, 8);

  return (
    <div className="lg:col-span-7 dl-noise relative rounded-[4px] border border-[#f7e9d5]/12 border-t-2 border-t-[#60cde3]/70 bg-[#0d0d0d] p-4 flex flex-col gap-3 shadow-[6px_6px_0_rgba(0,0,0,0.3)] sm:shadow-[12px_12px_0_rgba(0,0,0,0.3)]">
      <HomeCardHeader
        title="Leaderboard Regional"
        href="/leaderboard"
        dividerClassName="border-[#60cde3]/15"
        linkClassName="hover:text-[#60cde3] focus-visible:ring-[#60cde3]"
      />

      <div className="flex items-center justify-between gap-2 border-b border-white/5 pb-2">
        <span className="font-mono text-[10px] font-black uppercase tracking-wider text-[#60cde3]">
          Top 8 • {regionLabel}
        </span>
        <select
          value={region}
          onChange={(e) => onRegionChange(e.target.value)}
          aria-label="Região do Leaderboard"
          className="rounded-[3px] border border-white/15 bg-[#0a0a0a] px-2 py-1 font-deadlock text-[10px] font-black uppercase text-[#f7e9d5] focus:border-[#60cde3] focus:outline-none cursor-pointer"
        >
          {regions.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex-1 flex flex-col justify-between gap-3">
        {loading ? (
          <div className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[0, 1, 2].map((n) => (
                <div key={n} className="h-28 rounded-[4px] border border-white/10 bg-[#0a0a0a]" />
              ))}
            </div>
            <div className="space-y-1.5 pt-1">
              {[0, 1, 2, 3].map((n) => (
                <div key={n} className="h-9 rounded-[4px] border border-white/5 bg-black/40" />
              ))}
            </div>
          </div>
        ) : entries.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-8 text-center text-xs text-neutral-400">
            Nenhum dado de leaderboard disponível para {regionLabel}.
          </div>
        ) : (
          <div className="space-y-3">
            {podium.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {podium.map((entry, idx) => (
                  <PodiumCard
                    key={`podium-${entry.rank}-${entry.accountId ?? entry.accountName}`}
                    entry={entry}
                    pos={idx + 1}
                    heroMap={heroMap}
                  />
                ))}
              </div>
            )}

            {secondary.length > 0 && (
              <div className="divide-y divide-white/[0.06] rounded-[4px] border border-white/5 bg-black/30">
                {secondary.map((entry, idx) => (
                  <CompactRow
                    key={`secondary-${entry.rank}-${entry.accountId ?? entry.accountName}`}
                    entry={entry}
                    pos={idx + 4}
                    heroMap={heroMap}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        <Link
          href="/leaderboard"
          className="flex items-center justify-center gap-1.5 rounded-[4px] border border-white/10 bg-black/30 py-2 font-deadlock text-[10px] font-black uppercase tracking-widest text-[#60cde3] hover:bg-[#60cde3]/10 transition-colors"
        >
          <span>Abrir Leaderboard Completo</span>
          <ArrowRightIcon />
        </Link>
      </div>
    </div>
  );
}
