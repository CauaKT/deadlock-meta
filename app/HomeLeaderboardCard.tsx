"use client";
/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from "react";
import Image from "next/image";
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
  wins?: number | null;
  losses?: number | null;
  winRate?: number | null;
  topHeroIds: number[];
}

export interface LeaderboardHeroLookup {
  id: number;
  name: string;
  image: string | null;
  rgb?: [number, number, number] | null;
}

const ACCENT = "#60cde3";

function PodiumCard({
  entry,
  pos,
  heroMap,
}: {
  entry: LeaderboardCardEntry;
  pos: number;
  heroMap: Map<number, LeaderboardHeroLookup>;
}) {
  const isFirst = pos === 1;
  const isSecond = pos === 2;

  const badgeCls = isFirst
    ? "text-[#ffe14d] border-amber-400/40 bg-amber-400/10"
    : isSecond
      ? "text-neutral-200 border-white/20 bg-white/10"
      : "text-amber-500 border-amber-600/30 bg-amber-600/10";

  const avatarPx = isFirst ? 56 : isSecond ? 48 : 44;
  const avatarCls = isFirst
    ? "h-14 w-14 border-[#ffe14d]/50"
    : isSecond
      ? "h-12 w-12 border-[#c0c8d0]/40"
      : "h-11 w-11 border-[#cd7f32]/40";

  const cardSizeCls = isFirst
    ? "h-[176px] p-2 sm:p-2.5 border-[#ffe14d]/25 hover:border-[#ffe14d]/50 hover:shadow-[inset_0_2px_12px_rgba(0,0,0,0.65),0_0_12px_rgba(255,225,77,0.15)] z-10"
    : isSecond
      ? "h-[164px] p-1.5 sm:p-2 border-[#c0c8d0]/25 hover:border-[#c0c8d0]/50 hover:shadow-[inset_0_2px_12px_rgba(0,0,0,0.65),0_0_12px_rgba(192,200,208,0.15)]"
      : "h-[152px] p-1.5 sm:p-2 border-[#cd7f32]/25 hover:border-[#cd7f32]/50 hover:shadow-[inset_0_2px_12px_rgba(0,0,0,0.65),0_0_12px_rgba(205,127,50,0.15)]";

  const avatarClsWithHover = entry.accountId
    ? `${avatarCls} cursor-pointer transition-opacity hover:opacity-90`
    : avatarCls;

  const avatarImg = entry.avatarUrl ? (
    <img
      src={entry.avatarUrl}
      alt=""
      loading="lazy"
      decoding="async"
      width={avatarPx}
      height={avatarPx}
      className={`rounded-full border object-cover ${avatarClsWithHover}`}
    />
  ) : (
    <span
      className={`flex items-center justify-center rounded-full border bg-black/60 font-deadlock text-xs font-black text-amber-400 ${avatarClsWithHover}`}
    >
      {entry.accountName.charAt(0).toUpperCase()}
    </span>
  );

  return (
    <div
      className={`relative group flex flex-col justify-between gap-1.5 rounded-[4px] border bg-[#0a0a0a] min-w-0 shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)] transition-all duration-200 ease-out hover:-translate-y-0.5 motion-reduce:transform-none motion-reduce:transition-none ${cardSizeCls} ${
        entry.accountId ? "cursor-pointer" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-1 min-w-0">
        <span
          className={`inline-flex items-center justify-center rounded-[3px] border px-1 py-0.5 font-mono text-[9px] sm:text-[10px] font-black shrink-0 ${badgeCls}`}
        >
          #{pos}
        </span>
        <div className="flex items-center gap-0.5 min-w-0 overflow-visible relative z-10">
          {entry.topHeroIds.slice(0, 3).map((hid) => {
            const h = heroMap.get(hid);
            if (!h?.image) return null;
            const hc = Array.isArray(h.rgb) && h.rgb.length === 3 ? h.rgb.join(" ") : "255 255 255";
            return (
              <Link
                key={hid}
                href={`/heroes/${hid}`}
                title={h.name}
                style={{ "--hc": hc } as CSSProperties}
                className="relative z-10 shrink-0 group/hero"
              >
                <span
                  style={{
                    background: `radial-gradient(circle, rgb(${hc} / 0.65) 0%, rgb(${hc} / 0.2) 50%, transparent 75%)`,
                  }}
                  className="pointer-events-none absolute -inset-1 rounded-full opacity-0 transition-opacity duration-200 group-hover/hero:opacity-100 motion-reduce:transition-none"
                />
                <img
                  src={h.image}
                  alt={h.name}
                  loading="lazy"
                  decoding="async"
                  width={18}
                  height={18}
                  className="relative z-10 h-4 w-4 sm:h-[18px] sm:w-[18px] rounded-[2px] object-cover transition-[filter] duration-200 group-hover/hero:drop-shadow-[0_0_6px_rgb(var(--hc)/0.85)] motion-reduce:transition-none"
                />
              </Link>
            );
          })}
        </div>
      </div>

      <div
        className={`flex flex-col items-center text-center gap-1 min-w-0 ${
          isFirst ? "pt-2.5" : "pt-0.5"
        }`}
      >
        <div className="relative shrink-0 transition-transform duration-200 group-hover:scale-[1.04] motion-reduce:transform-none">
          {isFirst && (
            <Image
              src="/ranking/crown.webp"
              alt="Coroa de 1º lugar"
              width={36}
              height={36}
              className="pointer-events-none absolute -top-[26px] left-8/17 -translate-x-1/2 -rotate-[6deg] origin-bottom h-9 w-9 object-contain z-10"
            />
          )}
          {avatarImg}
          {pos === 2 && (
            <Image
              src="/ranking/medal-2.webp"
              alt="Medalha de 2º lugar"
              width={24}
              height={24}
              className="pointer-events-none absolute -bottom-1 -right-1 h-6 w-6 object-contain z-10"
            />
          )}
          {pos === 3 && (
            <Image
              src="/ranking/medal-3.webp"
              alt="Medalha de 3º lugar"
              width={20}
              height={20}
              className="pointer-events-none absolute -bottom-1 -right-1 h-5 w-5 object-contain z-10"
            />
          )}
        </div>

        <div className="w-full min-w-0">
          {entry.accountId ? (
            <Link
              href={`/player/${entry.accountId}`}
              className="block truncate font-bold text-[11px] sm:text-xs text-[#f7e9d5] after:absolute after:inset-0 after:content-[''] after:z-0"
            >
              {entry.accountName}
            </Link>
          ) : (
            <span className="block truncate font-bold text-[11px] sm:text-xs text-[#f7e9d5]">
              {entry.accountName}
            </span>
          )}

          {typeof entry.points === "number" ? (
            <p className="truncate font-mono font-black text-[10px] text-neutral-300 mt-0.5">
              {entry.points.toLocaleString("pt-BR")} RP
            </p>
          ) : typeof entry.winRate === "number" ? (
            <p
              className={`truncate font-mono font-black text-[10px] mt-0.5 ${
                entry.winRate >= 50 ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {entry.winRate.toFixed(1)}% WR
            </p>
          ) : (
            <p className="font-mono text-[10px] text-neutral-500 mt-0.5">—</p>
          )}

          {typeof entry.matches === "number" && (
            <p className="truncate font-mono text-[8px] sm:text-[9px] text-neutral-500 mt-0.5">
              {entry.matches.toLocaleString("pt-BR")}{" "}
              {entry.matches === 1 ? "Partida" : "Partidas"}
            </p>
          )}
        </div>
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

  const avatarImg = entry.avatarUrl ? (
    <img
      src={entry.avatarUrl}
      alt=""
      loading="lazy"
      decoding="async"
      width={32}
      height={32}
      className="h-8 w-8 rounded-full border border-white/10 object-cover shrink-0 transition-[filter] hover:brightness-110"
    />
  ) : (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-black/60 font-deadlock text-[10px] font-black text-amber-400 transition-[filter] hover:brightness-110">
      {entry.accountName.charAt(0).toUpperCase()}
    </span>
  );

  const hasWinRate = typeof entry.winRate === "number";

  return (
    <div
      className={`flex-1 grid grid-cols-[28px_30px_48px_1fr] sm:grid-cols-[28px_30px_48px_1fr_90px_48px_68px] items-center gap-2 px-3 py-1.5 text-xs hover:bg-white/[0.03] transition-colors duration-150 relative group ${
        entry.accountId ? "cursor-pointer" : ""
      }`}
    >
      {/* 1. RANK */}
      <span className="text-center font-mono text-xs font-bold text-neutral-500 shrink-0">
        {pos}
      </span>

      {/* 2. TIER */}
      <div className="flex items-center justify-center" title={rk.label}>
        <img
          src={rk.iconUrl}
          alt={rk.label}
          loading="lazy"
          decoding="async"
          width={24}
          height={24}
          className="h-6 w-6 object-contain shrink-0"
        />
      </div>

      {/* 3. RP */}
      <div className="text-left font-mono">
        {typeof entry.points === "number" ? (
          <span className="text-[11px] font-black text-neutral-300 whitespace-nowrap">
            {entry.points.toLocaleString("pt-BR")}
          </span>
        ) : (
          <span className="text-[11px] text-neutral-500">—</span>
        )}
      </div>

      {/* 4. PLAYER */}
      <div className="flex items-center gap-2 min-w-0 -ml-1">
        {avatarImg}

        <div className="min-w-0 flex-1">
          {entry.accountId ? (
            <Link
              href={`/player/${entry.accountId}`}
              className="block truncate font-bold text-xs text-[#f7e9d5] after:absolute after:inset-0 after:content-[''] after:z-0"
            >
              {entry.accountName}
            </Link>
          ) : (
            <span className="block truncate font-bold text-xs text-[#f7e9d5]">
              {entry.accountName}
            </span>
          )}
        </div>
      </div>

      {/* 5. PARTIDAS */}
      <div className="hidden sm:block text-right font-mono text-[10px] text-neutral-500 whitespace-nowrap">
        {typeof entry.matches === "number" ? (
          <>
            {entry.matches.toLocaleString("pt-BR")} {entry.matches === 1 ? "Partida" : "Partidas"}
          </>
        ) : (
          <span className="text-neutral-500">—</span>
        )}
      </div>

      {/* 6. WIN % */}
      <div className="hidden sm:flex items-center justify-end font-mono">
        {hasWinRate ? (
          <span
            className={`text-[11px] font-black ${
              entry.winRate! >= 50 ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {entry.winRate!.toFixed(1)}%
          </span>
        ) : (
          <span className="text-[11px] text-neutral-500">—</span>
        )}
      </div>

      {/* 7. TOP HEROES */}
      <div className="hidden sm:flex items-center gap-1 justify-end relative z-10">
        {entry.topHeroIds.slice(0, 3).map((hid) => {
          const h = heroMap.get(hid);
          if (!h?.image) return null;
          const hc = Array.isArray(h.rgb) && h.rgb.length === 3 ? h.rgb.join(" ") : "255 255 255";
          return (
            <Link
              key={hid}
              href={`/heroes/${hid}`}
              title={h.name}
              style={{ "--hc": hc } as CSSProperties}
              className="relative z-10 shrink-0 group/hero"
            >
              <span
                style={{
                  background: `radial-gradient(circle, rgb(${hc} / 0.65) 0%, rgb(${hc} / 0.2) 50%, transparent 75%)`,
                }}
                className="pointer-events-none absolute -inset-1 rounded-full opacity-0 transition-opacity duration-200 group-hover/hero:opacity-100 motion-reduce:transition-none"
              />
              <img
                src={h.image}
                alt={h.name}
                loading="lazy"
                decoding="async"
                width={20}
                height={20}
                className="relative z-10 h-5 w-5 rounded-[2px] object-cover transition-[filter] duration-200 group-hover/hero:drop-shadow-[0_0_6px_rgb(var(--hc)/0.85)] motion-reduce:transition-none"
              />
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export default function HomeLeaderboardCard({
  loading,
  entries,
  heroMap,
}: {
  loading: boolean;
  entries: LeaderboardCardEntry[];
  heroMap: Map<number, LeaderboardHeroLookup>;
}) {
  const podium = entries.slice(0, 3);
  const secondary = entries.slice(3, 10);

  return (
    <div
      style={{ borderTopColor: ACCENT }}
      className="lg:col-span-7 h-full dl-noise relative rounded-[4px] border border-[#222222] border-t-2 bg-[#0d0d0d] p-4 flex flex-col gap-3 shadow-[6px_6px_0_rgba(0,0,0,0.3)] sm:shadow-[12px_12px_0_rgba(0,0,0,0.3)]"
    >
      <HomeCardHeader
        title="Leaderboard Global"
        href="/leaderboard"
        accentColor={ACCENT}
        linkClassName="hover:text-[#60cde3] focus-visible:ring-[#60cde3]"
      />

      <div className="flex-1 flex flex-col gap-3">
        {loading ? (
          <div className="flex-1 flex flex-col gap-2.5">
            <div className="grid grid-cols-3 gap-2 shrink-0">
              {[0, 1, 2].map((n) => (
                <div
                  key={n}
                  className="h-28 rounded-[4px] border border-[rgba(255,255,255,0.08)] bg-[#0a0a0a] shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)]"
                />
              ))}
            </div>
            <div className="flex-1 flex flex-col gap-1.5 pt-1">
              {[0, 1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="flex-1 min-h-[36px] rounded-[4px] border border-[rgba(255,255,255,0.08)] bg-[#0a0a0a] shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)]"
                />
              ))}
            </div>
          </div>
        ) : entries.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-8 text-center text-xs text-neutral-400">
            Nenhum dado de leaderboard disponível no momento.
          </div>
        ) : (
          <div className="flex-1 flex flex-col gap-3">
            {podium.length > 0 && (
              <div className="grid grid-cols-3 items-end gap-2 shrink-0">
                {[
                  ...(podium[1] ? [{ entry: podium[1], pos: 2 }] : []),
                  ...(podium[0] ? [{ entry: podium[0], pos: 1 }] : []),
                  ...(podium[2] ? [{ entry: podium[2], pos: 3 }] : []),
                ].map(({ entry, pos }) => (
                  <PodiumCard
                    key={`podium-${entry.rank}-${entry.accountId ?? entry.accountName}`}
                    entry={entry}
                    pos={pos}
                    heroMap={heroMap}
                  />
                ))}
              </div>
            )}

            {secondary.length > 0 && (
              <div className="flex-1 flex flex-col rounded-[4px] border border-[rgba(255,255,255,0.08)] bg-[#0a0a0a] overflow-hidden shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)]">
                {/* Linhas 4 a 10 */}
                <div className="flex-1 flex flex-col divide-y divide-white/[0.06]">
                  {secondary.map((entry, idx) => (
                    <CompactRow
                      key={`secondary-${entry.rank}-${entry.accountId ?? entry.accountName}`}
                      entry={entry}
                      pos={idx + 4}
                      heroMap={heroMap}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
