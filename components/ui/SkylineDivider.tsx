import type { CSSProperties } from "react";

const CITYSCAPE_MASK_URL =
  "https://assets-bucket.deadlock-api.com/assets-api-res/images/main_menu/graphic_cityscape.webp";

interface SkylineDividerProps {
  className?: string;
}

export function SkylineDivider({ className = "" }: SkylineDividerProps) {
  const positionClass = /\b(absolute|fixed|sticky|relative)\b/.test(className) ? "" : "relative";
  const maskStyle: CSSProperties = {
    backgroundImage:
      "linear-gradient(to bottom, color-mix(in srgb, var(--lane, #60cde3) var(--skyline-tint, 14%), var(--skyline-top, #191919)) 0%, var(--skyline-base, #151515) 100%)",
    maskImage: `url("${CITYSCAPE_MASK_URL}")`,
    WebkitMaskImage: `url("${CITYSCAPE_MASK_URL}")`,
    maskRepeat: "repeat-x",
    WebkitMaskRepeat: "repeat-x",
    maskSize: "auto 100%",
    WebkitMaskSize: "auto 100%",
    maskPosition: "center bottom",
    WebkitMaskPosition: "center bottom",
  };

  return (
    <div
      aria-hidden="true"
      className={`${positionClass} w-full h-[var(--skyline-h,165px)] overflow-hidden pointer-events-none select-none ${className}`.trim()}
      style={maskStyle}
    />
  );
}




