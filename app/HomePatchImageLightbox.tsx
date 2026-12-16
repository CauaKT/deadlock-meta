"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const emptySubscribe = () => () => {};

interface HomePatchImageLightboxProps {
  images: string[];
  title: string;
  index: number | null;
  onChangeIndex: (idx: number) => void;
  onClose: () => void;
}

export function HomePatchImageLightbox({
  images,
  title,
  index,
  onChangeIndex,
  onClose,
}: HomePatchImageLightboxProps) {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const total = images.length;
  const isOpen = index !== null && total > 0;
  const safeIndex = isOpen ? ((index % total) + total) % total : 0;
  const src = isOpen ? images[safeIndex] : "";

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (total > 1 && e.key === "ArrowRight") {
        e.preventDefault();
        onChangeIndex((safeIndex + 1) % total);
      } else if (total > 1 && e.key === "ArrowLeft") {
        e.preventDefault();
        onChangeIndex((safeIndex - 1 + total) % total);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, safeIndex, total, onChangeIndex, onClose]);

  if (!mounted || !isOpen || !src) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Imagem ampliada: ${title}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-black/88 p-4 sm:p-6 backdrop-blur-sm"
    >
      <div className="relative flex max-h-full max-w-full flex-col items-center gap-3">
        <div className="flex w-full items-center justify-between gap-4">
          <div className="min-w-0 flex items-center gap-2.5">
            <span className="truncate font-deadlock text-xs sm:text-sm font-black uppercase tracking-wider text-[#f7e9d5]">
              {title}
            </span>
            {total > 1 && (
              <span className="shrink-0 rounded-[3px] border border-white/15 bg-[#0a0a0a] px-2 py-0.5 font-mono text-[10px] font-bold text-neutral-300">
                {safeIndex + 1} / {total}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar imagem ampliada"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-white/15 bg-[#0a0a0a] text-[#f7e9d5]/80 transition-colors hover:border-[#d95b2a]/70 hover:text-[#f7e9d5] cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="relative flex items-center justify-center">
          {total > 1 && (
            <button
              type="button"
              onClick={() => onChangeIndex((safeIndex - 1 + total) % total)}
              aria-label="Imagem anterior"
              className="absolute left-2 sm:left-3 z-10 flex h-9 w-9 items-center justify-center rounded-[4px] border border-white/15 bg-[#0a0a0a]/85 text-[#f7e9d5]/85 transition-colors hover:border-[#d95b2a]/70 hover:text-[#f7e9d5] cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
          )}

          <img
            src={src}
            alt={title}
            className="max-h-[82vh] max-w-[92vw] w-auto h-auto rounded-[4px] border border-white/12 bg-[#0a0a0a] object-contain shadow-[0_24px_64px_rgba(0,0,0,0.9)]"
          />

          {total > 1 && (
            <button
              type="button"
              onClick={() => onChangeIndex((safeIndex + 1) % total)}
              aria-label="Próxima imagem"
              className="absolute right-2 sm:right-3 z-10 flex h-9 w-9 items-center justify-center rounded-[4px] border border-white/15 bg-[#0a0a0a]/85 text-[#f7e9d5]/85 transition-colors hover:border-[#d95b2a]/70 hover:text-[#f7e9d5] cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
