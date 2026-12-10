"use client";

import type { CSSProperties, ReactNode } from "react";
import { SkylineDivider } from "@/components/ui/SkylineDivider";
import { SectionTitle } from "./SectionTitle";

interface Props {
  id: string;
  translatedTitle: string;
  color: string;
  index: number;
  isFirst: boolean;
  isLast: boolean;
  children: ReactNode;
}

export function PatchSectionGroup({
  id,
  translatedTitle,
  color,
  isFirst,
  isLast,
  children,
}: Props) {
  const groupStyle: CSSProperties = {
    "--lane": color,
    "--skyline-top": "#191919",
    "--skyline-base": "#151515",
    "--skyline-tint": "14%",
    marginTop: isFirst ? "-0.75rem" : "0",
    paddingTop: "var(--skyline-h, 165px)",
    paddingBottom: isLast ? "0" : "0.75rem",
    scrollMarginTop: "calc(var(--topbar-h) + 1.5rem)",
  } as CSSProperties;

  return (
    <section id={id} style={groupStyle} className="relative w-full">
      {/* 1. Camada Larga de Fundo (expandida de borda a borda da área de conteúdo) */}
      <div
        aria-hidden="true"
        className="absolute top-0 bottom-0 z-[1] pointer-events-none opacity-[var(--wide-ready,0)] transition-opacity duration-150"
        style={{
          left: "calc(-1 * var(--wide-offset, 0px))",
          width: "var(--wide-w, 100%)",
        }}
      >
        {/* Máscara vertical única englobando cidade e preenchimento contínuo */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            maskImage: "linear-gradient(to bottom, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 0) 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 0) 100%)",
          }}
        >
          {/* A. Silhueta do Prédio */}
          <SkylineDivider className="absolute top-0 inset-x-0 h-[var(--skyline-h,165px)] pointer-events-none" />

          {/* B. Preenchimento contínuo abaixo da silhueta (1px de overlap sem emenda) */}
          <div
            className="absolute inset-x-0 bottom-0 pointer-events-none"
            style={{
              top: "calc(var(--skyline-h, 165px) - 1px)",
              backgroundColor: "var(--skyline-base, #151515)",
            }}
          />
        </div>
      </div>

      {/* 2. Conteúdo Central do Grupo */}
      <div className="relative z-10">
        <SectionTitle title={translatedTitle} />
        <div className="space-y-5">{children}</div>
      </div>
    </section>
  );
}
