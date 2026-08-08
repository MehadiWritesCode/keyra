import { create } from "zustand";

interface VaultState {
  vaultKey: CryptoKey | null;
  isUnlocked: boolean;
  setVaultKey: (key: CryptoKey) => void;
  lock: () => void;
}

export const useVaultStore = create<VaultState>((set) => ({
  vaultKey: null,
  isUnlocked: false,
  setVaultKey: (key) => set({ vaultKey: key, isUnlocked: true }),
  lock: () => set({ vaultKey: null, isUnlocked: false }),
}));
