import type { PatchHeroRef } from "../patchShared";
import type { PatchHeroAbilityRef, HeroAbilityFull } from "@/lib/deadlock";
import type { RefObject } from "react";
import { createPortal } from "react-dom";
import DeadlockLoadingLogo from "@/components/ui/DeadlockLoadingLogo";
import AbilityBar from "@/app/heroes/[id]/AbilityBar";

export function AbilityTooltip({
  hero,
  targetAbility,
  abilities,
  x,
  y,
  closing,
  tooltipRef,
}: {
  hero: PatchHeroRef;
  targetAbility: PatchHeroAbilityRef;
  abilities?: HeroAbilityFull[];
  x: number;
  y: number;
  closing: boolean;
  tooltipRef: RefObject<HTMLDivElement | null>;
}) {
  const vW = typeof window !== "undefined" ? window.innerWidth : 1920;
  const vH = typeof window !== "undefined" ? window.innerHeight : 1080;
  const tipWidth = Math.min(544, Math.max(280, vW - 24));

  let posX = x - tipWidth / 2;
  if (posX + tipWidth > vW - 12) posX = vW - tipWidth - 12;
  if (posX < 12) posX = 12;

  // Ancorado pela base acima do gatilho para expandir sempre para cima
  const bottom = Math.max(12, vH - y + 8);
  const maxHeight = Math.max(180, y - 20);
  const animClass = closing ? "lp-ability-tip-exit" : "lp-ability-tip-enter";
  const heroColor = hero.rgb ? `rgb(${hero.rgb.join(", ")})` : "#f59e0b";

  if (!abilities) {
    return createPortal(
      <div
        ref={tooltipRef}
        className="fixed z-[100] pointer-events-auto px-3"
        style={{
          left: posX,
          bottom,
          width: tipWidth,
        }}
      >
        <div
          key={`loading-${hero.id}-${targetAbility.nameEn}`}
          className={`${animClass} dl-panel dl-noise flex flex-col items-center justify-center gap-4 rounded-[3px] border-2 bg-[#0a0a0a] p-12 shadow-2xl`}
          style={{ borderColor: `color-mix(in srgb, ${heroColor} 40%, #222222)` }}
        >
          <DeadlockLoadingLogo size="sm" />
          <p className="font-deadlock text-xs font-black uppercase tracking-[0.2em] text-amber-500/80">
            Carregando Habilidades...
          </p>
        </div>
      </div>,
      document.body
    );
  }

  const matched = abilities.find(
    (a) =>
      a.name.toLowerCase() === targetAbility.namePt.toLowerCase() ||
      a.name.toLowerCase() === targetAbility.nameEn.toLowerCase()
  );
  const slot = matched?.slot ?? 1;

  return createPortal(
    <div
      ref={tooltipRef}
      className="fixed z-[100] pointer-events-auto"
      style={{
        left: posX,
        bottom,
        width: tipWidth,
      }}
    >
      <div
        key={`${hero.id}-${targetAbility.nameEn}`}
        className={`${animClass} lp-scroll overflow-y-auto px-3`}
        style={{ maxHeight }}
      >
        <AbilityBar
          abilities={abilities}
          initialSlot={slot}
          hideSelector
          accent={heroColor}
        />
      </div>
    </div>,
    document.body
  );
}
