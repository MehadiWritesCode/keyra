import { create } from "zustand";

interface VaultState {
  vaultKey: CryptoKey | null;

  vaultKeyRaw: Uint8Array | null;
  isUnlocked: boolean;
  setVaultKey: (key: CryptoKey, raw?: Uint8Array | null) => void;
  lock: () => void;
}

export const useVaultStore = create<VaultState>((set) => ({
  vaultKey: null,
  vaultKeyRaw: null,
  isUnlocked: false,
  setVaultKey: (key, raw = null) =>
    set({ vaultKey: key, vaultKeyRaw: raw, isUnlocked: true }),
  lock: () => set({ vaultKey: null, vaultKeyRaw: null, isUnlocked: false }),
}));
