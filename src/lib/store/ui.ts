"use client";

import { create } from "zustand";
import type { ClothingItem } from "@/lib/types";

interface UiState {
  itemDialogOpen: boolean;
  editingItem: ClothingItem | null;
  openAddItem: () => void;
  openEditItem: (item: ClothingItem) => void;
  closeItemDialog: () => void;
}

export const useUi = create<UiState>((set) => ({
  itemDialogOpen: false,
  editingItem: null,
  openAddItem: () => set({ itemDialogOpen: true, editingItem: null }),
  openEditItem: (item) => set({ itemDialogOpen: true, editingItem: item }),
  closeItemDialog: () => set({ itemDialogOpen: false }),
}));
