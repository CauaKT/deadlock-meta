"use client";

import { useState, useEffect, useRef } from "react";
import type { MouseEvent } from "react";
import Link from "next/link";
import { DATA_SOURCES_CONFIG } from "./DataSourcesShared";

export interface SourceEndpoint {
  title: string;
  url: string;
  useCase: string;
  cache: string;
}

export interface SourceGroup {
  id: string;
  name: string;
  domain: string;
  description: string;
  endpoints: SourceEndpoint[];
}

const GROUPS: SourceGroup[] = [
  {
    id: "deadlock-api",
    name: "Deadlock API (Comunitária)",
    domain: "api.deadlock-api.com",
    description: "API pública comunitária que fornece métricas agregadas de partidas e assets brutos.",
    endpoints: [
      {
        title: "Analytics & Matchups",
        url: "https://api.deadlock-api.com/v1/analytics/*",
        useCase: "Win rate, pick rate e impacto de patches por patente.",
        cache: DATA_SOURCES_CONFIG.cache.analytics,
      },
      {
        title: "Game Assets",
        url: "https://api.deadlock-api.com/v1/assets/*",
        useCase: "Nomes em pt-BR, atributos base, ícones e catálogo da loja.",
        cache: DATA_SOURCES_CONFIG.cache.assets,
      },
    ],
  },
  {
    id: "deadlock-wiki",
    name: "Deadlock Wiki",
    domain: "deadlock.wiki",
    description: "Extração dinâmica de cores oficiais e artes em alta resolução.",
    endpoints: [
      {
        title: "Hero Themes (CSS)",
        url: "https://deadlock.wiki/api.php?action=parse&page=Template:Infobox_hero/themes.css",
        useCase: "Extração dinâmica das variáveis de cores oficiais.",
        cache: DATA_SOURCES_CONFIG.cache.wiki,
      },
    ],
  },
  {
    id: "steam-api",
    name: "Steam News API",
    domain: "api.steampowered.com",
    description: "Fonte oficial da Valve para anúncios e notas de atualização.",
    endpoints: [
      {
        title: "Patch Notes",
        url: "https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=1422450",
        useCase: "Texto bruto das atualizações para processamento e tradução.",
        cache: DATA_SOURCES_CONFIG.cache.steamNews,
      },
    ],
  },
  {
    id: "lockpro-api",
    name: "LockPro API",
    domain: "deadlock-meta-api",
    description: "Camada de normalização e persistência de dados do próprio projeto.",
    endpoints: [
      {
        title: "Cache Normalizado",
        url: "/external-data/status, /external-data/player/:id/summary, /external-data/leaderboard/:region",
        useCase: "Normaliza esquemas externos e garante persistência em banco.",
        cache: `${DATA_SOURCES_CONFIG.cache.player} / ${DATA_SOURCES_CONFIG.cache.leaderboard}`,
      },
      {
        title: "Comunidade e Usuários",
        url: "/auth/me, /profiles/by-handle/:handle, /tier-lists, /builds, /feed, /friends, /lfg, /tournaments",
        useCase: "Gestão de contas, conteúdo da comunidade e interações sociais.",
        cache: "Direto no Banco (Neon)",
      },
    ],
  },
  {
    id: "ai-translation",
    name: "IA & Tradução (OpenAI/Gemini)",
    domain: "External LLM",
    description: "Modelos de linguagem usados para tradução técnica e classificação de dados.",
    endpoints: [
      {
        title: "LLM Chat Completions",
        url: "api.openai.com, generativelanguage.googleapis.com",
        useCase: "Tradução automática de patch notes para Português.",
        cache: DATA_SOURCES_CONFIG.cache.translation,
      },
    ],
  },
];


export default function SourcesAccordion() {
  const [openMap, setOpenMap] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(GROUPS.map((g) => [g.id, false]))
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedKey(null), 1800);
    } catch {}
  };

  return (
    <div className="space-y-3">
      {GROUPS.map((group) => {
        const isOpen = openMap[group.id] ?? false;
        const panelId = `panel-${group.id}`;

        return (
          <div key={group.id} className="bg-[#0a0a0a] border border-white/8 rounded-[4px] overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenMap((p) => ({ ...p, [group.id]: !(p[group.id] ?? false) }))}
              aria-expanded={isOpen}
              aria-controls={panelId}
              className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="font-deadlock text-lg sm:text-xl font-black tracking-tight text-[#f7e9d5]">
                    {group.name}
                  </h3>
                  <span className="font-mono text-[10px] font-bold text-[#d95b2a] bg-[#d95b2a]/10 border border-[#d95b2a]/30 px-2 py-0.5 rounded-[4px]">
                    {group.domain}
                  </span>
                  <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-neutral-400 bg-[#141414] border border-white/8 px-2 py-0.5 rounded-[4px]">
                    {group.endpoints.length} {group.endpoints.length === 1 ? "endpoint" : "endpoints"}
                  </span>
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed max-w-2xl">
                  {group.description}
                </p>
              </div>
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border bg-[#070707] transition-all duration-200 motion-reduce:transition-none ${
                  isOpen
                    ? "rotate-180 border-[#d95b2a]/60 text-[#d95b2a]"
                    : "border-white/10 text-neutral-400"
                }`}
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </button>

            <div
              id={panelId}
              role="region"
              aria-hidden={!isOpen}
              className={`grid transition-[grid-template-rows,visibility] duration-200 ease-in-out motion-reduce:transition-none ${
                isOpen ? "grid-rows-[1fr] visible" : "grid-rows-[0fr] invisible"
              }`}
            >
              <div className="overflow-hidden bg-[#070707] border-t border-white/8">
                <div className="divide-y divide-white/8 p-5 sm:p-6 space-y-4">
                  {group.endpoints.map((ep, i) => {
                    const epKey = `${group.id}-${i}`;
                    const isCopied = copiedKey === epKey;
                    return (
                      <div key={epKey} className={`space-y-2 ${i > 0 ? "pt-4" : ""}`}>
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
                          <h4 className="font-deadlock text-sm font-bold text-[#f7e9d5]">
                            {ep.title}
                          </h4>
                          <span className="font-mono text-[10px] font-bold text-[#d95b2a] bg-[#d95b2a]/10 border border-[#d95b2a]/25 px-2 py-0.5 rounded-[4px] w-fit">
                            {ep.cache}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 bg-[#0a0a0a] border border-white/8 rounded-[4px] px-3 py-2">
                          <p className="font-mono text-[11px] text-neutral-300 break-all select-all min-w-0">
                            {ep.url}
                          </p>
                          <button
                            type="button"
                            onClick={() => void handleCopy(epKey, ep.url)}
                            aria-label={`Copiar link de ${ep.title}`}
                            className={`shrink-0 inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                              isCopied
                                ? "border-[#d95b2a]/60 bg-[#d95b2a]/15 text-[#f7e9d5]"
                                : "border-white/10 bg-[#111] text-neutral-400 hover:border-[#d95b2a]/40 hover:text-[#f7e9d5]"
                            }`}
                          >
                            {isCopied ? (
                              <svg viewBox="0 0 24 24" className="w-3 h-3 text-[#d95b2a]" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <polyline points="20 6 9 17 4 12" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            ) : (
                              <svg viewBox="0 0 24 24" className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2">
                                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                              </svg>
                            )}
                            <span>{isCopied ? "Copiado!" : "Copiar"}</span>
                          </button>
                        </div>

                        <p className="text-xs text-neutral-400 leading-relaxed">
                          <strong className="text-neutral-300">O que alimenta:</strong> {ep.useCase}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}


const KNOWN_ROUTES: Record<string, string> = {
  "/": "a Tier List",
  "/heroes": "Heróis",
  "/items": "Itens",
  "/patches": "Patch Tracker",
  "/builds": "Builds",
  "/calculator": "Calculadora",
  "/tier-maker": "o TierMaker",
  "/feed": "o Feed",
  "/profile": "o Perfil",
};

export function BackButton() {
  const [targetLabel, setTargetLabel] = useState("a Tier List");
  const [targetHref, setTargetHref] = useState("/");

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const last = sessionStorage.getItem("lockpro_last_path");
        if (last) {
          const cleanPath = last.split("?")[0];
          let label = KNOWN_ROUTES[cleanPath];
          if (!label && cleanPath.startsWith("/heroes/")) label = "o Herói";
          if (label) {
            setTargetLabel(label);
            setTargetHref(last);
          }
        }
      } catch {}
    });
    return () => { cancelled = true; };
  }, []);

  const handleClick = (e: MouseEvent) => {
    if (window.history.length > 1) {
      e.preventDefault();
      window.history.back();
    }
  };

  return (
    <Link
      href={targetHref}
      onClick={handleClick}
      className="group inline-flex items-center gap-1.5 font-deadlock text-[10px] font-black uppercase tracking-wider text-[#d95b2a] hover:text-[#f7e9d5] transition-colors mb-2"
    >
      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0 transition-transform duration-200 group-hover:-translate-x-1" fill="none" stroke="currentColor" strokeWidth="3">
        <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>Voltar para {targetLabel}</span>
    </Link>
  );
}
