import type { Metadata } from "next";
import Link from "next/link";
import { SITE_UPDATES } from "@/lib/data/site-updates";
import { SiteUpdateCard } from "./components/SiteUpdateCard";

export const metadata: Metadata = {
  title: "LockPro • Atualizações do Site",
  description:
    "Histórico de novidades, melhorias visuais e novos recursos lançados no LockPro.",
};

export default function SiteUpdatesPage() {
  return (
    <div className="max-w-7xl mx-auto pt-4 md:pt-8 lg:pt-10 px-4 md:px-8 lg:px-10 pb-8 md:pb-12 space-y-6">
      <header className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#f7e9d5]/12 pb-5">
        <div className="space-y-1.5">
          <h1 className="font-title-official text-3xl md:text-5xl font-black tracking-tight text-[#f7e9d5]">
            Atualizações do <span className="text-[#97da79]">Site</span>
          </h1>
          <p className="text-[#f7e9d5]/60 text-xs md:text-sm max-w-2xl font-medium tracking-wide">
            Registro de novidades, ajustes de interface e recursos adicionados ao LockPro.
          </p>
        </div>

        <Link
          href="/"
          className="group inline-flex w-fit shrink-0 items-center gap-2 rounded-[4px] border border-[#97da79]/45 bg-[#97da79]/10 px-4 py-2 font-deadlock text-xs font-black uppercase tracking-wider text-[#97da79] transition-colors hover:border-[#97da79] hover:bg-[#97da79]/20"
        >
          <svg
            aria-hidden
            viewBox="0 0 16 16"
            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-1 motion-reduce:transition-none"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M15 8a.75.75 0 0 1-.75.75H4.457l3.273 3.22a.75.75 0 1 1-1.06 1.06l-4.5-4.5a.75.75 0 0 1 0-1.06l4.5-4.5a.75.75 0 0 1 1.06 1.06L4.457 7.25H14.25A.75.75 0 0 1 15 8Z"
              clipRule="evenodd"
            />
          </svg>
          <span>Voltar à Home</span>
        </Link>
      </header>

      {SITE_UPDATES.length === 0 ? (
        <div className="dl-noise relative z-10 rounded-[3px_8px_3px_6px] border-2 border-white/12 bg-[#0d0d0d] p-8 text-center shadow-[6px_6px_0_rgba(0,0,0,0.25)] sm:shadow-[12px_12px_0_rgba(0,0,0,0.25)]">
          <p className="text-sm text-neutral-400">
            Nenhuma atualização do site registrada até o momento.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {SITE_UPDATES.map((update) => (
            <SiteUpdateCard key={update.id} update={update} />
          ))}
        </div>
      )}
    </div>
  );
}
