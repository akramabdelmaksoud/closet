"use client";

import { create } from "zustand";
import type { ClothingItem } from "@/lib/types";

interface UiState {
  itemDialogOpen: boolean;
  editingItem: ClothingItem | null;
  /** Category to preselect when adding (e.g. "hijabs" from the Hijab Studio). */
  presetCategory: string | null;
  /** Accepts a category slug, or is used directly as a click handler. */
  openAddItem: (presetCategory?: string | unknown) => void;
  openEditItem: (item: ClothingItem) => void;
  closeItemDialog: () => void;
}

export const useUi = create<UiState>((set) => ({
  itemDialogOpen: false,
  editingItem: null,
  presetCategory: null,
  openAddItem: (presetCategory) => set({ itemDialogOpen: true, editingItem: null, presetCategory: typeof presetCategory === "string" ? presetCategory : null }),
  openEditItem: (item) => set({ itemDialogOpen: true, editingItem: item, presetCategory: null }),
  closeItemDialog: () => set({ itemDialogOpen: false }),
}));
