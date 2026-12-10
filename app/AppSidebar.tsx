"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  closeMobileDrawer,
  toggleSidebarCollapsed,
  useMobileDrawerOpen,
  useSidebarCollapsed,
} from "./sidebarState";

interface NavSubItem {
  href: string;
  label: string;
  match: (pathname: string) => boolean;
}

interface NavItem {
  href: string;
  label: string;
  match: (pathname: string) => boolean;
  icon: ReactNode;
  children?: NavSubItem[];
}

const NAV_SECTIONS: NavItem[][] = [
  [
    {
      href: "/",
      label: "Tracker",
      match: (p) => p === "/",
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
      ),
    },
    {
      href: "/tier-list",
      label: "Tier List",
      match: (p) => p.startsWith("/tier-list") || p.startsWith("/tier-maker"),
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 6h18M3 12h18M3 18h18" />
        </svg>
      ),
      children: [
        {
          href: "/tier-list",
          label: "Tier List do Meta",
          match: (p) => p.startsWith("/tier-list"),
        },
        {
          href: "/tier-maker",
          label: "Tier Maker",
          match: (p) => p === "/tier-maker",
        },
        {
          href: "/tier-maker/comunidade",
          label: "Comunidade",
          match: (p) => p.startsWith("/tier-maker/comunidade"),
        },
      ],
    },
    {
      href: "/heroes",
      label: "Heróis & Meta",
      match: (p) =>
        p.startsWith("/heroes") ||
        p.startsWith("/patch-notes") ||
        p.startsWith("/patches"),
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2 4 6v6c0 5.5 3.4 9.7 8 11 4.6-1.3 8-5.5 8-11V6l-8-4z" />
        </svg>
      ),
      children: [
        {
          href: "/heroes",
          label: "Todos os Heróis",
          match: (p) => p.startsWith("/heroes"),
        },
        {
          href: "/patch-notes",
          label: "Patch Notes",
          match: (p) => p.startsWith("/patch-notes"),
        },
        {
          href: "/patches",
          label: "Patch Tracker",
          match: (p) => p.startsWith("/patches"),
        },
      ],
    },
    {
      href: "/items",
      label: "Itens & Builds",
      match: (p) =>
        p.startsWith("/items") ||
        p.startsWith("/builds") ||
        p.startsWith("/calculator"),
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
          <path d="m3.3 7 8.7 5 8.7-5M12 22V12" />
        </svg>
      ),
      children: [
        {
          href: "/items",
          label: "Catálogo de Itens",
          match: (p) => p.startsWith("/items"),
        },
        {
          href: "/builds",
          label: "Builds",
          match: (p) => p.startsWith("/builds"),
        },
        {
          href: "/calculator",
          label: "Calculadora",
          match: (p) => p.startsWith("/calculator"),
        },
      ],
    },
    {
      href: "/leaderboard",
      label: "Competitivo",
      match: (p) =>
        p.startsWith("/leaderboard") || p.startsWith("/playerbase") || p.startsWith("/tournaments"),
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
          <path d="M4 22h16" />
          <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
          <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
          <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
        </svg>
      ),
      children: [
        {
          href: "/leaderboard",
          label: "Leaderboard",
          match: (p) => p.startsWith("/leaderboard"),
        },
        {
          href: "/playerbase",
          label: "Playerbase",
          match: (p) => p.startsWith("/playerbase"),
        },
        {
          href: "/tournaments",
          label: "Torneios",
          match: (p) => p.startsWith("/tournaments"),
        },
      ],
    },
    {
      href: "/feed",
      label: "Social",
      match: (p) =>
        p.startsWith("/feed") || p.startsWith("/lfg") || p.startsWith("/compare"),
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      ),
      children: [
        {
          href: "/feed",
          label: "Feed",
          match: (p) => p.startsWith("/feed"),
        },
        {
          href: "/lfg",
          label: "Procurar Duo",
          match: (p) => p.startsWith("/lfg"),
        },
        {
          href: "/compare",
          label: "Comparador 1v1",
          match: (p) => p.startsWith("/compare"),
        },
      ],
    },
  ],
  [
    {
      href: "/data-sources",
      label: "Fontes de Dados",
      match: (p) => p.startsWith("/data-sources"),
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="12" cy="5" rx="9" ry="3" />
          <path d="M3 5v14a9 3 0 0 0 18 0V5" />
          <path d="M3 12a9 3 0 0 0 18 0" />
        </svg>
      ),
    },
  ],
];

export default function AppSidebar() {
  const pathname = usePathname() || "/";
  const collapsed = useSidebarCollapsed();
  const mobileOpen = useMobileDrawerOpen();
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const section of NAV_SECTIONS) {
      for (const item of section) {
        if (item.children && item.match(pathname)) {
          initial[item.href] = true;
        }
      }
    }
    return initial;
  });
  const [prevPathname, setPrevPathname] = useState(pathname);

  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    closeMobileDrawer();
    setExpandedGroups((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const section of NAV_SECTIONS) {
        for (const item of section) {
          if (item.children && item.match(pathname) && !next[item.href]) {
            next[item.href] = true;
            changed = true;
          }
        }
      }
      return changed ? next : prev;
    });
  }

  useEffect(() => {
    const matchedPrefix = [
      "/tier-list",
      "/tier-maker",
      "/heroes",
      "/items",
      "/patch-notes",
      "/patches",
      "/builds",
      "/calculator",
      "/leaderboard",
      "/tournaments",
      "/compare",
      "/feed",
      "/lfg",
    ].find((prefix) => pathname.startsWith(prefix));

    if (matchedPrefix) {
      try {
        const raw = localStorage.getItem("lp_recent_tabs");
        const prev = raw ? (JSON.parse(raw) as string[]) : [];
        const next = [
          matchedPrefix,
          ...(Array.isArray(prev) ? prev.filter((p) => p !== matchedPrefix) : []),
        ].slice(0, 5);
        localStorage.setItem("lp_recent_tabs", JSON.stringify(next));
      } catch {}
    }
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMobileDrawer();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const toggleCollapsed = () => {
    toggleSidebarCollapsed();
  };

  const renderLinks = (isCompact: boolean) => (
    <nav className="flex-1 overflow-y-auto px-2.5 py-3 lp-scroll">
      {NAV_SECTIONS.map((section, sectionIdx) => (
        <div
          key={sectionIdx}
          className={
            sectionIdx > 0
              ? "mt-3 pt-3 border-t border-neutral-800/75 space-y-0.5"
              : "space-y-0.5"
          }
        >
          {section.map((item) => {
            const active = item.match(pathname);
            const hasChildren = Boolean(!isCompact && item.children && item.children.length > 0);
            const isExpanded = Boolean(expandedGroups[item.href]);

            return (
              <div key={item.href} className="space-y-0.5">
                {hasChildren ? (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedGroups((prev) => ({
                        ...prev,
                        [item.href]: !prev[item.href],
                      }))
                    }
                    aria-expanded={isExpanded}
                    className={`flex w-full items-center justify-between gap-2 rounded-[5px] px-2.5 py-2 text-[11px] font-bold uppercase tracking-[0.06em] transition-colors cursor-pointer ${
                      active
                        ? "bg-neutral-900/95 text-[#f4efe6] border border-neutral-800/90"
                        : "text-neutral-300 border border-transparent hover:bg-neutral-900/70 hover:text-[#f4efe6]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className={active ? "text-amber-400" : "text-neutral-400"}>
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </span>
                    <svg
                      viewBox="0 0 16 16"
                      className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
                        isExpanded
                          ? "rotate-180 text-amber-400"
                          : "text-neutral-500"
                      }`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m4 6 4 4 4-4" />
                    </svg>
                  </button>
                ) : (
                  <Link
                    href={item.href}
                    title={isCompact ? item.label : undefined}
                    className={`flex w-full items-center gap-2.5 rounded-[5px] px-2.5 py-2 text-[11px] font-bold uppercase tracking-[0.06em] transition-colors ${
                      isCompact ? "justify-center" : ""
                    } ${
                      active
                        ? "bg-amber-500/15 text-amber-400 border border-amber-500/40"
                        : "text-neutral-300 border border-transparent hover:bg-neutral-900/70 hover:text-[#f4efe6]"
                    }`}
                  >
                    <span className={active ? "text-amber-400" : "text-neutral-400"}>
                      {item.icon}
                    </span>
                    {!isCompact && <span className="truncate">{item.label}</span>}
                  </Link>
                )}

                {hasChildren && (
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                      isExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="ml-[18px] border-l border-neutral-800/90 pl-2.5 space-y-0.5 py-1">
                        {item.children!.map((sub) => {
                          const subActive = sub.match(pathname);
                          return (
                            <Link
                              key={sub.href}
                              href={sub.href}
                              className={`block rounded-[4px] px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] transition-colors ${
                                subActive
                                  ? "bg-amber-500/15 text-amber-300"
                                  : "text-neutral-400 hover:bg-neutral-900/70 hover:text-[#f4efe6]"
                              }`}
                            >
                              {sub.label}
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <>
      {/* DRAWER MOBILE */}
      {mobileOpen &&
        createPortal(
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <div className="fixed inset-0 bg-black/80" onClick={closeMobileDrawer} />
            <aside className="relative z-10 flex h-full w-64 flex-col border-r border-neutral-800/90 bg-[#070707]/98 shadow-2xl">
              <div className="flex h-14 items-center justify-between border-b border-neutral-800/80 px-4">
                <Link href="/" className="flex items-center gap-2.5" onClick={closeMobileDrawer}>
                  <img src="/logo.png" alt="LockPro" className="w-7 h-7 object-contain" />
                  <span className="font-deadlock text-lg font-black tracking-tight text-[#f4efe6]">
                    LOCK<span className="text-amber-500">PRO</span>
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={closeMobileDrawer}
                  aria-label="Fechar menu"
                  className="flex h-8 w-8 items-center justify-center rounded-[5px] text-neutral-400 hover:bg-neutral-900 hover:text-white cursor-pointer"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
              {renderLinks(false)}
            </aside>
          </div>,
          document.body,
        )}

      {/* SIDEBAR DESKTOP (lg+) */}
      <aside
        className={`hidden lg:flex flex-col sticky top-[var(--topbar-h)] h-[calc(100svh-var(--topbar-h))] shrink-0 z-30 border-r border-neutral-800/80 bg-[#0d0d0d]/[0.98] transition-[width] duration-200 ${
          collapsed ? "w-[68px]" : "w-60"
        }`}
      >
        {renderLinks(collapsed)}
      </aside>
    </>
  );
}