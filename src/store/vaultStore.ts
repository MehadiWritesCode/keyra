/*
 * Keyra - A personal, zero-knowledge password manager
 * Copyright (C) 2026 Md. Mehadi Hasan
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Licensed under the GNU AGPL-3.0-only, with additional terms under
 * Section 7 of the AGPL-3.0. See LICENSE and NOTICE for details.
 *
 * Original Author: Md. Mehadi Hasan
 */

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
