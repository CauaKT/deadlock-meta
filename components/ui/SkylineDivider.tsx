import type { CSSProperties } from "react";

const CITYSCAPE_MASK_URL =
  "https://assets-bucket.deadlock-api.com/assets-api-res/images/main_menu/graphic_cityscape.webp";
const GRAIN_TEXTURE_URL =
  "https://assets-bucket.deadlock-api.com/assets-api-res/images/hud/core/healthbar_fill_texture.webp";

interface SkylineDividerProps {
  color?: string;
  className?: string;
  grain?: boolean;
}

export function SkylineDivider({
  color = "currentColor",
  className = "",
  grain = true,
}: SkylineDividerProps) {
  const baseMaskStyle: CSSProperties = {
    backgroundColor: color,
    maskImage: `url("${CITYSCAPE_MASK_URL}")`,
    WebkitMaskImage: `url("${CITYSCAPE_MASK_URL}")`,
    maskRepeat: "repeat-x",
    WebkitMaskRepeat: "repeat-x",
  };

  return (
    <div
      aria-hidden="true"
      className={`relative w-full overflow-hidden ${className}`}
      style={{ width: "100%", height: "clamp(64px, 9vw, 140px)" }}
    >
      <div
        className="absolute inset-0"
        style={{
          ...baseMaskStyle,
          opacity: 0.45,
          transform: "translateY(10px) scaleX(-1)",
          maskSize: "auto 80%",
          WebkitMaskSize: "auto 80%",
          maskPosition: "calc(50% + 180px) bottom",
          WebkitMaskPosition: "calc(50% + 180px) bottom",
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          ...baseMaskStyle,
          maskSize: "auto 100%",
          WebkitMaskSize: "auto 100%",
          maskPosition: "center bottom",
          WebkitMaskPosition: "center bottom",
          ...(grain
            ? {
                backgroundImage: `url("${GRAIN_TEXTURE_URL}")`,
                backgroundBlendMode: "multiply",
              }
            : {}),
        }}
      />
    </div>
  );
}


