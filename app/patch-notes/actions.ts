"use server";

import { fetchHeroAbilitiesFull } from "@/lib/deadlock";

export async function getHeroAbilities(heroId: number, items?: Record<string, string>) {
  return fetchHeroAbilitiesFull(heroId, items);
}
