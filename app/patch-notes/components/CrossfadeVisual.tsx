"use client";

import { useState, useEffect, type CSSProperties } from "react";

export function CrossfadeVisual({
  url,
  className,
  imgClassName = "",
  animateClass = "",
  smokeColor,
  horizontalFade = false,
  scale = 1,
}: {
  url: string;
  className?: string;
  imgClassName?: string;
  animateClass?: string;
  smokeColor?: string;
  horizontalFade?: boolean;
  scale?: number;
}) {
  const [mounted, setMounted] = useState(false);
  const [currentUrl, setCurrentUrl] = useState(url);
  const [prevUrl, setPrevUrl] = useState<string | null>(null);
  const [fadeIn, setFadeIn] = useState(true);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    if (url !== currentUrl) {
      setPrevUrl(currentUrl);
      setCurrentUrl(url);
      setFadeIn(false);

      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setFadeIn(true);
        });
      });

      const timer = setTimeout(() => {
        setPrevUrl(null);
      }, 750);

      return () => {
        cancelAnimationFrame(raf);
        clearTimeout(timer);
      };
    }
  }, [url, currentUrl, mounted]);

  const horizontalFadeStyle: CSSProperties | undefined = horizontalFade
    ? {
        WebkitMaskImage:
          "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.55) 5%, black 13%, black 87%, rgba(0,0,0,0.55) 95%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%)",
        maskImage:
          "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.55) 5%, black 13%, black 87%, rgba(0,0,0,0.55) 95%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%)",
        WebkitMaskComposite: "source-in",
        maskComposite: "intersect",
        WebkitMaskRepeat: "no-repeat, no-repeat",
        maskRepeat: "no-repeat, no-repeat",
        WebkitMaskSize: "100% 100%, 100% 100%",
        maskSize: "100% 100%, 100% 100%",
      }
    : undefined;

  const renderLayer = (src: string, keyPrefix: string, visible: boolean, isPrev: boolean) => (
    <div
      key={`${keyPrefix}-${src}`}
      aria-hidden={isPrev || undefined}
      className={`${
        horizontalFade
          ? isPrev
            ? "pointer-events-none absolute inset-y-0 right-0 h-full max-w-full"
            : "relative h-full max-w-full"
          : isPrev
            ? "absolute inset-0"
            : "relative h-full w-full"
      } transition-opacity duration-700 ease-in-out ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      {smokeColor && (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-70"
            style={{
              filter: `drop-shadow(0 0 20px color-mix(in srgb, ${smokeColor} 72%, transparent)) drop-shadow(0 0 9px color-mix(in srgb, ${smokeColor} 58%, transparent)) blur(10px)`,
              ...(scale && scale !== 1 ? { transform: `scale(${scale})` } : {}),
            }}
          >
            <img
              src={src}
              alt=""
              aria-hidden
              suppressHydrationWarning
              className={`h-full w-full object-contain ${imgClassName} ${animateClass}`}
              style={horizontalFadeStyle}
            />
          </div>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-80"
            style={{
              filter: `drop-shadow(0 0 5px color-mix(in srgb, ${smokeColor} 85%, transparent)) drop-shadow(0 0 12px color-mix(in srgb, ${smokeColor} 55%, transparent)) blur(3.5px)`,
              ...(scale && scale !== 1 ? { transform: `scale(${scale})` } : {}),
            }}
          >
            <img
              src={src}
              alt=""
              aria-hidden
              suppressHydrationWarning
              className={`h-full w-full object-contain ${imgClassName} ${animateClass}`}
              style={horizontalFadeStyle}
            />
          </div>
        </>
      )}
      <div
        className={`relative z-[1] ${
          horizontalFade ? "h-full max-w-full" : "h-full w-full"
        }`}
        style={
          smokeColor || (scale && scale !== 1)
            ? {
                filter: smokeColor
                  ? `drop-shadow(0 0 6px color-mix(in srgb, ${smokeColor} 40%, transparent)) drop-shadow(0 6px 16px rgba(0,0,0,0.92))`
                  : undefined,
                transform: scale && scale !== 1 ? `scale(${scale})` : undefined,
              }
            : undefined
        }
      >
        <img
          src={src}
          alt=""
          loading={isPrev ? undefined : "lazy"}
          aria-hidden={isPrev || undefined}
          suppressHydrationWarning
          className={`${
            horizontalFade ? "block h-full w-auto max-w-full" : "h-full w-full"
          } object-contain ${imgClassName} ${animateClass}`}
          style={{
            ...(smokeColor ? { filter: "brightness(1.1) contrast(1.05)" } : {}),
            ...horizontalFadeStyle,
          }}
        />
      </div>
    </div>
  );

  // No servidor, renderizamos apenas a camada atual de forma estática
  // No cliente, após montar, habilitamos o sistema de crossfade
  const displayUrl = mounted ? currentUrl : url;

  return (
    <div
      className={`relative ${
        horizontalFade ? "flex items-center justify-end" : ""
      } ${className ?? ""}`}
    >
      {mounted && prevUrl && renderLayer(prevUrl, "prev", !fadeIn, true)}
      {renderLayer(displayUrl, "curr", fadeIn, false)}
    </div>
  );
}
