"use client";

import { create } from "zustand";
import { setCatalogSkills } from "./content";
import type { Skill } from "./types";

interface CatalogSyncState {
  version: number;
  bump: () => void;
}

export const useCatalogVersion = create<CatalogSyncState>((set) => ({
  version: 0,
  bump: () => set((state) => ({ version: state.version + 1 })),
}));

export function applyRemoteCatalog(skills: Skill[]) {
  if (!Array.isArray(skills) || skills.length === 0) return;
  setCatalogSkills(skills);
  useCatalogVersion.getState().bump();
}
