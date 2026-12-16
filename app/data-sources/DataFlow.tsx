export default function DataFlow() {
  return (
    <div className="flex flex-col md:flex-row items-center justify-between gap-4 md:gap-2">
      <FlowBox title="Fontes Externas" desc="APIs, Wiki, Steam News" />
      <FlowArrow className="rotate-90 md:rotate-0" />
      <FlowBox title="LockPro API" desc="Cache (Neon) & IA (Tradução)" isCenter />
      <FlowArrow className="rotate-90 md:rotate-0" />
      <FlowBox title="LockPro Web" desc="Interface & Comunidade" />
    </div>
  );
}

function FlowBox({ title, desc, isCenter }: { title: string; desc: string; isCenter?: boolean }) {
  return (
    <div className={`flex-1 w-full p-4 rounded-[4px] border ${isCenter ? "border-[#d95b2a]/30 bg-[#d95b2a]/5" : "border-white/8 bg-[#0a0a0a]"} text-center space-y-1`}>
      <h4 className="font-deadlock text-xs font-black uppercase tracking-wider text-[#f7e9d5]">
        {title}
      </h4>
      <p className="text-[10px] text-neutral-500 font-medium">
        {desc}
      </p>
    </div>
  );
}

function FlowArrow({ className }: { className?: string }) {
  return (
    <div className={`text-white/10 ${className}`}>
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M5 12h14m-7-7l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
