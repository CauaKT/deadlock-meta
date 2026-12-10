"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { searchCommunityProfiles } from "@/lib/backend/client";
import type { CommunityProfileItem } from "@/lib/backend/types";

export interface SearchHeroItem {
  id: number;
  name: string;
  image: string | null;
}

export interface SearchShopItem {
  className: string;
  name: string;
  image: string | null;
  slot: "weapon" | "vitality" | "spirit";
  cost: number;
}

export type ResultEntry =
  | { kind: "playerId"; href: string; id: string }
  | { kind: "matchId"; href: string; id: string }
  | { kind: "hero"; href: string; data: SearchHeroItem }
  | { kind: "item"; href: string; data: SearchShopItem }
  | { kind: "user"; href: string; data: CommunityProfileItem };

function normalize(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

interface UseGlobalSearchOptions {
  enabled?: boolean;
  onSelectResult?: () => void;
}

export function useGlobalSearch({
  enabled = true,
  onSelectResult,
}: UseGlobalSearchOptions = {}) {
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [catalog, setCatalog] = useState<{
    heroes: SearchHeroItem[];
    items: SearchShopItem[];
  } | null>(null);
  const catalogFetchingRef = useRef(false);
  const catalogLoading = enabled && catalog === null;

  const [users, setUsers] = useState<CommunityProfileItem[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [steamError, setSteamError] = useState<string | null>(null);
  const [steamResolving, setSteamResolving] = useState(false);

  const [prevEnabled, setPrevEnabled] = useState(enabled);
  if (enabled !== prevEnabled) {
    setPrevEnabled(enabled);
    if (!enabled) {
      setQuery("");
      setUsers([]);
      setUsersLoading(false);
      setActiveIndex(0);
      setSteamError(null);
      setSteamResolving(false);
    }
  }

  const [prevQuery, setPrevQuery] = useState(query);
  if (query !== prevQuery) {
    setPrevQuery(query);
    setActiveIndex(0);
    const clean = query.trim().replace(/^@+/, "");
    if (clean.length < 2) {
      setUsers([]);
      setUsersLoading(false);
    } else {
      setUsersLoading(true);
    }
  }

  // Carregar catálogo
  useEffect(() => {
    if (!enabled) return;

    if (catalog === null && !catalogFetchingRef.current) {
      catalogFetchingRef.current = true;
      fetch("/api/search-catalog")
        .then((res) => (res.ok ? res.json() : { heroes: [], items: [] }))
        .then((data) => {
          setCatalog({
            heroes: Array.isArray(data.heroes) ? data.heroes : [],
            items: Array.isArray(data.items) ? data.items : [],
          });
        })
        .catch(() => setCatalog({ heroes: [], items: [] }))
        .finally(() => {
          catalogFetchingRef.current = false;
        });
    }
  }, [enabled, catalog]);

  // Busca de usuários na API com debounce
  useEffect(() => {
    if (!enabled) return;
    const clean = query.trim().replace(/^@+/, "");
    if (clean.length < 2) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const list = await searchCommunityProfiles({ search: clean, limit: 5 });
        if (!cancelled) {
          setUsers(list.filter((u) => Boolean(u.handle)));
        }
      } catch {
        if (!cancelled) setUsers([]);
      } finally {
        if (!cancelled) setUsersLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [enabled, query]);

  const { directEntries, matchedHeroes, matchedItems, matchedUsers, flatResults } = useMemo(() => {
    const q = normalize(query.replace(/^@+/, ""));
    const isHandleOnly = query.trim().startsWith("@");

    const hList =
      !q || isHandleOnly || !catalog
        ? []
        : catalog.heroes
            .filter((h) => normalize(h.name).includes(q))
            .slice(0, 5);

    const iList =
      !q || isHandleOnly || !catalog
        ? []
        : catalog.items
            .filter((item) => normalize(item.name).includes(q))
            .slice(0, 5);

    const rawTrimmed = query.trim().replace(/^@+/, "");
    const numericId = /^\d{5,20}$/.test(rawTrimmed) ? rawTrimmed : null;
    const isSteamUrl =
      /steamcommunity\.com\/(id|profiles)\//i.test(rawTrimmed) ||
      /s\.team\/p\//i.test(rawTrimmed);

    const direct = isSteamUrl
      ? [
          {
            label: "Abrir Perfil Steam",
            href: `steam-url:${rawTrimmed}`,
            tag: "Steam URL" as const,
          },
        ]
      : numericId
        ? [
            {
              label: `Ver Jogador #${numericId}`,
              href: `/player/${numericId}`,
              tag: "Steam ID" as const,
            },
            {
              label: `Ver Partida #${numericId}`,
              href: `/matches/${numericId}`,
              tag: "Match ID" as const,
            },
          ]
        : [];

    const uList = users.filter((u) => Boolean(u.handle));

    const flat: ResultEntry[] = [
      ...(isSteamUrl
        ? [{ kind: "playerId" as const, href: `steam-url:${rawTrimmed}`, id: rawTrimmed }]
        : []),
      ...(numericId
        ? [
            { kind: "playerId" as const, href: `/player/${numericId}`, id: numericId },
            { kind: "matchId" as const, href: `/matches/${numericId}`, id: numericId },
          ]
        : []),
      ...hList.map((data): ResultEntry => ({
        kind: "hero",
        href: `/heroes/${data.id}`,
        data,
      })),
      ...iList.map((data): ResultEntry => ({
        kind: "item",
        href: `/items/${data.className}`,
        data,
      })),
      ...uList.map((data): ResultEntry => ({
        kind: "user",
        href: `/profile/${data.handle}`,
        data,
      })),
    ];

    return {
      directEntries: direct,
      matchedHeroes: hList,
      matchedItems: iList,
      matchedUsers: uList,
      flatResults: flat,
    };
  }, [query, catalog, users]);

  const [prevResultsLen, setPrevResultsLen] = useState(flatResults.length);
  if (flatResults.length !== prevResultsLen) {
    setPrevResultsLen(flatResults.length);
    setActiveIndex(0);
  }

  const navigateTo = async (href: string) => {
    setSteamError(null);
    if (href.startsWith("steam-url:")) {
      const rawUrl = href.slice("steam-url:".length);
      setSteamResolving(true);
      try {
        const res = await fetch(`/api/resolve-steam?q=${encodeURIComponent(rawUrl)}`);
        const data = (await res.json().catch(() => null)) as { steamId?: string; error?: string } | null;
        if (res.ok && data?.steamId) {
          onSelectResult?.();
          router.push(`/player/${data.steamId}`);
        } else {
          setSteamError(data?.error || "Não foi possível resolver o link da Steam.");
        }
      } catch {
        setSteamError("Erro de conexão ao consultar a Steam.");
      } finally {
        setSteamResolving(false);
      }
      return;
    }
    onSelectResult?.();
    router.push(href);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (flatResults.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatResults.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + flatResults.length) % flatResults.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = flatResults[activeIndex];
      if (target) navigateTo(target.href);
    }
  };

  return {
    query,
    setQuery,
    catalog,
    catalogLoading,
    users,
    usersLoading,
    activeIndex,
    setActiveIndex,
    steamError,
    steamResolving,
    directEntries,
    matchedHeroes,
    matchedItems,
    matchedUsers,
    flatResults,
    navigateTo,
    handleInputKeyDown,
  };
}

