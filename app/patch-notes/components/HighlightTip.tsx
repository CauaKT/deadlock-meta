"use client";

import { type CSSProperties, type ReactNode, useState } from "react";
import { type ImpactCounters, type HighlightPreview, WIKI_BADGE_META } from "../patchShared";
import { PATCH_TEXTURES, getPatchStatIcon } from "@/lib/data/config";
import { renderFormattedLine } from "./patchRender";

export function HighlightTip({
  title,
  titleClass = "",
  titleStyle,
  subtitle,
  thumb,
  accent,
  counters,
  previews,
}: {
  title: string;
  titleClass?: string;
  titleStyle?: CSSProperties;
  subtitle?: string;
  thumb: string | null;
  accent: string;
  counters: ImpactCounters;
  previews: HighlightPreview[];
}) {
  const total = counters.buffs + counters.nerfs + counters.adjs + counters.fixes;
  const hidden = total - previews.length;

  return (
    <div
      className="lp-tip-open pointer-events-none absolute bottom-full left-1/2 isolate z-30 mb-2 w-80 overflow-hidden rounded-[6px] border border-white/15 bg-[#0d0d0d] text-left shadow-[0_18px_40px_rgba(0,0,0,0.7)]"
      style={
        {
          borderTopColor: accent,
          borderLeftColor: accent,
          borderRightColor: accent,
          borderTopWidth: "2px",
          borderLeftWidth: "2px",
          borderRightWidth: "2px",
        } as CSSProperties
      }
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-15"
        style={{
          backgroundImage: `url(${PATCH_TEXTURES.cardBacker})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      {subtitle && (
        <div className="flex items-center gap-2.5 border-b border-white/10 px-3 py-2.5">
          {thumb && (
            <img
              src={thumb}
              alt=""
              className="h-9 w-9 shrink-0 rounded-[4px] border object-cover object-top"
              style={{ borderColor: accent }}
            />
          )}
          <div className="min-w-0 flex-1">
            <p
              className={`truncate font-deadlock text-sm font-black leading-tight ${titleClass}`}
              style={titleStyle}
            >
              {title}
            </p>
            <p className="truncate text-[10px] font-medium text-neutral-400">{subtitle}</p>
          </div>
        </div>
      )}

      <ul className="space-y-3 px-3.5 py-3">
        {previews.map((p, i) => (
          <li
            key={i}
            className="flex items-start gap-2.5 text-xs leading-snug text-neutral-200"
          >
            {(() => {
              const icon = p.ability?.image ?? getPatchStatIcon(p.text);
              if (!icon) return null;
              const prev = previews[i - 1];
              if (p.ability?.image && prev?.ability?.image === p.ability.image) {
                return <div aria-hidden className="h-0 w-10 shrink-0" />;
              }
              return (
                <img
                  src={icon}
                  alt=""
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                  className={
                    p.ability?.image
                      ? "h-10 w-10 shrink-0 rounded-[4px] border border-white/25 bg-black/80 object-contain p-0.5 shadow-[0_2px_8px_rgba(0,0,0,0.6)]"
                      : "h-6 w-10 shrink-0 object-contain p-1"
                  }
                />
              );
            })()}
            <div
              className={`min-w-0 flex-1 line-clamp-3 border-l-2 pl-2.5 ${
                p.impact ? WIKI_BADGE_META[p.impact].ringClass : "border-white/15"
              }`}
            >
              {renderFormattedLine(p.text, "")}
            </div>
          </li>
        ))}
      </ul>

      {hidden > 0 && (
        <div className="flex items-center gap-3 border-t border-white/10 bg-black/50 px-4 py-3">
          <span
            className="rounded-[4px] border px-2 py-1 text-[11px] font-black leading-none"
            style={{ borderColor: accent, color: accent }}
          >
            +{hidden}
          </span>
          <span className="text-[11px] font-semibold uppercase leading-none tracking-[0.12em] text-neutral-400">
            {hidden === 1 ? "alteração" : "alterações"} no card
          </span>
        </div>
      )}
    </div>
  );
}

export function HighlightTileBox({
  style,
  tooltip,
  children,
}: {
  style?: CSSProperties;
  tooltip: ReactNode;
  children: ReactNode;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className="group relative w-full"
      style={style}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {children}
      {hovered && tooltip}
    </div>
  );
}
