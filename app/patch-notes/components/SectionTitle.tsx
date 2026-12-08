"use client";

interface SectionTitleProps {
  title: string;
}

export function SectionTitle({ title }: SectionTitleProps) {
  return (
    <div className="-translate-y-1/2 relative z-20 flex items-center gap-4 px-2 py-1 select-none pointer-events-none">
      <div
        className="h-px flex-1"
        style={{
          background:
            "linear-gradient(to left, color-mix(in srgb, var(--lane, #60cde3) 80%, transparent), rgba(244,239,230,0.15) 50%, transparent)",
        }}
      />
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden
          className="h-2 w-2 shrink-0 rotate-45 rounded-[1px]"
          style={{
            backgroundColor: "var(--lane, #60cde3)",
            boxShadow: "0 0 10px var(--lane, #60cde3)",
          }}
        />
        <h3 className="font-deadlock font-title-official text-2xl sm:text-3xl font-black uppercase tracking-[0.18em] text-[#f4efe6] drop-shadow-[0_2px_16px_rgba(0,0,0,0.95)]">
          {title}
        </h3>
        <span
          aria-hidden
          className="h-2 w-2 shrink-0 rotate-45 rounded-[1px]"
          style={{
            backgroundColor: "var(--lane, #60cde3)",
            boxShadow: "0 0 10px var(--lane, #60cde3)",
          }}
        />
      </div>
      <div
        className="h-px flex-1"
        style={{
          background:
            "linear-gradient(to right, color-mix(in srgb, var(--lane, #60cde3) 80%, transparent), rgba(244,239,230,0.15) 50%, transparent)",
        }}
      />
    </div>
  );
}
