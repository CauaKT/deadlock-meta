"use client";

import { useState, useEffect } from "react";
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
        url: "/ISteamNews/GetNewsForApp/v2/?appid=1422450",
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
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({ "deadlock-api": true });

  return (
    <div className="space-y-3">
      {GROUPS.map((group) => {
        const isOpen = openMap[group.id] ?? false;
        const panelId = `panel-${group.id}`;
        
        return (
          <div key={group.id} className="bg-[#0a0a0a] border border-white/8 rounded-[4px] overflow-hidden">
            <button
              onClick={() => setOpenMap(p => ({ ...p, [group.id]: !p[group.id] }))}
              aria-expanded={isOpen}
              aria-controls={panelId}
              className="w-full p-4 flex items-center justify-between text-left hover:bg-white/[0.02] transition-colors"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-deadlock text-sm font-black uppercase tracking-wider text-[#f7e9d5]">
                    {group.name}
                  </h3>
                  <span className="font-mono text-[9px] text-neutral-500">{group.domain}</span>
                </div>
                <p className="text-[10px] text-neutral-500">{group.description}</p>
              </div>
              <div className={`w-4 h-4 text-neutral-600 transition-transform ${isOpen ? "rotate-180 text-[#d95b2a]" : ""}`}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M6 9l6 6 6-6" /></svg>
              </div>
            </button>
            
            <div 
              id={panelId}
              role="region"
              aria-hidden={!isOpen}
              className={`grid transition-[grid-template-rows,visibility] duration-200 ease-in-out motion-reduce:transition-none ${isOpen ? "grid-rows-[1fr] visible" : "grid-rows-[0fr] invisible"}`}
            >
              <div className="overflow-hidden bg-[#070707] border-t border-white/5">
                <div className="p-4 space-y-4">
                  {group.endpoints.map((ep, i) => (
                    <div key={i} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-deadlock text-[10px] font-black uppercase text-[#f7e9d5]">{ep.title}</h4>
                        <span className="font-mono text-[9px] text-[#d95b2a] font-bold">{ep.cache}</span>
                      </div>
                      <p className="font-mono text-[9px] text-neutral-600 truncate select-all">{ep.url}</p>
                      <p className="text-[10px] text-neutral-500 italic leading-tight">Uso: {ep.useCase}</p>
                    </div>
                  ))}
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
