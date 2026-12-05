export type PatchBandKind = "nerf" | "adj" | "buff" | "new";

export interface ImpactCounters {
  buffs: number;
  nerfs: number;
  adjs: number;
  fixes: number;
}
