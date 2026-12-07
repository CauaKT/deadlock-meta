import React from "react";

interface TagLabelProps {
  text: string;
  subtitle?: string;
  className?: string;
}

export function TagLabel({ text, subtitle, className = "" }: TagLabelProps) {
  return (
    <div className={`relative inline-flex flex-col items-center -rotate-2 select-none ${className}`}>
      {subtitle && (
        <span className="mb-0.5 text-[9px] font-black uppercase tracking-[0.15em] text-[#d95b2a] drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
          {subtitle}
        </span>
      )}
      <div className="bg-[#d95b2a] px-3 py-1 shadow-[4px_4px_0_rgba(0,0,0,0.2)]">
        <span className="font-deadlock text-xs font-black uppercase tracking-wider text-[#f4efe6]">
          {text}
        </span>
      </div>
    </div>
  );
}

