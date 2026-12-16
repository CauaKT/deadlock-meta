export interface SiteUpdate {
  id: string;
  date: string; /* AAAA-MM-DD */
  title: string;
  description: string;
  items?: string[];
}

export const SITE_UPDATES: SiteUpdate[] = [
  {
    id: "2026-12-14-home-reorganizada",
    date: "2026-12-14",
    title: "Home reorganizada",
    description:
      "Leaderboard global com top 10, novas posições dos cards e a seção Atualizações do site.",
  },
  {
    id: "2026-12-10-busca-digitavel-na-barra",
    date: "2026-12-10",
    title: "Busca digitável na barra",
    description:
      "No computador, a busca da barra superior é digitável e mostra os resultados na hora. Ctrl K foca o campo.",
  },
  {
    id: "2026-12-09-nova-barra-superior",
    date: "2026-12-09",
    title: "Nova barra superior",
    description:
      "Barra no topo com logo, busca global, notificações e conta. A sidebar fica abaixo dela.",
  },
  {
    id: "2026-12-08-caixa-nos-cards-do-patch-notes",
    date: "2026-12-08",
    title: "Caixa nos cards do Patch Notes",
    description:
      "Os bullets dos cards de tópico agora ficam dentro de uma caixa, no mesmo estilo dos cards de herói.",
  },
];
