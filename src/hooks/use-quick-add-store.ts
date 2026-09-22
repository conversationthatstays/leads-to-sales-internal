import { create } from "zustand";

export type QuickAddType = "lead" | "customer" | "task" | "opportunity" | "quotation" | null;

interface QuickAddState {
  type: QuickAddType;
  open: (type: Exclude<QuickAddType, null>) => void;
  close: () => void;
}

export const useQuickAddStore = create<QuickAddState>((set) => ({
  type: null,
  open: (type) => set({ type }),
  close: () => set({ type: null }),
}));
