import { MIN_HERO_MATCHES } from "@/lib/deadlock";

/**
 * Constantes e metadados centralizados para a página de Fontes de Dados.
 */
export const DATA_SOURCES_CONFIG = {
  minMatches: MIN_HERO_MATCHES,

  // TTLs reais de Cache e Revalidação
  // Origem: lib/data/config.ts (Front) e external-data.config.ts (Backend)
  cache: {
    assets: "24 horas (ISR)",
    analytics: "1 hora (ISR)",
    wiki: "24 horas (Server)",
    player: "15 min (DB)",
    leaderboard: "30 min (DB)",
    match: "24 horas (DB)",
    steamNews: "1 hora (ISR)",
    translation: "180 dias (DB)",
  },

  // Frequências de Automação e Renovação
  // Origem: .github/workflows do Backend (snapshot/warm) e TTL 24h sob demanda no Front (assets)
  automation: {
    leaderboardSnapshot: "Diária (07:00 UTC)",
    patchWarmup: "A cada 6 horas",
    assetsRefresh: "A cada 24 horas (TTL)",
  },
};

export interface ExternalStatusPayload {
  cacheBackend?: string;
  cachedEntries?: number;
  lastUpdatedAt?: string | null;
}

export interface InternalDataInfo {
  id: string;
  name: string;
  description: string;
  icon: string;
}

export const INTERNAL_DATA_MODELS: InternalDataInfo[] = [
  {
    id: "profiles",
    name: "Contas e Perfis",
    description: "Vínculo Steam, @handle único, bio e preferências visuais de conta.",
    icon: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
  },
  {
    id: "tier-lists",
    name: "Tier Lists e Rankings",
    description: "Criações da comunidade, comentários, curtidas e salvamentos.",
    icon: "M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12",
  },
  {
    id: "builds",
    name: "Builds de Itens",
    description: "Guias personalizados de itens e ordem de compra por herói.",
    icon: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4",
  },
  {
    id: "feed",
    name: "Feed e Comunidade",
    description: "Postagens sociais, interações, comentários e sistema de amizades.",
    icon: "M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z",
  },
  {
    id: "lfg",
    name: "Busca de Grupo (LFG)",
    description: "Anúncios temporários para encontrar parceiros por região e patente.",
    icon: "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z",
  },
  {
    id: "tournaments",
    name: "Torneios e Pick'em",
    description: "Cronogramas competitivos e sistema de palpites de partidas.",
    icon: "M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z",
  },
];
