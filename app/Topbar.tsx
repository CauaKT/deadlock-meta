"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import GlobalSearchModal from "./GlobalSearchModal";
import NotificationBell from "./NotificationBell";
import NavUserButton from "./NavUserButton";
import TopbarSearch from "./TopbarSearch";
import {
  openMobileDrawer,
  toggleSidebarCollapsed,
  useSidebarCollapsed,
} from "./sidebarState";

export default function Topbar() {
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const collapsed = useSidebarCollapsed();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (window.matchMedia("(min-width: 1024px)").matches) {
          if (searchInputRef.current) {
            searchInputRef.current.focus();
            searchInputRef.current.select();
          }
        } else {
          setSearchOpen(true);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 h-[var(--topbar-h)] w-full flex items-center justify-between border-b border-neutral-800/80 bg-[#0d0d0d] px-3 sm:px-4 select-none">
        {/* ESQUERDA: Botão Hambúrguer (mobile) + Logo */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 shrink-0">
          {/* Hambúrguer (< lg) */}
          <button
            type="button"
            onClick={openMobileDrawer}
            aria-label="Abrir menu de navegação"
            className="flex lg:hidden h-8 w-8 items-center justify-center rounded-[5px] border border-neutral-800 bg-neutral-900/80 text-[#f4efe6] hover:border-amber-500/60 hover:text-amber-400 transition-colors cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          {/* Colapso da sidebar (lg+) */}
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            title={collapsed ? "Expandir barra lateral" : "Recolher barra lateral"}
            aria-label={collapsed ? "Expandir barra lateral" : "Recolher barra lateral"}
            aria-expanded={!collapsed}
            className="hidden lg:flex h-8 w-8 shrink-0 items-center justify-center text-neutral-300 hover:text-[#f4efe6] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
          >
            <svg
              viewBox="0 0 24 24"
              className={`h-4 w-4 transition-transform duration-200 ${collapsed ? "rotate-180" : ""}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>

          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <img
              src="/logo.png"
              alt="LockPro"
              className="w-7 h-7 object-contain drop-shadow-[0_0_8px_rgba(244,239,230,0.15)] group-hover:scale-105 transition-transform"
            />
            <span className="font-deadlock text-lg font-black tracking-tight text-[#f4efe6] truncate">
              LOCK<span className="text-amber-500">PRO</span>
            </span>
          </Link>
        </div>

        {/* CENTRO: Campo de Busca Desktop (lg+) */}
        <div className="hidden lg:block flex-1 max-w-md mx-6">
          <TopbarSearch inputRef={searchInputRef} />
        </div>

        {/* DIREITA: Ícone de Busca (mobile), Sino de Notificações e Usuário */}
        <div className="flex items-center gap-2 sm:gap-2.5 text-xs shrink-0">
          {/* Busca rápida mobile (< lg) */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Busca rápida"
            className="flex lg:hidden h-8 w-8 items-center justify-center rounded-[5px] border border-neutral-800 bg-neutral-900/80 text-neutral-300 hover:border-amber-500/60 hover:text-amber-400 transition-colors cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </button>

          <NotificationBell placement="header" />
          <NavUserButton placement="header" />
        </div>
      </header>

      {/* ÚNICA INSTÂNCIA DO MODAL DE BUSCA GLOBAL */}
      <GlobalSearchModal open={searchOpen} onOpenChangeAction={setSearchOpen} />
    </>
  );
}

