// states/dropdownStore.ts
import { create } from "zustand";

interface DropdownStoreState {
  globalbrands: any[];
  globalhsnCodes: any[];
  globalclassifications: any[];
  setDropdowns: (data: {
    globalbrands: any[];
    globalhsnCodes: any[];
    globalclassifications: any[];
  }) => void;
  hasLoaded: boolean;
  setHasLoaded: (loaded: boolean) => void;
}

export const useDropdownStore = create<DropdownStoreState>((set) => ({
  globalbrands: [],
  globalhsnCodes: [],
  globalclassifications: [],
  hasLoaded: false,
  setDropdowns: ({ globalbrands, globalhsnCodes, globalclassifications }) =>
    set({ globalbrands, globalhsnCodes, globalclassifications }),
  setHasLoaded: (loaded) => set({ hasLoaded: loaded }),
}));
