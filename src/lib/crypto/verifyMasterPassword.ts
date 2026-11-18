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

import { deriveMasterKey, importAesKey, base64ToUint8 } from "./deriveKey";
import { decryptData } from "./decrypt";
import type { Profile, VaultKeyPayload } from "@/types/vault";

export interface VerifiedVaultKey {
  /** Raw vault key bytes — needed to re-wrap under a new master key. */
  vaultKeyRaw: Uint8Array;
  /** The vault key imported as a usable AES-GCM CryptoKey. */
  vaultKey: CryptoKey;
}

/**
 * Derives the master key from a candidate password + the profile's stored
 * salt, then attempts to unwrap the vault key with it. If the password is
 * wrong, decryption fails and we throw a clean, user-facing error instead
 * of leaking crypto internals.
 */
export async function verifyMasterPassword(
  profile: Profile,
  password: string,
): Promise<VerifiedVaultKey> {
  const salt = base64ToUint8(profile.kdf_salt);
  const { rawKey: masterKeyRaw } = await deriveMasterKey(password, salt);
  const masterKey = await importAesKey(masterKeyRaw);

  try {
    const payload = await decryptData<VaultKeyPayload>(masterKey, {
      ciphertext: profile.encrypted_vault_key,
      iv: profile.vault_key_iv,
    });

    const vaultKeyRaw = base64ToUint8(payload.vaultKeyRaw);
    const vaultKey = await importAesKey(vaultKeyRaw);

    return { vaultKeyRaw, vaultKey };
  } catch {
    throw new Error("Incorrect master password. Please try again.");
  }
}
