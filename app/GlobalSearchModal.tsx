"use client";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useGlobalSearch } from "./useGlobalSearch";
import GlobalSearchResults from "./GlobalSearchResults";

const emptySubscribe = () => () => {};

export default function GlobalSearchModal({
  open,
  onOpenChangeAction: onOpenChange,
}: {
  open: boolean;
  onOpenChangeAction: (next: boolean) => void;
}) {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const inputRef = useRef<HTMLInputElement>(null);

  const search = useGlobalSearch({
    enabled: open,
    onSelectResult: () => onOpenChange(false),
  });

  // Fechar com Esc enquanto aberto
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  // Focar input na primeira abertura
  useEffect(() => {
    if (!open) return;
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 20);
    return () => clearTimeout(focusTimer);
  }, [open]);

  if (!open || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-16 sm:pt-24">
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-xs"
        onClick={() => onOpenChange(false)}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Busca global"
        className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-neutral-800 bg-[#0d0d0d] shadow-[0_24px_60px_rgba(0,0,0,0.95)]"
      >
        {/* Campo de busca */}
        <div className="flex items-center gap-3 border-b border-neutral-800/90 px-4 py-3.5">
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="h-4 w-4 shrink-0 text-amber-400"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={search.query}
            onChange={(e) => search.setQuery(e.target.value)}
            onKeyDown={search.handleInputKeyDown}
            placeholder="Buscar heróis, itens, @handle, Steam ID ou Match ID..."
            className="w-full bg-transparent text-sm text-[#f4efe6] placeholder:text-neutral-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="shrink-0 rounded border border-neutral-700 bg-neutral-900 px-1.5 py-0.5 font-mono text-[10px] text-neutral-400 hover:text-white cursor-pointer"
          >
            ESC
          </button>
        </div>

        {/* Resultados */}
        <div className="max-h-[60vh] overflow-y-auto p-2 lp-scroll">
          <GlobalSearchResults {...search} />
        </div>
      </div>
    </div>,
    document.body,
  );
}
