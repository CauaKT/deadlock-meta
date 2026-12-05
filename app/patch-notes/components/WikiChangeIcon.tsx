import type { WikiHeroChangeKind } from "../patchShared";

export function WikiChangeIcon({
  kind,
  className = "h-3.5 w-3.5 shrink-0",
}: {
  kind: WikiHeroChangeKind | "items" | "other";
  className?: string;
}) {
  if (kind === "nerf") {
    return (
      <svg aria-hidden viewBox="0 0 12 12" className={className} fill="currentColor">
        <path d="M6 10 1 2h10L6 10Z" />
      </svg>
    );
  }
  if (kind === "buff") {
    return (
      <svg aria-hidden viewBox="0 0 12 12" className={className} fill="currentColor">
        <path d="M6 2 11 10H1L6 2Z" />
      </svg>
    );
  }
  if (kind === "adj") {
    return (
      <svg aria-hidden viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2.5 5.5h9.5l-2.2-2.2" />
        <path d="M13.5 10.5H4l2.2 2.2" />
      </svg>
    );
  }
  if (kind === "fix") {
    return (
      <svg aria-hidden viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10.4 2.4a3.8 3.8 0 0 0-4.9 4.9L2.2 10.6a1.4 1.4 0 0 0 2 2l3.3-3.3a3.8 3.8 0 0 0 4.9-4.9l-2.1 2.1-1.8-.4-.4-1.8 2.3-1.9Z" />
      </svg>
    );
  }
  if (kind === "new") {
    return (
      <svg aria-hidden viewBox="0 0 16 16" className={className} fill="currentColor">
        <path d="M8 1.2 9.8 6.2 14.8 8 9.8 9.8 8 14.8 6.2 9.8 1.2 8 6.2 6.2 8 1.2Z" />
      </svg>
    );
  }
  if (kind === "items") {
    return (
      <svg aria-hidden viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="8" cy="8" r="2.2" />
        <path d="M8 1.6v1.5M8 12.9v1.5M1.6 8h1.5M12.9 8h1.5M3.5 3.5l1.1 1.1M11.4 11.4l1.1 1.1M12.5 3.5l-1.1 1.1M4.6 11.4l-1.1 1.1" />
      </svg>
    );
  }
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={className} fill="currentColor">
      <circle cx="8" cy="8" r="4" />
    </svg>
  );
}
