"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useState } from "react";
import HomeCardHeader from "./HomeCardHeader";

const ACCENT = "#ffe14d";

export interface TournamentSummaryItem {
  id: string;
  title: string;
  region: string;
  status: "ONGOING" | "UPCOMING" | "FINISHED";
  isLive?: boolean;
  prizePool: string | null;
  startsAt?: string;
  logoUrl?: string | null;
}

const TOURNAMENT_STATUS_STYLE: Record<
  TournamentSummaryItem["status"] | "LIVE",
  { label: string; cls: string; dotCls?: string }
> = {
  LIVE: {
    label: "AO VIVO",
    cls: "border-red-500/40 bg-red-500/15 text-red-400",
    dotCls: "bg-red-500",
  },
  ONGOING: {
    label: "EM ANDAMENTO",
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
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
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
  size: "xl" | "lg" | "sm";
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const px = size === "xl" ? 48 : size === "lg" ? 40 : 28;
  const boxCls = size === "xl" ? "h-12 w-12 p-1.5" : size === "lg" ? "h-10 w-10 p-1" : "h-7 w-7 p-0.5";
  const iconCls = size === "xl" ? "h-6 w-6 text-[#ffe14d]" : size === "lg" ? "h-5 w-5 text-[#ffe14d]" : "h-3.5 w-3.5 text-[#ffe14d]/85";
  const showImg = Boolean(logoUrl && failedUrl !== logoUrl);

  return (
    <div
      className={`${boxCls} shrink-0 rounded-[4px] border border-white/12 bg-black/60 flex items-center justify-center overflow-hidden shadow-inner`}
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

function StatusBadge({ status, isLive }: { status: TournamentSummaryItem["status"]; isLive?: boolean }) {
  const key = isLive ? "LIVE" : status;
  const st = TOURNAMENT_STATUS_STYLE[key] || TOURNAMENT_STATUS_STYLE.FINISHED;
  return (
    <span
      className={`inline-flex items-center gap-1 shrink-0 rounded-[3px] border px-2 py-0.5 font-deadlock text-[9px] font-black uppercase leading-none shadow-sm ${st.cls}`}
    >
      {st.dotCls && <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${st.dotCls}`} />}
      <span>{st.label}</span>
    </span>
  );
}

export default function HomeTournamentsCard({ tournaments, loading }: { tournaments: TournamentSummaryItem[]; loading: boolean; }) { const spotlight = tournaments[0] ?? null; const rest = tournaments.slice(1, 4); return ( <div style={{ borderTopColor: ACCENT }} className="lg:col-span-4 h-full dl-noise relative rounded-[4px] border border-[#222222] border-t-2 bg-[#0d0d0d] p-4 flex flex-col justify-between gap-3 shadow-[6px_6px_0_rgba(0,0,0,0.3)] sm:shadow-[12px_12px_0_rgba(0,0,0,0.3)]" > <HomeCardHeader title="Torneios" href="/tournaments" accentColor={ACCENT} linkClassName="hover:text-[#ffe14d] focus-visible:ring-[#ffe14d]" /> <div className="flex-1 flex flex-col justify-between gap-2.5"> {loading ? ( <div className="flex-1 flex flex-col gap-2"> <div className="h-28 rounded-[4px] border border-[rgba(255,255,255,0.08)] bg-[#0a0a0a] shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)]" /> <div className="flex-1 flex flex-col gap-1.5"> {[0, 1, 2].map((n) => ( <div key={n} className="h-10 rounded-[4px] border border-[rgba(255,255,255,0.08)] bg-[#0a0a0a] shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)]" /> ))} </div> </div> ) : !spotlight ? ( <div className="flex-1 flex flex-col items-center justify-center gap-3 py-6 text-center"> <div className="relative"> <div className="absolute -inset-4 rounded-full bg-[#ffe14d]/5 blur-xl pointer-events-none" /> <div className="relative flex h-12 w-12 items-center justify-center rounded-[5px] border border-[rgba(255,255,255,0.08)] bg-[#0a0a0a] shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)]"> <TrophyIcon className="h-6 w-6 text-[#ffe14d]" /> </div> </div> <div className="space-y-1"> <p className="text-xs font-bold text-[#f7e9d5]">Nenhum torneio agendado</p> <p className="text-[11px] text-neutral-500 max-w-[200px]">Fique de olho nos próximos eventos competitivos da comunidade.</p> </div> <Link href="/tournaments" className="inline-flex items-center justify-center rounded-[3px] border border-[#ffe14d]/40 bg-[#0a0a0a] px-4 py-2 font-deadlock text-[10px] font-black uppercase tracking-wider text-[#ffe14d] hover:border-[#ffe14d] hover:text-[#f7e9d5] transition-colors shadow-sm" > Ver calendário completo </Link> </div> ) : ( <TournamentContent spotlight={spotlight} rest={rest} /> )} </div> </div> ); } function TournamentContent({ spotlight, rest }: { spotlight: TournamentSummaryItem, rest: TournamentSummaryItem[] }) { return ( <> <Link href="/tournaments" className="group relative overflow-hidden rounded-[4px] border border-[rgba(255,255,255,0.08)] bg-[#0a0a0a] p-3 shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)] hover:border-white/25 transition-colors space-y-3" > <div className="flex items-center justify-between gap-2"> <StatusBadge status={spotlight.status} isLive={spotlight.isLive} /> <span className="truncate rounded-[3px] border border-white/10 bg-black/50 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-neutral-400"> {spotlight.region} </span> </div> <div className="flex items-center gap-3 min-w-0"> <TournamentLogo logoUrl={spotlight.logoUrl} size="xl" /> <div className="min-w-0 flex-1"> <p className="line-clamp-2 font-deadlock font-title-official text-[15px] font-black uppercase leading-tight text-[#f7e9d5] group-hover:text-[#ffe14d] transition-colors"> {spotlight.title} </p> <div className="flex items-center gap-2 mt-1"> {spotlight.prizePool ? ( <span className="font-mono text-[11px] font-black text-[#ffe14d] border-b border-[#ffe14d]/30">{spotlight.prizePool}</span> ) : ( <span className="font-mono text-[10px] text-neutral-500 uppercase tracking-tighter">Premiação TBD</span> )} <span className="text-neutral-600 font-bold">/</span> <span className="font-mono text-[10px] text-neutral-400">{formatTournamentDate(spotlight.startsAt)}</span> </div> </div> </div> </Link> <div className="flex-1 flex flex-col justify-center gap-1.5"> {rest.map((t) => ( <Link key={t.id} href="/tournaments" className="group flex items-center justify-between gap-2.5 rounded-[4px] border border-[rgba(255,255,255,0.05)] bg-[#0a0a0a]/50 p-2 shadow-sm hover:border-white/20 hover:bg-[#0a0a0a] transition-all" > <div className="flex items-center gap-2.5 min-w-0"> <TournamentLogo logoUrl={t.logoUrl} size="sm" /> <div className="min-w-0"> <p className="truncate text-xs font-bold text-[#f7e9d5] group-hover:text-[#ffe14d] transition-colors">{t.title}</p> <div className="flex items-center gap-1.5 truncate text-[10px] text-neutral-500 mt-0.5"> <span className="font-semibold text-neutral-400">{t.region}</span> <span>•</span> <span>{formatTournamentDate(t.startsAt)}</span> </div> </div> </div> <StatusBadge status={t.status} isLive={t.isLive} /> </Link> ))} </div> <Link href="/tournaments" className="flex items-center justify-center gap-1.5 rounded-[4px] border border-[rgba(255,255,255,0.08)] bg-[#0a0a0a] py-2 px-3 shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)] hover:border-white/20 transition-colors group/foot" > <span className="font-deadlock font-title-official text-xs font-black uppercase tracking-wider text-[#f7e9d5] group-hover/foot:text-[#ffe14d] transition-colors">Calendário Completo</span> <span className="font-deadlock text-xs font-black text-[#ffe14d] group-hover/foot:translate-x-0.5 transition-transform">→</span> </Link> </> ); }