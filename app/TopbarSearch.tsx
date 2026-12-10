"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { usePathname } from "next/navigation";
import { useGlobalSearch } from "./useGlobalSearch";
import GlobalSearchResults from "./GlobalSearchResults";

interface TopbarSearchProps {
  inputRef: RefObject<HTMLInputElement | null>;
}

export default function TopbarSearch({ inputRef }: TopbarSearchProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  const search = useGlobalSearch({
    enabled: true,
    onSelectResult: () => setIsOpen(false),
  });

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      setIsOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (!isOpen) {
      setIsOpen(true);
    }
    search.handleInputKeyDown(e);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        role="combobox"
        aria-expanded={isOpen}
        aria-controls="topbar-search-dropdown"
        aria-haspopup="listbox"
        className="flex w-full items-center justify-between gap-2.5 rounded-[5px] border border-neutral-800/90 bg-neutral-900/70 px-3 py-1.5 text-xs text-neutral-400 transition-colors focus-within:border-amber-500/50 focus-within:text-[#f4efe6]"
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="h-3.5 w-3.5 shrink-0 text-amber-400"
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
            onChange={(e) => {
              search.setQuery(e.target.value);
              if (!isOpen) setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder="Buscar heróis, itens, @jogadores, IDs..."
            className="w-full min-w-0 bg-transparent text-xs text-[#f4efe6] placeholder:text-neutral-400 focus:outline-none"
          />
        </span>
        <kbd className="shrink-0 select-none rounded border border-neutral-700 bg-neutral-950 px-1.5 py-0.5 font-mono text-[10px] text-neutral-400">
          Ctrl K
        </kbd>
      </div>

      {isOpen && (
        <div className="absolute left-0 top-full mt-2 z-40 min-w-full w-max max-w-[min(36rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-neutral-800 bg-[#0d0d0d] shadow-[0_24px_60px_rgba(0,0,0,0.95)]">
          <div
            id="topbar-search-dropdown"
            role="listbox"
            className="max-h-[min(70svh,32rem)] overflow-y-auto p-2 lp-scroll"
          >
            <GlobalSearchResults {...search} />
          </div>
        </div>
      )}
    </div>
  );
}
