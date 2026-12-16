import type { CSSProperties } from "react";
import type { SiteUpdate } from "@/lib/data/site-updates";
import { formatFullDate } from "@/app/patch-notes/patchText";

const ACCENT = "#97da79";

export function SiteUpdateCard({ update }: { update: SiteUpdate }) {
  const fullDate = formatFullDate(`${update.date}T12:00:00Z`);

  return (
    <section
      id={update.id}
      style={
        {
          borderColor: `color-mix(in srgb, ${ACCENT} 40%, #222222)`,
          backgroundColor: `color-mix(in srgb, ${ACCENT} 8%, #070707)`,
        } as CSSProperties
      }
      className="dl-noise dl-halftone scroll-mt-[calc(var(--topbar-h)+1.5rem)] relative isolate flex flex-col overflow-hidden rounded-[3px_8px_3px_6px] border-2 shadow-[6px_6px_0_rgba(0,0,0,0.25)] sm:shadow-[12px_12px_0_rgba(0,0,0,0.25)]"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px z-[2]"
        style={{
          background: `linear-gradient(90deg, ${ACCENT} 0%, rgba(255,255,255,0.2) 40%, transparent 80%)`,
        }}
      />

      <div
        className="relative z-[2] flex min-h-[52px] flex-wrap items-center justify-between gap-3 border-b px-5 py-3"
        style={{
          borderBottomColor: `color-mix(in srgb, ${ACCENT} 30%, rgba(255,255,255,0.08))`,
          background: `linear-gradient(135deg, color-mix(in srgb, ${ACCENT} 14%, #111111), #0a0a0a 75%)`,
        }}
      >
        <div className="flex flex-1 items-center gap-3 min-w-0">
          <span
            aria-hidden
            className="h-3.5 w-1 shrink-0 rounded-full shadow-[0_0_8px_currentColor]"
            style={{ backgroundColor: ACCENT, color: ACCENT }}
          />
          <h2 className="font-deadlock text-lg sm:text-xl font-black uppercase tracking-tight text-[#f7e9d5] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
            {update.title}
          </h2>
        </div>

        <div className="inline-flex items-center gap-1.5 shrink-0 font-mono text-xs text-[#f4efe6] bg-[#151515] border border-[#333333] px-3 py-1 rounded-none shadow-[4px_4px_0_rgba(0,0,0,0.35)]">
          <svg aria-hidden viewBox="0 0 16 16" className="h-3 w-3 text-[#97da79]" fill="currentColor">
            <path d="M4 1.75C4 .995 4.595.4 5.35.4h5.3c.755 0 1.35.595 1.35 1.35v.65h1.25c.966 0 1.75.784 1.75 1.75v8.5a1.75 1.75 0 0 1-1.75 1.75H2.75A1.75 1.75 0 0 1 1 12.65v-8.5C1 3.184 1.784 2.4 2.75 2.4H4v-.65Zm1.5.65h5v-.65a.15.15 0 0 0-.15-.15h-4.7a.15.15 0 0 0-.15.15v.65ZM2.5 5.5v7.15c0 .138.112.25.25.25h10.5a.25.25 0 0 0 .25-.25V5.5H2.5Z" />
          </svg>
          <span>{fullDate}</span>
        </div>
      </div>

      <div className="relative p-4 sm:p-5">
        <div
          className="relative overflow-hidden rounded-[3px_7px_3px_5px] border p-4 sm:p-4.5 shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)] space-y-3"
          style={{
            borderColor: `color-mix(in srgb, ${ACCENT} 25%, rgba(255,255,255,0.08))`,
            borderLeftWidth: "3px",
            borderLeftColor: ACCENT,
            background: `linear-gradient(135deg, color-mix(in srgb, ${ACCENT} 10%, #111111), #0a0a0a 65%)`,
          }}
        >
          <p className="text-sm sm:text-[15px] leading-relaxed text-neutral-200/95">
            {update.description}
          </p>

          {update.items && update.items.length > 0 && (
            <ul className="space-y-2 pl-0.5 pt-1 border-t border-white/[0.08]">
              {update.items.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 text-sm leading-relaxed text-neutral-200/95"
                >
                  <span
                    aria-hidden
                    className="mt-[7px] h-2 w-2 shrink-0 rotate-45 rounded-[1px] border border-white/20"
                    style={{
                      backgroundColor: ACCENT,
                      boxShadow: `0 0 10px color-mix(in srgb, ${ACCENT} 65%, transparent)`,
                    }}
                  />
                  <span className="min-w-0 flex-1">{item}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
