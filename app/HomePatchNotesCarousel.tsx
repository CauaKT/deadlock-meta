"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { TagLabel } from "@/components/ui/TagLabel";
import { HomePatchImageLightbox } from "./HomePatchImageLightbox";
import { isFreshPatch } from "./patch-notes/patchText";

interface HomePatchNotesCarouselProps {
  images: string[];
  title: string;
  patchHref: string;
  dateLabel: string;
  dateTitle?: string;
  publishedAt?: string | null;
  nowMs?: number | null;
}

interface SlideSlot {
  idx: number;
  offsetPct: number;
}

type CarouselPhase =
  | { kind: "idle" }
  | {
      kind: "pressing";
      pointerId: number;
      startX: number;
      lastX: number;
      lastT: number;
      velocity: number;
    }
  | {
      kind: "dragging";
      pointerId: number;
      startX: number;
      lastX: number;
      lastT: number;
      velocity: number;
      dx: number;
    }
  | {
      kind: "settling";
      target: number | null;
      commit: () => void;
    };

function getIdleSlots(activeIdx: number, total: number, hasMultiple: boolean): SlideSlot[] {
  if (!hasMultiple) {
    return [{ idx: 0, offsetPct: 0 }];
  }
  if (total === 2) {
    const other = (activeIdx + 1) % 2;
    return [
      { idx: activeIdx, offsetPct: 0 },
      { idx: other, offsetPct: 100 },
    ];
  }
  const p = (activeIdx - 1 + total) % total;
  const n = (activeIdx + 1) % total;
  return [
    { idx: p, offsetPct: -100 },
    { idx: activeIdx, offsetPct: 0 },
    { idx: n, offsetPct: 100 },
  ];
}

function getShortestDirection(current: number, target: number, total: number): "next" | "prev" {
  if (total <= 2) {
    return target === (current + 1) % total ? "next" : "prev";
  }
  const forwardDiff = (target - current + total) % total;
  const backwardDiff = (current - target + total) % total;
  return forwardDiff <= backwardDiff ? "next" : "prev";
}

export function HomePatchNotesCarousel({
  images,
  title,
  patchHref,
  dateLabel,
  dateTitle,
  publishedAt,
  nowMs,
}: HomePatchNotesCarouselProps) {
  const total = images.length;
  const hasMultiple = total > 1;

  const [active, setActive] = useState(0);
  const [pendingTarget, setPendingTarget] = useState<number | null>(null);
  const [settlingTarget, setSettlingTarget] = useState<number | null>(null);
  const [visited, setVisited] = useState<number[]>([0]);
  const [loaded, setLoaded] = useState<number[]>([]);
  const [networkLoaded, setNetworkLoaded] = useState<number[]>([]);
  const [hasBeenInView, setHasBeenInView] = useState(false);
  const [restartKey, setRestartKey] = useState(0);
  const [isInView, setIsInView] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isSettling, setIsSettling] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [slots, setSlots] = useState<SlideSlot[]>(() => getIdleSlots(0, total, hasMultiple));

  const containerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLAnchorElement | null>(null);
  const loadedRef = useRef<Set<number>>(new Set());
  const networkLoadedRef = useRef<Set<number>>(new Set());
  const decodingRef = useRef<Set<number>>(new Set());
  const isMountedRef = useRef(true);

  // Refs de controle (Máquina de Estados)
  const phaseRef = useRef<CarouselPhase>({ kind: "idle" });
  const activeRef = useRef(active);
  activeRef.current = active;
  const isInViewRef = useRef(isInView);
  isInViewRef.current = isInView;
  const isTabVisibleRef = useRef(isTabVisible);
  isTabVisibleRef.current = isTabVisible;
  const isHoveredRef = useRef(isHovered);
  isHoveredRef.current = isHovered;
  const hasFocusRef = useRef(hasFocus);
  hasFocusRef.current = hasFocus;
  const prefersReducedMotionRef = useRef(prefersReducedMotion);
  prefersReducedMotionRef.current = prefersReducedMotion;

  const suppressClickRef = useRef(false);
  const suppressClickTimerRef = useRef<number | null>(null);
  const windowClickCaptureCleanupRef = useRef<(() => void) | null>(null);
  const transitionTimerRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const layoutRafIdRef = useRef<number | null>(null);
  const autoplayPendingRef = useRef(false);
  const pendingTargetRef = useRef<{ idx: number; direction: "next" | "prev" } | null>(null);

  // TEMP-DEBUG
  const debugEnabledRef = useRef(false);
  const debugSeqRef = useRef(0);
  const debugSessionRef = useRef<{
    id: number;
    trigger: "autoplay" | "click" | "drag";
    from: number;
    to: number;
    m1: number;
    m2: number | null;
    m3: number | null;
    m4Run: number | null;
    m4Start: number | null;
    m5: number | null;
    m6: number | null;
    maxFrameMs: number;
    slowFrames: number;
    rafDone: boolean;
    committed: boolean;
    logged: boolean;
    rafId: number | null;
  } | null>(null);

  const nextIdx = hasMultiple ? (active + 1) % total : 0;
  const prevIdx = hasMultiple ? (active - 1 + total) % total : 0;
  const isCurrentLoaded = loaded.includes(active);
  const isActiveNetworkLoaded = networkLoaded.includes(active);
  const canPreloadNeighbors = hasBeenInView && isActiveNetworkLoaded;
  const activeIndicatorIdx = settlingTarget ?? pendingTarget ?? active;

  const isPaused =
    !isInView ||
    !isTabVisible ||
    isHovered ||
    hasFocus ||
    !isCurrentLoaded ||
    prefersReducedMotion ||
    pendingTarget !== null ||
    isDragging ||
    isSettling ||
    lightboxIndex !== null;

  const clearTimers = useCallback(() => {
    if (windowClickCaptureCleanupRef.current !== null) {
      windowClickCaptureCleanupRef.current();
      windowClickCaptureCleanupRef.current = null;
    }
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (layoutRafIdRef.current !== null) {
      window.cancelAnimationFrame(layoutRafIdRef.current);
      layoutRafIdRef.current = null;
    }
    if (suppressClickTimerRef.current !== null) {
      window.clearTimeout(suppressClickTimerRef.current);
      suppressClickTimerRef.current = null;
    }
  }, []);

  // TEMP-DEBUG
  const flushDebugSession = useCallback(() => {
    const session = debugSessionRef.current;
    if (!session || session.logged) return;
    if (session.rafId !== null) {
      window.cancelAnimationFrame(session.rafId);
      session.rafId = null;
    }
    session.logged = true;
    const fmt = (t: number | null) => (t === null ? "n/a" : `${(t - session.m1).toFixed(1)}ms`);
    console.log(
      `[lpCarouselDebug] #${session.id} ${session.trigger} (${session.from}->${session.to}) | m1:0ms | goTo:${fmt(session.m2)} | dragX:${fmt(session.m3)} | tRun:${fmt(session.m4Run)} | tStart:${fmt(session.m4Start)} | tEnd:${fmt(session.m5)} | commit:${fmt(session.m6)} | rAF1200ms: max=${session.maxFrameMs.toFixed(1)}ms (>50ms:${session.slowFrames})`,
    );
    debugSessionRef.current = null;
  }, []);

  // TEMP-DEBUG
  const startDebugSession = useCallback(
    (trigger: "autoplay" | "click" | "drag", from: number, to: number, m1: number) => {
      if (!debugEnabledRef.current) return;
      if (debugSessionRef.current) {
        flushDebugSession();
      }
      debugSeqRef.current += 1;
      debugSessionRef.current = {
        id: debugSeqRef.current,
        trigger,
        from,
        to,
        m1,
        m2: null,
        m3: null,
        m4Run: null,
        m4Start: null,
        m5: null,
        m6: null,
        maxFrameMs: 0,
        slowFrames: 0,
        rafDone: false,
        committed: false,
        logged: false,
        rafId: null,
      };
    },
    [flushDebugSession],
  );

  // TEMP-DEBUG
  const startDebugFrameMonitor = useCallback(
    (startTs: number) => {
      if (!debugEnabledRef.current) return;
      const session = debugSessionRef.current;
      if (!session) return;
      if (session.rafId !== null) {
        window.cancelAnimationFrame(session.rafId);
      }
      session.rafDone = false;
      let lastT = startTs;
      const endT = startTs + 1200;
      const tick = () => {
        if (debugSessionRef.current !== session || session.logged) return;
        const now = performance.now();
        const dt = now - lastT;
        lastT = now;
        if (dt > session.maxFrameMs) session.maxFrameMs = dt;
        if (dt > 50) session.slowFrames += 1;
        if (now < endT) {
          session.rafId = window.requestAnimationFrame(tick);
        } else {
          session.rafId = null;
          session.rafDone = true;
          if (session.committed) {
            flushDebugSession();
          }
        }
      };
      session.rafId = window.requestAnimationFrame(tick);
    },
    [flushDebugSession],
  );

  const commitSettle = useCallback(() => {
    const phase = phaseRef.current;
    if (phase.kind !== "settling") return;

    // TEMP-DEBUG
    if (debugEnabledRef.current && debugSessionRef.current && phase.target !== null) {
      const session = debugSessionRef.current;
      if (session.m6 === null) {
        session.m6 = performance.now();
      }
      session.committed = true;
      if (session.rafDone) {
        flushDebugSession();
      }
    }

    clearTimers();

    const track = trackRef.current;
    if (track) {
      track.setAttribute("data-no-transition", "true");
      track.setAttribute("data-animating", "false");
    }

    const nextActive = phase.target;
    phaseRef.current = { kind: "idle" };
    setIsSettling(false);
    setSettlingTarget(null);

    if (nextActive !== null && nextActive !== activeRef.current) {
      setActive(nextActive);
      setRestartKey((k) => k + 1);
      setSlots(getIdleSlots(nextActive, total, hasMultiple));
    } else if (track) {
      track.style.setProperty("--drag-x", "0px");
      layoutRafIdRef.current = window.requestAnimationFrame(() => {
        trackRef.current?.removeAttribute("data-no-transition");
        layoutRafIdRef.current = null;
      });
    }
  }, [clearTimers, flushDebugSession, total, hasMultiple]);

  const goTo = useCallback(
    (target: number, direction: "next" | "prev") => {
      if (!hasMultiple || phaseRef.current.kind !== "idle") return;

      // TEMP-DEBUG
      const goToNow = debugEnabledRef.current ? performance.now() : 0;

      clearTimers();

      if (!loadedRef.current.has(target)) {
        pendingTargetRef.current = { idx: target, direction };
        setPendingTarget(target);
        setSettlingTarget(null);
        trackRef.current?.style.setProperty("--drag-x", "0px");
        return;
      }

      autoplayPendingRef.current = false;
      pendingTargetRef.current = null;
      setPendingTarget(null);

      const track = trackRef.current;
      if (!track) return;

      // TEMP-DEBUG
      if (debugEnabledRef.current && debugSessionRef.current) {
        debugSessionRef.current.m2 = goToNow;
        startDebugFrameMonitor(goToNow);
      }

      if (prefersReducedMotionRef.current) {
        setSettlingTarget(target);
        phaseRef.current = { kind: "settling", target, commit: commitSettle };
        commitSettle();
        return;
      }

      track.removeAttribute("data-no-transition");
      track.setAttribute("data-animating", "true");

      const currentActive = activeRef.current;
      if (total === 2) {
        const targetOffset = direction === "next" ? 100 : -100;
        setSlots([
          { idx: currentActive, offsetPct: 0 },
          { idx: target, offsetPct: targetOffset },
        ]);
      } else {
        const isAdjacentNext = (currentActive + 1) % total === target;
        const isAdjacentPrev = (currentActive - 1 + total) % total === target;

        if (direction === "next" && isAdjacentNext) {
          setSlots([
            { idx: (currentActive - 1 + total) % total, offsetPct: -100 },
            { idx: currentActive, offsetPct: 0 },
            { idx: target, offsetPct: 100 },
          ]);
        } else if (direction === "prev" && isAdjacentPrev) {
          setSlots([
            { idx: target, offsetPct: -100 },
            { idx: currentActive, offsetPct: 0 },
            { idx: (currentActive + 1) % total, offsetPct: 100 },
          ]);
        } else {
          const targetOffset = direction === "next" ? 100 : -100;
          setSlots([
            { idx: currentActive, offsetPct: 0 },
            { idx: target, offsetPct: targetOffset },
          ]);
        }
      }

      const trackWidth = track.getBoundingClientRect().width || 1;
      const targetDragX = direction === "next" ? -trackWidth : trackWidth;

      phaseRef.current = { kind: "settling", target, commit: commitSettle };
      setSettlingTarget(target);
      setIsSettling(true);

      rafIdRef.current = window.requestAnimationFrame(() => {
        // TEMP-DEBUG
        if (debugEnabledRef.current && debugSessionRef.current && debugSessionRef.current.m3 === null) {
          debugSessionRef.current.m3 = performance.now();
        }
        if (trackRef.current) {
          trackRef.current.style.setProperty("--drag-x", `${targetDragX}px`);
        }
        rafIdRef.current = null;
      });

      transitionTimerRef.current = window.setTimeout(commitSettle, 700);
    },
    [hasMultiple, total, clearTimers, commitSettle, startDebugFrameMonitor],
  );

  const checkPendingAdvance = useCallback(() => {
    if (phaseRef.current.kind !== "idle") return;
    const paused =
      !isInViewRef.current ||
      !isTabVisibleRef.current ||
      isHoveredRef.current ||
      hasFocusRef.current ||
      !loadedRef.current.has(activeRef.current) ||
      prefersReducedMotionRef.current;

    if (paused) return;

    const pending = pendingTargetRef.current;
    if (pending !== null) {
      if (loadedRef.current.has(pending.idx)) {
        goTo(pending.idx, pending.direction);
      }
      return;
    }

    if (autoplayPendingRef.current) {
      const next = (activeRef.current + 1) % total;
      if (loadedRef.current.has(next)) {
        autoplayPendingRef.current = false;
        goTo(next, "next");
      }
    }
  }, [goTo, total]);

  useEffect(() => {
    if (!isPaused && phaseRef.current.kind === "idle") {
      checkPendingAdvance();
    }
  }, [isPaused, active, checkPendingAdvance]);

  const markLoaded = useCallback(
    (idx: number) => {
      if (!loadedRef.current.has(idx)) {
        loadedRef.current.add(idx);
        setLoaded((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
      }
      if (phaseRef.current.kind === "idle") {
        checkPendingAdvance();
      }
    },
    [checkPendingAdvance],
  );

  const decodeAndMarkLoaded = useCallback(
    (idx: number, img: HTMLImageElement | null) => {
      if (!img) return;
      if (!networkLoadedRef.current.has(idx)) {
        networkLoadedRef.current.add(idx);
        setNetworkLoaded((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
      }
      if (loadedRef.current.has(idx) || decodingRef.current.has(idx)) return;
      decodingRef.current.add(idx);
      void img
        .decode()
        .catch(() => {})
        .finally(() => {
          decodingRef.current.delete(idx);
          if (isMountedRef.current && img.isConnected) {
            markLoaded(idx);
          }
        });
    },
    [markLoaded],
  );

  const registerImgRef = useCallback(
    (idx: number) => (el: HTMLImageElement | null) => {
      if (el && el.complete && el.naturalWidth > 0) {
        decodeAndMarkLoaded(idx, el);
      }
    },
    [decodeAndMarkLoaded],
  );

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    track.setAttribute("data-no-transition", "true");
    track.style.setProperty("--drag-x", "0px");

    if (layoutRafIdRef.current !== null) {
      window.cancelAnimationFrame(layoutRafIdRef.current);
    }
    layoutRafIdRef.current = window.requestAnimationFrame(() => {
      trackRef.current?.removeAttribute("data-no-transition");
      layoutRafIdRef.current = null;
    });
  }, [active, total, hasMultiple]);

  useEffect(() => {
    isMountedRef.current = true;
    // TEMP-DEBUG
    try {
      debugEnabledRef.current = window.localStorage.getItem("lpCarouselDebug") === "1";
    } catch {
      debugEnabledRef.current = false;
    }
    return () => {
      isMountedRef.current = false;
      // TEMP-DEBUG
      if (debugSessionRef.current?.rafId != null) {
        window.cancelAnimationFrame(debugSessionRef.current.rafId);
        debugSessionRef.current.rafId = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!hasMultiple) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const onMotionChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", onMotionChange);

    const onVisibilityChange = () => {
      const visible = document.visibilityState === "visible";
      setIsTabVisible(visible);
      if (!visible) {
        // eslint-disable-next-line @typescript-eslint/no-use-before-define
        cancelPointerDrag();
      }
    };
    onVisibilityChange();
    document.addEventListener("visibilitychange", onVisibilityChange);

    let observer: IntersectionObserver | null = null;
    const node = containerRef.current;
    if (node && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) {
            setIsInView(entry.isIntersecting);
            if (entry.isIntersecting) {
              setHasBeenInView(true);
            }
          }
        },
        { threshold: 0.15 },
      );
      observer.observe(node);
    } else {
      setHasBeenInView(true);
    }

    return () => {
      mq.removeEventListener("change", onMotionChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      observer?.disconnect();
      clearTimers();
      if (layoutRafIdRef.current) window.cancelAnimationFrame(layoutRafIdRef.current);
    };
  }, [hasMultiple, clearTimers]);

  useEffect(() => {
    if (!hasMultiple) return;
    setVisited((prev) => (prev.includes(active) ? prev : [...prev, active]));
  }, [active, hasMultiple]);

  // Handlers de Pointer Events na área dos slides (trackRef)
  const detachWindowEvents = useCallback(() => {
    // eslint-disable-next-line @typescript-eslint/no-use-before-define
    window.removeEventListener("pointermove", handlePointerMove);
    // eslint-disable-next-line @typescript-eslint/no-use-before-define
    window.removeEventListener("pointerup", handlePointerUp);
    // eslint-disable-next-line @typescript-eslint/no-use-before-define
    window.removeEventListener("pointercancel", cancelPointerDrag);
    // eslint-disable-next-line @typescript-eslint/no-use-before-define
    window.removeEventListener("blur", cancelPointerDrag);
  }, []);

  const cancelPointerDrag = useCallback(() => {
    const phase = phaseRef.current;
    if (phase.kind === "idle" || phase.kind === "settling") return;

    if (phase.kind === "dragging") {
      try {
        trackRef.current?.releasePointerCapture(phase.pointerId);
      } catch {
        /* ignore */
      }
      setIsDragging(false);
      trackRef.current?.removeAttribute("data-dragging");
    }

    detachWindowEvents();

    const dx = phase.kind === "dragging" ? phase.dx : 0;
    phaseRef.current = { kind: "idle" };
    setSettlingTarget(null);

    if (Math.abs(dx) < 0.5 || prefersReducedMotionRef.current) {
      trackRef.current?.style.setProperty("--drag-x", "0px");
    } else {
      phaseRef.current = { kind: "settling", target: null, commit: commitSettle };
      setIsSettling(true);
      trackRef.current?.removeAttribute("data-no-transition");
      trackRef.current?.setAttribute("data-animating", "true");
      trackRef.current?.style.setProperty("--drag-x", "0px");
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
      transitionTimerRef.current = window.setTimeout(commitSettle, 700);
    }
  }, [commitSettle, detachWindowEvents]);

  const handlePointerMove = useCallback((e: PointerEvent) => {
    const phase = phaseRef.current;
    if (phase.kind !== "pressing" && phase.kind !== "dragging") return;
    if (e.pointerId !== phase.pointerId) return;

    const now = performance.now();
    const dt = now - phase.lastT;
    const dx = e.clientX - phase.startX;
    let velocity = phase.velocity;

    if (dt > 0) {
      velocity = (e.clientX - phase.lastX) / dt;
    }

    if (phase.kind === "pressing" && Math.abs(dx) > 5) {
      try {
        trackRef.current?.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      setIsDragging(true);
      trackRef.current?.setAttribute("data-dragging", "true");
      phaseRef.current = { ...phase, kind: "dragging", dx, lastX: e.clientX, lastT: now, velocity };

      if (total === 2) {
        const other = (activeRef.current + 1) % 2;
        const expectedOffset = dx < 0 ? 100 : -100;
        setSlots([
          { idx: activeRef.current, offsetPct: 0 },
          { idx: other, offsetPct: expectedOffset },
        ]);
      }
    } else if (phase.kind === "dragging") {
      phaseRef.current = { ...phase, dx, lastX: e.clientX, lastT: now, velocity };
      trackRef.current?.style.setProperty("--drag-x", `${dx}px`);
    } else {
      phaseRef.current = { ...phase, lastX: e.clientX, lastT: now, velocity };
    }
  }, [total]);

  const handlePointerUp = useCallback((e: PointerEvent) => {
    const phase = phaseRef.current;
    if (phase.kind !== "pressing" && phase.kind !== "dragging") return;
    if (e.pointerId !== phase.pointerId) return;

    // eslint-disable-next-line @typescript-eslint/no-use-before-define
    detachWindowEvents();

    if (phase.kind === "pressing") {
      phaseRef.current = { kind: "idle" };
      return;
    }

    try {
      trackRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    setIsDragging(false);
    trackRef.current?.removeAttribute("data-dragging");

    suppressClickRef.current = true;
    if (suppressClickTimerRef.current) window.clearTimeout(suppressClickTimerRef.current);
    suppressClickTimerRef.current = window.setTimeout(() => {
      suppressClickRef.current = false;
      suppressClickTimerRef.current = null;
    }, 300);

    if (windowClickCaptureCleanupRef.current !== null) {
      windowClickCaptureCleanupRef.current();
      windowClickCaptureCleanupRef.current = null;
    }

    let clickTimer: number | null = null;
    const onWindowClickCapture = (ev: MouseEvent) => {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      cleanupWindowClickCapture();
    };

    const cleanupWindowClickCapture = () => {
      window.removeEventListener("click", onWindowClickCapture, { capture: true });
      if (clickTimer !== null) {
        window.clearTimeout(clickTimer);
        clickTimer = null;
      }
      suppressClickRef.current = false;
      if (suppressClickTimerRef.current) {
        window.clearTimeout(suppressClickTimerRef.current);
        suppressClickTimerRef.current = null;
      }
      if (windowClickCaptureCleanupRef.current === cleanupWindowClickCapture) {
        windowClickCaptureCleanupRef.current = null;
      }
    };

    window.addEventListener("click", onWindowClickCapture, { capture: true });
    clickTimer = window.setTimeout(cleanupWindowClickCapture, 300);
    windowClickCaptureCleanupRef.current = cleanupWindowClickCapture;

    const track = trackRef.current;
    if (!track) {
      phaseRef.current = { kind: "idle" };
      return;
    }

    const trackWidth = track.getBoundingClientRect().width || 1;
    const dx = phase.dx;
    const v = performance.now() - phase.lastT > 80 ? 0 : phase.velocity;

    let meetsThreshold = Math.abs(dx) > trackWidth * 0.15 || Math.abs(v) > 0.4;

    if (total === 2 && meetsThreshold) {
      const direction = dx < 0 || (v < 0 && Math.abs(v) > 0.4) ? "next" : "prev";
      if (direction === "next" && dx > 0) meetsThreshold = false;
      if (direction === "prev" && dx < 0) meetsThreshold = false;
    }

    if (meetsThreshold) {
      // TEMP-DEBUG
      const pointerUpNow = debugEnabledRef.current ? performance.now() : 0;
      const isNext = dx < 0 || (v < 0 && Math.abs(v) > 0.4);
      const targetIdx = isNext ? (activeRef.current + 1) % total : (activeRef.current - 1 + total) % total;

      // TEMP-DEBUG
      if (debugEnabledRef.current) {
        startDebugSession("drag", activeRef.current, targetIdx, pointerUpNow);
      }

      if (!loadedRef.current.has(targetIdx)) {
        autoplayPendingRef.current = false;
        pendingTargetRef.current = { idx: targetIdx, direction: isNext ? "next" : "prev" };
        setPendingTarget(targetIdx);
        setSettlingTarget(null);
        phaseRef.current = { kind: "settling", target: null, commit: commitSettle };
        setIsSettling(true);
        track.removeAttribute("data-no-transition");
        track.setAttribute("data-animating", "true");
        track.style.setProperty("--drag-x", "0px");
        transitionTimerRef.current = window.setTimeout(commitSettle, 700);
      } else {
        autoplayPendingRef.current = false;
        pendingTargetRef.current = null;
        setPendingTarget(null);
        const targetDragX = isNext ? -trackWidth : trackWidth;
        if (Math.abs(dx - targetDragX) < 0.5 || prefersReducedMotionRef.current) {
          setSettlingTarget(targetIdx);
          phaseRef.current = { kind: "settling", target: targetIdx, commit: commitSettle };
          // TEMP-DEBUG
          if (debugEnabledRef.current && debugSessionRef.current) {
            debugSessionRef.current.m3 = performance.now();
            startDebugFrameMonitor(debugSessionRef.current.m3);
          }
          commitSettle();
        } else {
          phaseRef.current = { kind: "settling", target: targetIdx, commit: commitSettle };
          setSettlingTarget(targetIdx);
          setIsSettling(true);
          track.removeAttribute("data-no-transition");
          track.setAttribute("data-animating", "true");
          // TEMP-DEBUG
          if (debugEnabledRef.current && debugSessionRef.current) {
            const dragSetNow = performance.now();
            debugSessionRef.current.m3 = dragSetNow;
            startDebugFrameMonitor(dragSetNow);
          }
          track.style.setProperty("--drag-x", `${targetDragX}px`);
          transitionTimerRef.current = window.setTimeout(commitSettle, 700);
        }
      }
    } else {
      setSettlingTarget(null);
      if (Math.abs(dx) < 0.5 || prefersReducedMotionRef.current) {
        phaseRef.current = { kind: "settling", target: null, commit: commitSettle };
        commitSettle();
      } else {
        phaseRef.current = { kind: "settling", target: null, commit: commitSettle };
        setIsSettling(true);
        track.removeAttribute("data-no-transition");
        track.setAttribute("data-animating", "true");
        track.style.setProperty("--drag-x", "0px");
        transitionTimerRef.current = window.setTimeout(commitSettle, 700);
      }
    }
  }, [total, commitSettle, detachWindowEvents, startDebugSession, startDebugFrameMonitor]);

  const handlePointerDown = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (!hasMultiple) return;
    if (!e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;

    if ((e.target as HTMLElement)?.closest("button")) return;

    if (phaseRef.current.kind === "settling") {
      phaseRef.current.commit();
    }
    clearTimers();
    suppressClickRef.current = false;

    if (!hasInteracted) setHasInteracted(true);

    phaseRef.current = {
      kind: "pressing",
      pointerId: e.pointerId,
      startX: e.clientX,
      lastX: e.clientX,
      lastT: performance.now(),
      velocity: 0,
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", cancelPointerDrag);
    window.addEventListener("blur", cancelPointerDrag);
  };

  const handleLinkClickCapture = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressClickRef.current = false;
      if (suppressClickTimerRef.current) {
        window.clearTimeout(suppressClickTimerRef.current);
        suppressClickTimerRef.current = null;
      }
      if (windowClickCaptureCleanupRef.current !== null) {
        windowClickCaptureCleanupRef.current();
        windowClickCaptureCleanupRef.current = null;
      }
    }
  };

  // TEMP-DEBUG
  const handleTransitionRun = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (!debugEnabledRef.current) return;
    if (e.target === e.currentTarget && e.propertyName === "transform") {
      if (debugSessionRef.current && debugSessionRef.current.m4Run === null) {
        debugSessionRef.current.m4Run = performance.now();
      }
    }
  };

  // TEMP-DEBUG
  const handleTransitionStart = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (!debugEnabledRef.current) return;
    if (e.target === e.currentTarget && e.propertyName === "transform") {
      if (debugSessionRef.current && debugSessionRef.current.m4Start === null) {
        debugSessionRef.current.m4Start = performance.now();
      }
    }
  };

  const handleTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget && e.propertyName === "transform") {
      // TEMP-DEBUG
      if (debugEnabledRef.current && debugSessionRef.current && phaseRef.current.kind === "settling" && phaseRef.current.target !== null) {
        if (debugSessionRef.current.m5 === null) {
          debugSessionRef.current.m5 = performance.now();
        }
      }
      commitSettle();
    }
  };

  const handleAnimationEnd = useCallback(() => {
    if (!hasMultiple || prefersReducedMotionRef.current) return;
    if (phaseRef.current.kind !== "idle") return;

    // TEMP-DEBUG
    const animEndNow = debugEnabledRef.current ? performance.now() : 0;

    const next = (activeRef.current + 1) % total;
    // TEMP-DEBUG
    if (debugEnabledRef.current) {
      startDebugSession("autoplay", activeRef.current, next, animEndNow);
    }

    if (loadedRef.current.has(next)) {
      goTo(next, "next");
    } else {
      autoplayPendingRef.current = true;
    }
  }, [hasMultiple, total, goTo, startDebugSession]);

  const handleSelect = (idx: number) => {
    if (!hasMultiple) return;
    if (idx === activeRef.current && pendingTargetRef.current === null) {
      setRestartKey((k) => k + 1);
      autoplayPendingRef.current = false;
      return;
    }

    // TEMP-DEBUG
    if (debugEnabledRef.current) {
      startDebugSession("click", activeRef.current, idx, performance.now());
    }

    autoplayPendingRef.current = false;
    const dir = getShortestDirection(activeRef.current, idx, total);

    if (phaseRef.current.kind !== "idle") {
      pendingTargetRef.current = { idx, direction: dir };
      setPendingTarget(idx);
      return;
    }

    pendingTargetRef.current = null;
    setPendingTarget(null);
    goTo(idx, dir);
  };

  const handleInteractionTrigger = useCallback(() => {
    if (!hasInteracted) setHasInteracted(true);
  }, [hasInteracted]);

  const showFreshBadge = nowMs !== null && isFreshPatch(publishedAt, nowMs);

  return (
    <div className="relative w-full aspect-[16/7] shrink-0">
      {showFreshBadge && (
        <div className="pointer-events-none absolute -top-1.5 -left-2 z-10">
          <TagLabel text="MAIS RECENTE" />
        </div>
      )}

      <div
        ref={containerRef}
        onMouseEnter={
          hasMultiple
            ? () => {
                handleInteractionTrigger();
                setIsHovered(true);
              }
            : undefined
        }
        onMouseLeave={hasMultiple ? () => setIsHovered(false) : undefined}
        onFocusCapture={
          hasMultiple
            ? () => {
                handleInteractionTrigger();
                setHasFocus(true);
              }
            : undefined
        }
        onBlurCapture={
          hasMultiple
            ? (e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) {
                  setHasFocus(false);
                }
              }
            : undefined
        }
        className="relative h-full w-full overflow-hidden rounded-[2px] border border-white/10 bg-[#0a0a0a]"
      >
        <Link
          ref={trackRef}
          href={patchHref}
          aria-label={title}
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
          onClickCapture={handleLinkClickCapture}
          onPointerDown={handlePointerDown}
          onLostPointerCapture={cancelPointerDrag}
          className={`lp-carousel-track absolute inset-0 block select-none touch-pan-y ${
            hasMultiple ? (isDragging ? "cursor-grabbing" : "cursor-grab") : ""
          }`}
        >
          {[...slots].sort((a, b) => a.idx - b.idx).map((slot) => {
            const { idx, offsetPct } = slot;
            const src = images[idx];
            const isSlideActive = idx === active;
            const isNeighborSlot =
              hasMultiple && (idx === nextIdx || (idx === prevIdx && hasInteracted));
            const isPreloadingNeighbor =
              !isSlideActive && isNeighborSlot && canPreloadNeighbors;
            const isPrecompositeNeighbor =
              hasMultiple &&
              !isSlideActive &&
              (idx === nextIdx || (total > 2 && idx === prevIdx && hasInteracted));
            const shouldPreComposite = isPrecompositeNeighbor && loaded.includes(idx);

            const shouldMountImg =
              !hasMultiple ||
              isSlideActive ||
              isPreloadingNeighbor ||
              visited.includes(idx) ||
              pendingTarget === idx;

            return (
              <div
                key={idx}
                data-active-slide={isSlideActive ? "true" : "false"}
                data-precomposite={shouldPreComposite ? "true" : undefined}
                onTransitionRun={isSlideActive ? handleTransitionRun : undefined} // TEMP-DEBUG
                onTransitionStart={isSlideActive ? handleTransitionStart : undefined} // TEMP-DEBUG
                onTransitionEnd={isSlideActive ? handleTransitionEnd : undefined}
                className="lp-carousel-slide absolute inset-0 h-full w-full overflow-hidden bg-[#0a0a0a]"
                style={{
                  transform: `translate3d(calc(${offsetPct}% + var(--drag-x, 0px)), 0, 0)`,
                }}
              >
                {shouldMountImg && src && (
                  <img
                    ref={registerImgRef(idx)}
                    src={src}
                    alt={idx === 0 ? title : ""}
                    loading={isPreloadingNeighbor ? "eager" : "lazy"}
                    decoding="async"
                    fetchPriority={isPreloadingNeighbor ? "low" : undefined}
                    draggable={false}
                    onLoad={(e) => decodeAndMarkLoaded(idx, e.currentTarget)}
                    className="pointer-events-none h-full w-full select-none object-cover object-[center_40%]"
                  />
                )}
              </div>
            );
          })}
        </Link>

        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-20 bg-gradient-to-b from-[#0d0d0d]/90 via-[#0d0d0d]/45 to-transparent"
        />

        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-10 bg-gradient-to-t from-black/60 to-transparent"
        />

        <div className="pointer-events-none absolute top-1 right-1 z-[3] flex flex-col items-end gap-1">
          <span
            title={dateTitle}
            className="inline-flex items-center justify-center whitespace-nowrap rounded-[3px] border border-[#f7e9d5]/20 bg-[#0a0a0a] px-1.5 py-0.5 font-deadlock text-[9px] font-black uppercase tracking-[0.1em] leading-none text-[#f7e9d5]"
          >
            {dateLabel}
          </span>
          <button
            type="button"
            onClick={() => setLightboxIndex(activeIndicatorIdx)}
            title="Ver imagem completa"
            aria-label="Ver imagem completa"
            className="pointer-events-auto inline-flex h-5 w-5 items-center justify-center rounded-[3px] border border-[#f7e9d5]/20 bg-[#0a0a0a]/90 text-[#f7e9d5]/85 transition-colors hover:border-[#f7e9d5]/50 hover:text-[#f7e9d5] cursor-pointer"
          >
            <svg
              aria-hidden
              viewBox="0 0 16 16"
              className="h-3 w-3"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M10 2h4v4M14 2l-4.5 4.5M6 14H2v-4M2 14l4.5-4.5" />
            </svg>
          </button>
        </div>

        {hasMultiple && pendingTarget === null && !prefersReducedMotion && (
          <span
            key={`${active}-${restartKey}`}
            aria-hidden
            onAnimationEnd={handleAnimationEnd}
            style={{
              animationPlayState: isPaused ? "paused" : "running",
            }}
            className="lp-carousel-progress pointer-events-none absolute top-0 left-0 h-px w-px opacity-0"
          />
        )}

        {hasMultiple && (
          <div className="pointer-events-none absolute inset-x-0 bottom-2 z-[4] flex justify-center">
            <div
              className="relative flex items-center gap-1.5"
              role="group"
              aria-label="Selecionar imagem do patch"
            >
              {images.map((src, idx) => {
                const isSelected = activeIndicatorIdx === idx;

                return (
                  <button
                    key={src}
                    type="button"
                    onClick={() => handleSelect(idx)}
                    aria-label={`Imagem ${idx + 1} de ${total}`}
                    aria-pressed={isSelected}
                    className={`group/indicator relative flex items-center justify-center px-0.5 py-0 before:content-[''] before:absolute before:-inset-y-2 before:-inset-x-0.5 ${
                      isDragging ? "pointer-events-none" : "pointer-events-auto cursor-pointer"
                    }`}
                  >
                    <span
                      className={`block h-[5px] rounded-full transition-[width,background-color] duration-300 ease-out motion-reduce:transition-none ${
                        isSelected
                          ? "w-7 bg-[var(--dl-orange)]"
                          : "w-3.5 bg-[#f7e9d5]/35 group-hover/indicator:bg-[#f7e9d5]/70"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <HomePatchImageLightbox
        images={images}
        title={title}
        index={lightboxIndex}
        onChangeIndex={setLightboxIndex}
        onClose={() => setLightboxIndex(null)}
      />
    </div>
  );
}
