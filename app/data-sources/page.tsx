import type { Metadata } from "next";
import { connection } from "next/server";
import { DATA_SOURCES_CONFIG, type ExternalStatusPayload } from "./DataSourcesShared";
import SourcesAccordion, { BackButton } from "./SourcesAccordion";
import { TACTICAL_PLATE_CLASS } from "@/components/ui/TacticalPlate";
import DataFlow from "./DataFlow";
import InternalDataCards from "./InternalDataCards";

export const instant = false;

export const metadata: Metadata = {
  title: "LockPro • Fontes de Dados & Transparência",
  description:
    "Detalhamento de todas as fontes de dados, APIs, frequência de atualização, limitações conhecidas e tratamento de dados pessoais (LGPD) no LockPro.",
};

async function fetchCacheStatus(): Promise<ExternalStatusPayload | null> {
  await connection();
  const base = (
    process.env.API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:3001"
  ).replace(/\/+$/, "");

  try {
    const res = await fetch(`${base}/external-data/status`, {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    return (await res.json()) as ExternalStatusPayload;
  } catch {
    return null;
  }
}

export default async function DataSourcesPage() {
  const status = await fetchCacheStatus();
  
  const lastUpdatedLabel = status?.lastUpdatedAt
    ? new Date(status.lastUpdatedAt).toLocaleString("pt-BR", {
        dateStyle: "short",
        timeStyle: "short",
      })
    : "—";

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-10 text-left">
      <header className="space-y-3">
        <BackButton />
        <div className="flex flex-col gap-1">
          <h1 className="font-deadlock font-title-official text-3xl md:text-5xl font-black tracking-tight text-[#f7e9d5]">
            FONTES DE <span className="text-[#d95b2a]">DADOS</span>
          </h1>
          <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-neutral-500 font-bold">
            Transparência & Metodologia
          </p>
        </div>
        <p className="text-neutral-400 text-xs md:text-sm max-w-3xl leading-relaxed">
          O LockPro é um projeto comunitário não oficial. Consolidamos dados de APIs públicas, 
          Wiki e metadados de partidas para fornecer as estatísticas mais precisas do Deadlock.
        </p>
      </header>

      {/* Faixa de Status */}
      <div className="flex flex-wrap gap-2.5">
        <StatusChip label="Cache PostgreSQL" value={status ? `${status.cachedEntries ?? 0} registros` : "—"} />
        <StatusChip label="Última Sincronização" value={lastUpdatedLabel} />
        <StatusChip label="Snapshot Ranking" value={DATA_SOURCES_CONFIG.automation.leaderboardSnapshot} />
        <StatusChip 
          label="Status da API" 
          value={status ? "Operacional" : "Indisponível / Cold Start"} 
          isStatus 
          isError={!status} 
        />
      </div>

      <section className="space-y-4">
        <SectionTitle title="Como os Dados Chegam" />
        <DataFlow />
      </section>

      <section className="space-y-4">
        <SectionTitle title="Fontes de Dados Externas" />
        <SourcesAccordion />
      </section>

      <section className="space-y-4">
        <SectionTitle title="Criado no LockPro" />
        <InternalDataCards />
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className={`${TACTICAL_PLATE_CLASS} bg-[#0a0a0a] border-white/8 p-5 space-y-3`}>
          <div className="flex items-center gap-2.5 border-b border-white/5 pb-2.5">
            <div className="w-1 h-3.5 bg-[#d95b2a]" />
            <h3 className="font-deadlock text-xs md:text-sm font-black uppercase tracking-wider text-[#f7e9d5]">
              Limitações Conhecidas
            </h3>
          </div>
          <ul className="space-y-3 text-xs text-neutral-400 leading-relaxed list-none">
            <li className="flex gap-2.5">
              <span className="text-[#d95b2a] font-bold">•</span>
              <span>
                <strong>Amostra mínima:</strong> A Tier List exige pelo menos{" "}
                <span className="text-[#f7e9d5] font-semibold">{DATA_SOURCES_CONFIG.minMatches.toLocaleString("pt-BR")} partidas</span> por herói 
                no recorte selecionado para garantir relevância estatística.
              </span>
            </li>
            <li className="flex gap-2.5">
              <span className="text-[#d95b2a] font-bold">•</span>
              <span>
                <strong>Privacidade Steam:</strong> Jogadores com histórico de partidas privado na Steam 
                não têm suas estatísticas indexadas ou consolidadas via API.
              </span>
            </li>
            <li className="flex gap-2.5">
              <span className="text-[#d95b2a] font-bold">•</span>
              <span>
                <strong>Cache Stale:</strong> Em caso de falha de rotas externas, o site exibe o último dado 
                válido persistido em banco de dados até a recuperação da conexão.
              </span>
            </li>
          </ul>
        </div>

        <div className={`${TACTICAL_PLATE_CLASS} bg-[#0a0a0a] border-white/8 p-5 space-y-3`}>
          <div className="flex items-center gap-2.5 border-b border-white/5 pb-2.5">
            <div className="w-1 h-3.5 bg-[#d95b2a]" />
            <h3 className="font-deadlock text-xs md:text-sm font-black uppercase tracking-wider text-[#f7e9d5]">
              Privacidade & Segurança (LGPD)
            </h3>
          </div>
          <ul className="space-y-3 text-xs text-neutral-400 leading-relaxed list-none">
            <li className="flex gap-2.5">
              <span className="text-[#d95b2a] font-bold">•</span>
              <span>
                <strong>Sessão Segura:</strong> Autenticação gerenciada via cookie <code>httpOnly</code> em 
                contexto seguro (<code>lockpro_session</code>).
              </span>
            </li>
            <li className="flex gap-2.5">
              <span className="text-[#d95b2a] font-bold">•</span>
              <span>
                <strong>Minimização de Dados:</strong> Endereços de e-mail nunca são expostos em rotas públicas. 
                Utilizamos <code>@handles</code> únicos para identificação.
              </span>
            </li>
            <li className="flex gap-2.5">
              <span className="text-[#d95b2a] font-bold">•</span>
              <span>
                <strong>Direito ao Esquecimento:</strong> O vínculo com a Steam é opcional. Você pode 
                excluir sua conta e dados gerados permanentemente no painel de perfil.
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-3">
      <h2 className="font-deadlock text-base md:text-lg font-black uppercase tracking-widest text-[#f7e9d5]">
        {title}
      </h2>
      <div className="h-px flex-1 bg-white/5" />
    </div>
  );
}

function StatusChip({ label, value, isStatus, isError }: { label: string; value: string; isStatus?: boolean; isError?: boolean }) {
  return (
    <div className="bg-[#0a0a0a] border border-white/8 rounded-[3px] px-3 py-1.5 flex flex-col gap-0.5">
      <span className="font-mono text-[8px] uppercase tracking-wider text-neutral-500 font-bold">
        {label}
      </span>
      <div className="flex items-center gap-1.5">
        {isStatus && (
          <div className={`w-1.5 h-1.5 rounded-full ${isError ? "bg-red-500" : "bg-emerald-500"}`} />
        )}
        <span className="font-mono text-[10px] md:text-[11px] font-bold text-white/90">
          {value}
        </span>
      </div>
    </div>
  );
}
