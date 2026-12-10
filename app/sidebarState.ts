import { useSyncExternalStore } from "react";

const SIDEBAR_KEY = "lp_sidebar_collapsed";

let mobileDrawerOpen = false;

const subscribeSidebarCollapsed = (cb: () => void) => {
  window.addEventListener("lp-sidebar-toggle", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("lp-sidebar-toggle", cb);
    window.removeEventListener("storage", cb);
  };
};

const getSidebarCollapsedSnapshot = () => {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === "1";
  } catch {
    return false;
  }
};

export function useSidebarCollapsed(): boolean {
  return useSyncExternalStore(
    subscribeSidebarCollapsed,
    getSidebarCollapsedSnapshot,
    () => false,
  );
}

export function toggleSidebarCollapsed(): void {
  try {
    const current = localStorage.getItem(SIDEBAR_KEY) === "1";
    localStorage.setItem(SIDEBAR_KEY, current ? "0" : "1");
  } catch {}
  window.dispatchEvent(new Event("lp-sidebar-toggle"));
}

const subscribeMobileDrawer = (cb: () => void) => {
  window.addEventListener("lp-mobile-drawer", cb);
  return () => window.removeEventListener("lp-mobile-drawer", cb);
};

const getMobileDrawerSnapshot = () => mobileDrawerOpen;

export function useMobileDrawerOpen(): boolean {
  return useSyncExternalStore(
    subscribeMobileDrawer,
    getMobileDrawerSnapshot,
    () => false,
  );
}

export function openMobileDrawer(): void {
  mobileDrawerOpen = true;
  window.dispatchEvent(new Event("lp-mobile-drawer"));
}

export function closeMobileDrawer(): void {
  mobileDrawerOpen = false;
  window.dispatchEvent(new Event("lp-mobile-drawer"));
}
