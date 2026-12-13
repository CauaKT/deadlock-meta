"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type AnimationEvent } from "react";
import { getCurrentClientUser, subscribeToAuthChanges } from "@/lib/backend/client";
import type { AuthUser } from "@/lib/backend/types";

interface NotificationItem {
  id: string;
  type:
    | "friend_request"
    | "post_like"
    | "post_comment"
    | "tier_list_like"
    | "tier_list_comment";
  actorName: string;
  actorHandle: string | null;
  message: string;
  href: string;
  createdAt: string;
}

type SpinPhase = "idle" | "first" | "loop";
type FeedbackState = "idle" | "success" | "error";

const SEEN_KEY = "lp_notif_seen_at";

export default function NotificationBell({ placement = "header" }: { placement?: "header" | "sidebar" }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [open, setOpen] = useState(false);
  const [seenAt, setSeenAt] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [spinPhase, setSpinPhase] = useState<SpinPhase>("idle");
  const [spinCycle, setSpinCycle] = useState(0);
  const [feedback, setFeedback] = useState<FeedbackState>("idle");
  const [listVersion, setListVersion] = useState(0);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  const ref = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(true);
  const authGenRef = useRef(0);
  const activeReqRef = useRef<number | null>(null);
  const reqSeqRef = useRef(0);
  const loadingRef = useRef(false);
  const spinPhaseRef = useRef<SpinPhase>("idle");
  const pendingResultRef = useRef<"success" | "error" | null>(null);
  const itemsSigRef = useRef("");
  const spinSafetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const liveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setLoadingSync = useCallback((next: boolean) => {
    loadingRef.current = next;
    setLoading(next);
  }, []);

  const setSpinPhaseSync = useCallback((next: SpinPhase) => {
    spinPhaseRef.current = next;
    setSpinPhase(next);
  }, []);

  const clearTimer = (timerRef: { current: ReturnType<typeof setTimeout> | null }) => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const clearAllTimers = useCallback(() => {
    clearTimer(spinSafetyTimerRef);
    clearTimer(feedbackTimerRef);
    clearTimer(liveTimerRef);
  }, []);

  const triggerFeedback = useCallback((outcome: "success" | "error") => {
    clearTimer(feedbackTimerRef);
    setFeedback(outcome);
    feedbackTimerRef.current = setTimeout(
      () => {
        feedbackTimerRef.current = null;
        if (mountedRef.current) setFeedback("idle");
      },
      outcome === "success" ? 650 : 420
    );

    if (outcome === "success") {
      clearTimer(liveTimerRef);
      setLiveAnnouncement("Notificações atualizadas.");
      liveTimerRef.current = setTimeout(() => {
        liveTimerRef.current = null;
        if (mountedRef.current) setLiveAnnouncement("");
      }, 1500);
    }
  }, []);

  const finishSpin = useCallback(() => {
    clearTimer(spinSafetyTimerRef);
    setSpinPhaseSync("idle");
    const outcome = pendingResultRef.current;
    pendingResultRef.current = null;
    if (outcome) triggerFeedback(outcome);
  }, [setSpinPhaseSync, triggerFeedback]);

  const resetVisualAnimations = useCallback(() => {
    clearTimer(spinSafetyTimerRef);
    clearTimer(feedbackTimerRef);
    pendingResultRef.current = null;
    setSpinPhaseSync("idle");
    setFeedback("idle");
  }, [setSpinPhaseSync]);

  const fetchNotifications = useCallback(
    async (manual = false) => {
      if (activeReqRef.current !== null) return;
      const reqId = ++reqSeqRef.current;
      const gen = authGenRef.current;
      activeReqRef.current = reqId;
      setLoadingSync(true);
      setError(null);
      let outcome: "success" | "error" = "error";

      try {
        for (let attempt = 0; attempt < 3; attempt += 1) {
          if (!mountedRef.current || authGenRef.current !== gen) return;
          try {
            const res = await fetch("/api/backend/notifications", {
              credentials: "include",
              cache: "no-store",
            });
            if (!mountedRef.current || authGenRef.current !== gen) return;

            if (res.ok) {
              const d = (await res.json()) as { items?: NotificationItem[] };
              if (!mountedRef.current || authGenRef.current !== gen) return;
              if (Array.isArray(d.items)) {
                const nextSig = d.items
                  .map((it) => `${it.id}:${it.createdAt}:${it.message}`)
                  .join("|");
                if (nextSig !== itemsSigRef.current) {
                  itemsSigRef.current = nextSig;
                  setListVersion((v) => v + 1);
                }
                setItems(d.items);
              }
              outcome = "success";
              return;
            }

            if (res.status >= 500 && attempt < 2) {
              await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
              continue;
            }

            setError("Não foi possível atualizar as notificações.");
            return;
          } catch {
            if (!mountedRef.current || authGenRef.current !== gen) return;
            if (attempt < 2) {
              await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
              continue;
            }
            setError("Não foi possível atualizar as notificações.");
            return;
          }
        }
      } finally {
        if (activeReqRef.current === reqId) {
          activeReqRef.current = null;
          if (mountedRef.current) {
            setLoadingSync(false);
            if (manual) {
              if (spinPhaseRef.current === "idle") {
                triggerFeedback(outcome);
              } else {
                pendingResultRef.current = outcome;
                clearTimer(spinSafetyTimerRef);
                spinSafetyTimerRef.current = setTimeout(() => {
                  spinSafetyTimerRef.current = null;
                  if (mountedRef.current && spinPhaseRef.current !== "idle") {
                    finishSpin();
                  }
                }, 850);
              }
            }
          }
        }
      }
    },
    [finishSpin, setLoadingSync, triggerFeedback]
  );

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const saved = Number(localStorage.getItem(SEEN_KEY) || "0");
        if (Number.isFinite(saved)) setSeenAt(saved);
      } catch {}
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const sync = (u: AuthUser | null) => {
      authGenRef.current += 1;
      activeReqRef.current = null;
      setUser(u);
      if (!u) {
        clearAllTimers();
        pendingResultRef.current = null;
        itemsSigRef.current = "";
        setItems([]);
        setError(null);
        setLoadingSync(false);
        setSpinPhaseSync("idle");
        setFeedback("idle");
        setListVersion(0);
        setLiveAnnouncement("");
        return;
      }
      void fetchNotifications(false);
    };

    void getCurrentClientUser().then(sync);
    const unsubscribe = subscribeToAuthChanges(sync);
    return () => {
      mountedRef.current = false;
      clearAllTimers();
      unsubscribe();
    };
  }, [clearAllTimers, fetchNotifications, setLoadingSync, setSpinPhaseSync]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) {
        setOpen(false);
        resetVisualAnimations();
      }
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [open, resetVisualAnimations]);

  if (!user) return null;

  const unreadCount = items.filter((it) => new Date(it.createdAt).getTime() > seenAt).length;
  const isBusy = loading || spinPhase !== "idle";

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      const now = Date.now();
      setSeenAt(now);
      try {
        localStorage.setItem(SEEN_KEY, String(now));
      } catch {}
    } else {
      resetVisualAnimations();
    }
  };

  const handleReload = () => {
    if (loadingRef.current || spinPhaseRef.current !== "idle" || activeReqRef.current !== null) return;
    clearTimer(spinSafetyTimerRef);
    clearTimer(feedbackTimerRef);
    pendingResultRef.current = null;
    setFeedback("idle");

    const reducedMotion =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reducedMotion) {
      setSpinPhaseSync("first");
      setSpinCycle((c) => c + 1);
    } else {
      setSpinPhaseSync("idle");
    }

    void fetchNotifications(true);
  };

  const handleSpinAnimationEnd = (e: AnimationEvent<SVGSVGElement>) => {
    if (e.animationName !== "lp-notif-spin") return;
    e.stopPropagation();
    if (spinPhaseRef.current === "idle") return;
    if (loadingRef.current) {
      setSpinPhaseSync("loop");
      setSpinCycle((c) => c + 1);
    } else {
      finishSpin();
    }
  };

  const handleFlashAnimationEnd = (e: AnimationEvent<SVGSVGElement>) => {
    if (e.animationName !== "lp-notif-flash") return;
    e.stopPropagation();
    clearTimer(feedbackTimerRef);
    setFeedback("idle");
  };

  const handleShakeAnimationEnd = (e: AnimationEvent<HTMLSpanElement>) => {
    if (e.animationName !== "lp-notif-shake") return;
    e.stopPropagation();
    clearTimer(feedbackTimerRef);
    setFeedback("idle");
  };

  const spinClass =
    spinPhase === "first" ? "lp-notif-spin-first" : spinPhase === "loop" ? "lp-notif-spin-loop" : "";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Notificações"
        aria-expanded={open}
        title="Notificações"
        className={
          placement === "sidebar"
            ? "relative flex h-8 w-8 items-center justify-center rounded-[5px] border border-neutral-800 bg-neutral-900/80 text-neutral-300 hover:border-amber-500/60 hover:text-amber-400 transition-colors cursor-pointer"
            : "relative flex h-8 w-8 items-center justify-center text-neutral-300 hover:text-[#f4efe6] transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
        }
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 font-mono text-[9px] font-black text-black">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      <div
        aria-hidden={!open}
        inert={!open}
        className={`absolute z-50 w-72 max-w-[calc(100vw-1rem)] rounded-xl border border-neutral-800 bg-[#0d0d0d]/98 p-2 shadow-[0_20px_50px_rgba(0,0,0,0.95)] backdrop-blur-md transition-all duration-200 ease-out motion-reduce:transition-none ${
          placement === "sidebar" ? "bottom-full left-0 mb-2 origin-bottom-left" : "-right-11 sm:right-0 top-full mt-2 origin-top-right"
        } ${
          open ? "scale-100 opacity-100 pointer-events-auto" : "scale-95 opacity-0 pointer-events-none invisible"
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-neutral-800/80 px-2.5 py-2">
          <p className="font-deadlock text-[11px] font-black uppercase tracking-wider text-amber-400">
            Notificações
          </p>
          <button
            type="button"
            onClick={handleReload}
            aria-disabled={isBusy}
            aria-busy={loading}
            aria-label="Recarregar notificações"
            title="Recarregar notificações"
            className={`flex h-8 w-8 -my-1.5 -mr-1 shrink-0 items-center justify-center rounded-lg text-neutral-300 hover:bg-neutral-900 hover:text-amber-400 transition-[color,background-color,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100 outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
              isBusy ? "pointer-events-none" : "cursor-pointer active:scale-[0.92]"
            }`}
          >
            <span
              onAnimationEnd={handleShakeAnimationEnd}
              className={`relative inline-flex h-4 w-4 items-center justify-center ${
                feedback === "error" ? "lp-notif-shake" : ""
              }`}
            >
              <svg
                key={spinCycle}
                aria-hidden="true"
                viewBox="0 0 24 24"
                onAnimationEnd={handleSpinAnimationEnd}
                className={`h-4 w-4 ${spinClass}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18.13 6.86A8 8 0 1 1 12 4" />
                <path d="M10.8 1.6l2.6 2.4l-2.6 2.4" />
              </svg>
              {feedback === "success" && (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  onAnimationEnd={handleFlashAnimationEnd}
                  className="pointer-events-none absolute inset-0 m-auto h-4 w-4 text-amber-400 lp-notif-flash"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18.13 6.86A8 8 0 1 1 12 4" />
                  <path d="M10.8 1.6l2.6 2.4l-2.6 2.4" />
                </svg>
              )}
            </span>
          </button>
        </div>
        <span className="sr-only" aria-live="polite" aria-atomic="true">
          {liveAnnouncement}
        </span>
        {error && (
          <p role="status" className="border-b border-neutral-800/80 bg-neutral-900/80 px-2.5 py-1.5 text-[11px] text-amber-400">
            {error}
          </p>
        )}
        {items.length === 0 ? (
          <p className="px-3 py-6 text-center text-xs text-neutral-500">
            Nenhuma atividade recente.
          </p>
        ) : (
          <ul
            key={listVersion}
            className={`max-h-72 overflow-y-auto divide-y divide-neutral-800/60 lp-scroll ${
              listVersion > 0 ? "lp-notif-list-in" : ""
            }`}
          >
            {items.map((it) => (
              <li key={it.id}>
                <Link
                  href={it.href}
                  onClick={() => {
                    setOpen(false);
                    resetVisualAnimations();
                  }}
                  className="block rounded-lg px-2.5 py-2 hover:bg-neutral-900 transition-colors"
                >
                  <p className="text-xs text-neutral-200 leading-snug">
                    <strong className="text-[#f4efe6]">{it.actorName}</strong> {it.message}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] text-neutral-500">
                    {new Date(it.createdAt).toLocaleString("pt-BR", {
                      day: "2-digit",
                      month: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}