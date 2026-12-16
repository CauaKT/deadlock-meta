import Link from "next/link";
import { SITE_UPDATES } from "@/lib/data/site-updates";
import HomeCardHeader from "./HomeCardHeader";
import { formatShortDate } from "./patch-notes/patchText";

const ACCENT = "#97da79";

export default function HomeSiteUpdatesCard() {
  const latestUpdate = SITE_UPDATES[0] ?? null;

  return (
    <div
      style={{ borderTopColor: ACCENT }}
      className="dl-noise relative rounded-[4px] border border-[#222222] border-t-2 bg-[#0d0d0d] p-3.5 flex flex-col gap-2 shadow-[6px_6px_0_rgba(0,0,0,0.3)] sm:shadow-[12px_12px_0_rgba(0,0,0,0.3)]"
    >
      <HomeCardHeader
        title="Atualizações do site"
        href="/site-updates"
        accentColor={ACCENT}
        compact
        linkClassName="hover:text-[#97da79] focus-visible:ring-[#97da79]"
      />

      {!latestUpdate ? (
        <div className="flex items-center justify-center py-4 text-center text-xs text-neutral-400">
          Nenhuma atualização do site registrada ainda.
        </div>
      ) : (
        <Link
          href={`/site-updates#${latestUpdate.id}`}
          className="group flex flex-col gap-1.5 rounded-[4px] border border-[rgba(255,255,255,0.08)] bg-[#0a0a0a] px-3 py-2 shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)] hover:border-white/20 transition-colors duration-200 motion-reduce:transition-none"
        >
          <div className="flex items-center justify-between gap-2 min-w-0">
            <p className="truncate font-deadlock text-xs font-black uppercase tracking-wide text-[#f7e9d5] group-hover:text-[#97da79] transition-colors">
              {latestUpdate.title}
            </p>
            <span className="shrink-0 rounded-full border border-[#97da79]/35 bg-[#97da79]/15 px-2 py-0.5 font-mono text-[10px] font-bold leading-none text-[#97da79]">
              {formatShortDate(`${latestUpdate.date}T12:00:00Z`)}
            </span>
          </div>
          <p className="line-clamp-2 text-[11px] leading-snug text-neutral-300">
            {latestUpdate.description}
          </p>
        </Link>
      )}
    </div>
  );
}
