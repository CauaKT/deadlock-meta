"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useState } from "react";
import HomeCardHeader from "./HomeCardHeader";

export interface TournamentSummaryItem {
  id: string;
  title: string;
  region: string;
  status: "ONGOING" | "UPCOMING" | "FINISHED";
  prizePool: string | null;
  startsAt?: string;
  logoUrl?: string | null;
}

const TOURNAMENT_STATUS_STYLE: Record<
  TournamentSummaryItem["status"],
  { label: string; cls: string; dotCls?: string }
> = {
  ONGOING: {
    label: "AO VIVO",
    cls: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    dotCls: "bg-[#97da79]",
  },
  UPCOMING: {
    label: "EM BREVE",
    cls: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  },
  FINISHED: {
    label: "ENCERRADO",
    cls: "border-white/15 bg-white/5 text-neutral-400",
  },
};

function formatTournamentDate(startsAt?: string): string | null {
  if (!startsAt) return null;
  const d = new Date(startsAt);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function TrophyIcon({ className = "h-4 w-4 text-[#ffe14d]" }: { className?: string }) {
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
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  );
}

function TournamentLogo({
  logoUrl,
  size,
}: {
  logoUrl?: string | null;
  size: "lg" | "sm";
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const px = size === "lg" ? 40 : 28;
  const boxCls = size === "lg" ? "h-10 w-10 p-1" : "h-7 w-7 p-0.5";
  const iconCls = size === "lg" ? "h-5 w-5 text-[#ffe14d]" : "h-3.5 w-3.5 text-[#ffe14d]/85";
  const showImg = Boolean(logoUrl && failedUrl !== logoUrl);

  return (
    <div
      className={`${boxCls} shrink-0 rounded-[3px] border border-white/12 bg-black/60 flex items-center justify-center overflow-hidden`}
    >
      {showImg ? (
        <img
          src={logoUrl!}
          alt=""
          loading="lazy"
          decoding="async"
          width={px}
          height={px}
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(logoUrl ?? null)}
          className="h-full w-full object-contain"
        />
      ) : (
        <TrophyIcon className={iconCls} />
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: TournamentSummaryItem["status"] }) {
  const st = TOURNAMENT_STATUS_STYLE[status];
  return (
    <span
      className={`inline-flex items-center gap-1 shrink-0 rounded-[3px] border px-2 py-0.5 font-deadlock text-[9px] font-black uppercase leading-none ${st.cls}`}
    >
      {st.dotCls && <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${st.dotCls}`} />}
      <span>{st.label}</span>
    </span>
  );
}

export default function HomeTournamentsCard({
  tournaments,
  loading,
}: {
  tournaments: TournamentSummaryItem[];
  loading: boolean;
}) {
  const spotlight = tournaments[0] ?? null;
  const rest = tournaments.slice(1, 3);

  return (
    <div className="dl-noise relative rounded-[4px] border border-[#f7e9d5]/12 border-t-2 border-t-[#ffe14d]/70 bg-[#0d0d0d] p-4 flex flex-col gap-3 shadow-[6px_6px_0_rgba(0,0,0,0.3)] sm:shadow-[12px_12px_0_rgba(0,0,0,0.3)]">
      <HomeCardHeader
        title="Torneios"
        href="/tournaments"
        dividerClassName="border-[#ffe14d]/15"
        linkClassName="hover:text-[#ffe14d] focus-visible:ring-[#ffe14d]"
      />

      <div className="flex-1 flex flex-col gap-2">
        {loading ? (
          <>
            <div className="h-[88px] rounded-[4px] border border-white/10 bg-[#0a0a0a]" />
            <div className="h-11 rounded-[4px] border border-white/10 bg-black/40" />
            <div className="h-11 rounded-[4px] border border-white/10 bg-black/40" />
          </>
        ) : !spotlight ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-2.5 py-5 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-[4px] border border-white/12 bg-[#0a0a0a]">
              <TrophyIcon className="h-5 w-5 text-[#ffe14d]" />
            </div>
            <p className="text-xs text-neutral-400">Nenhum torneio cadastrado no momento.</p>
            <Link
              href="/tournaments"
              className="inline-flex items-center justify-center rounded-[3px] border border-[#ffe14d]/40 bg-[#0a0a0a] px-3 py-1.5 font-deadlock text-[10px] font-black uppercase tracking-wider text-[#ffe14d] hover:border-[#ffe14d] hover:text-[#f7e9d5] transition-colors"
            >
              Ver calendário de torneios
            </Link>
          </div>
        ) : (
          <>
            {(() => {
              const dateLabel = formatTournamentDate(spotlight.startsAt);
              return (
                <Link
                  href="/tournaments"
                  className="group rounded-[4px] border border-white/12 bg-[#0a0a0a] p-3 hover:border-[#ffe14d]/50 transition-colors space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <StatusBadge status={spotlight.status} />
                      <span className="truncate rounded-[3px] border border-white/10 bg-black/50 px-1.5 py-0.5 font-mono text-[9px] uppercase text-neutral-300">
                        {spotlight.region}
                      </span>
                    </div>
                    {dateLabel && (
                      <span className="shrink-0 font-mono text-[10px] text-neutral-400">
                        {dateLabel}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5 min-w-0">
                    <TournamentLogo logoUrl={spotlight.logoUrl} size="lg" />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 font-deadlock font-title-official text-sm font-black uppercase leading-snug text-[#f7e9d5] group-hover:text-[#ffe14d] transition-colors">
                        {spotlight.title}
                      </p>
                      {spotlight.prizePool && (
                        <p className="mt-0.5 font-mono text-xs font-black text-[#ffe14d]">
                          {spotlight.prizePool}
                        </p>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })()}

            {rest.map((t) => {
              const dateLabel = formatTournamentDate(t.startsAt);
              return (
                <Link
                  key={t.id}
                  href="/tournaments"
                  className="group flex items-center justify-between gap-2.5 rounded-[4px] border border-white/10 bg-black/40 p-2.5 hover:border-[#ffe14d]/45 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <TournamentLogo logoUrl={t.logoUrl} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#f7e9d5] group-hover:text-[#ffe14d] transition-colors">
                        {t.title}
                      </p>
                      <p className="truncate text-[10px] text-neutral-400 mt-0.5">
                        {t.region}
                        {dateLabel ? ` • ${dateLabel}` : ""}
                        {t.prizePool ? ` • ${t.prizePool}` : ""}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={t.status} />
                </Link>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}

