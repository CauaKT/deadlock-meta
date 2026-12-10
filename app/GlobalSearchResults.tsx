"use client";

/* eslint-disable @next/next/no-img-element */
import type { CommunityProfileItem } from "@/lib/backend/types";
import type { ResultEntry, SearchHeroItem, SearchShopItem } from "./useGlobalSearch";

export const SLOT_LABEL: Record<SearchShopItem["slot"], { label: string; color: string }> = {
  weapon: { label: "Arma", color: "text-amber-400 border-amber-500/30 bg-amber-500/10" },
  vitality: { label: "Vitalidade", color: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10" },
  spirit: { label: "Espírito", color: "text-purple-400 border-purple-500/30 bg-purple-500/10" },
};

export interface GlobalSearchResultsProps {
  query: string;
  catalogLoading: boolean;
  catalog: { heroes: SearchHeroItem[]; items: SearchShopItem[] } | null;
  flatResults: ResultEntry[];
  usersLoading: boolean;
  steamError: string | null;
  steamResolving: boolean;
  directEntries: { label: string; href: string; tag: "Steam URL" | "Steam ID" | "Match ID" }[];
  matchedHeroes: SearchHeroItem[];
  matchedItems: SearchShopItem[];
  matchedUsers: CommunityProfileItem[];
  users: CommunityProfileItem[];
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  navigateTo: (href: string) => void;
}

export default function GlobalSearchResults({
  query,
  catalogLoading,
  catalog,
  flatResults,
  usersLoading,
  steamError,
  steamResolving,
  directEntries,
  matchedHeroes,
  matchedItems,
  matchedUsers,
  users,
  activeIndex,
  setActiveIndex,
  navigateTo,
}: GlobalSearchResultsProps) {
  const hasQuery = query.trim().length > 0;
  const heroOffset = directEntries.length;
  const itemOffset = heroOffset + matchedHeroes.length;
  const userOffset = itemOffset + matchedItems.length;

  if (!hasQuery) {
    return (
      <div className="px-3 py-8 text-center space-y-1.5">
        <p className="font-deadlock text-xs font-black uppercase tracking-wider text-neutral-400">
          Busca Rápida
        </p>
        <p className="text-xs text-neutral-500">
          Digite o nome de um herói, item ou <span className="font-mono text-amber-400">@handle</span> de jogador.
        </p>
      </div>
    );
  }

  if (catalogLoading && !catalog) {
    return (
      <div className="px-3 py-8 text-center text-xs text-neutral-400">
        Carregando catálogo...
      </div>
    );
  }

  if (flatResults.length === 0 && !usersLoading) {
    return (
      <div className="px-3 py-8 text-center text-xs text-neutral-500">
        Nenhum resultado encontrado para &ldquo;{query.trim()}&rdquo;.
      </div>
    );
  }

  return (
    <div className="space-y-3 p-1">
      {steamError && (
        <p className="px-2.5 py-1 text-xs font-semibold text-rose-400">{steamError}</p>
      )}

      {directEntries.length > 0 && (
        <div className="space-y-1">
          <p className="px-2 text-[10px] font-black uppercase tracking-widest text-neutral-500">
            Tracker Direto
          </p>
          {directEntries.map((entry, i) => {
            const idx = i;
            const active = activeIndex === idx;
            const label =
              entry.tag === "Steam URL" && steamResolving
                ? "Resolvendo perfil Steam..."
                : entry.label;
            return (
              <button
                key={entry.href}
                type="button"
                onClick={() => navigateTo(entry.href)}
                onMouseEnter={() => setActiveIndex(idx)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer ${
                  active ? "bg-amber-500/15 text-amber-300" : "text-[#f4efe6] hover:bg-neutral-900"
                }`}
              >
                <span className="truncate font-mono text-xs font-bold">{label}</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                  {entry.tag}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {matchedHeroes.length > 0 && (
        <div className="space-y-1">
          <p className="px-2 text-[10px] font-black uppercase tracking-widest text-neutral-500">
            Heróis
          </p>
          {matchedHeroes.map((hero, i) => {
            const idx = heroOffset + i;
            const active = activeIndex === idx;
            return (
              <button
                key={`hero-${hero.id}`}
                type="button"
                onClick={() => navigateTo(`/heroes/${hero.id}`)}
                onMouseEnter={() => setActiveIndex(idx)}
                className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer ${
                  active
                    ? "bg-amber-500/15 text-amber-300"
                    : "text-[#f4efe6] hover:bg-neutral-900"
                }`}
              >
                {hero.image ? (
                  <img
                    src={hero.image}
                    alt=""
                    className="h-7 w-7 shrink-0 rounded-md object-cover border border-neutral-700"
                  />
                ) : (
                  <span className="h-7 w-7 shrink-0 rounded-md bg-neutral-800 border border-neutral-700" />
                )}
                <span className="flex-1 truncate text-sm font-semibold">{hero.name}</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                  Herói
                </span>
              </button>
            );
          })}
        </div>
      )}

      {matchedItems.length > 0 && (
        <div className="space-y-1">
          <p className="px-2 text-[10px] font-black uppercase tracking-widest text-neutral-500">
            Itens
          </p>
          {matchedItems.map((item, i) => {
            const idx = itemOffset + i;
            const active = activeIndex === idx;
            const slotMeta = SLOT_LABEL[item.slot];
            return (
              <button
                key={`item-${item.className}`}
                type="button"
                onClick={() => navigateTo(`/items/${item.className}`)}
                onMouseEnter={() => setActiveIndex(idx)}
                className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer ${
                  active
                    ? "bg-amber-500/15 text-amber-300"
                    : "text-[#f4efe6] hover:bg-neutral-900"
                }`}
              >
                {item.image ? (
                  <img
                    src={item.image}
                    alt=""
                    className="h-7 w-7 shrink-0 rounded-md object-cover border border-neutral-700 bg-neutral-900"
                  />
                ) : (
                  <span className="h-7 w-7 shrink-0 rounded-md bg-neutral-800 border border-neutral-700" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-semibold">{item.name}</p>
                </div>
                <span className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-bold ${slotMeta.color}`}>
                  {slotMeta.label}
                </span>
                <span className="shrink-0 font-mono text-[11px] text-neutral-400">
                  {item.cost}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {(users.length > 0 || usersLoading) && (
        <div className="space-y-1">
          <p className="px-2 text-[10px] font-black uppercase tracking-widest text-neutral-500">
            Jogadores
          </p>
          {usersLoading && users.length === 0 ? (
            <p className="px-2.5 py-2 text-xs text-neutral-500">Buscando usuários...</p>
          ) : (
            matchedUsers.map((u, i) => {
              const idx = userOffset + i;
              const active = activeIndex === idx;
              return (
                <button
                  key={`user-${u.id}`}
                  type="button"
                  onClick={() => navigateTo(`/profile/${u.handle}`)}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer ${
                    active
                      ? "bg-amber-500/15 text-amber-300"
                      : "text-[#f4efe6] hover:bg-neutral-900"
                  }`}
                >
                  {u.avatar_url ? (
                    <img
                      src={u.avatar_url}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-7 w-7 shrink-0 rounded-full object-cover border border-neutral-700"
                    />
                  ) : (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutral-800 text-xs font-bold text-neutral-300 border border-neutral-700">
                      {(u.username || u.handle || "?").charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {u.username || `@${u.handle}`}
                    </p>
                    <p className="truncate font-mono text-[11px] text-neutral-400">
                      @{u.handle}
                    </p>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                    Perfil
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

