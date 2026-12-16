import { INTERNAL_DATA_MODELS } from "./DataSourcesShared";

export default function InternalDataCards() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {INTERNAL_DATA_MODELS.map((model) => (
        <div key={model.id} className="bg-[#0a0a0a] border border-white/8 rounded-[4px] p-4 flex gap-4 hover:border-white/20 transition-colors">
          <div className="shrink-0 w-8 h-8 rounded-[4px] bg-[#111] border border-white/5 flex items-center justify-center text-[#d95b2a]">
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d={model.icon} />
            </svg>
          </div>
          <div className="space-y-1 text-left">
            <h4 className="font-deadlock text-xs font-black uppercase tracking-wider text-[#f7e9d5]">
              {model.name}
            </h4>
            <p className="text-[10px] text-neutral-500 leading-relaxed font-medium">
              {model.description}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
