import type { Metadata } from "next";
import { fetchShopItems } from "@/lib/deadlock";
import ItemsCatalog from "./ItemsCatalog";

export const instant = false;
export const metadata: Metadata = {
  title: "LockPro • Itens de Deadlock",
  description: "Catálogo dos itens da loja de Deadlock, carregado da Deadlock API.",
};

export default async function ItemsPage() {
  const [items] = await Promise.all([
    fetchShopItems(),
    new Promise((resolve) => setTimeout(resolve, 1500)),
  ]);

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-10">
      <header className="mb-8 border-b border-[#f7e9d5]/12 pb-6">
        <p className="font-oracle text-[11px] font-semibold uppercase tracking-[0.24em] text-[#ffe14d]">
          Suprimentos da Loja
        </p>
        <h1 className="font-title-official text-3xl md:text-5xl font-black tracking-tight text-[#f7e9d5] mt-1">
          Deadlock <span className="text-[#d95b2a]">Itens</span>
        </h1>
        <p className="text-[#f7e9d5]/60 text-xs md:text-sm max-w-xl font-medium tracking-wide mt-2">
          Todos os itens da loja por categoria e tier, carregados da Deadlock API, uma API comunitária não oficial.
        </p>
      </header>

      {items.length === 0 ? (
        <p className="text-sm text-rose-400">
          Não foi possível carregar os itens agora. Tente novamente em alguns minutos.
        </p>
      ) : (
        <ItemsCatalog items={items} />
      )}
    </div>
  );
}