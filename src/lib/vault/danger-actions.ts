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

import { createClient } from "@/lib/supabase/client";
import { decryptData } from "@/lib/crypto/decrypt";
import { verifyMasterPassword } from "@/lib/crypto/verifyMasterPassword";
import { removeBiometricUnlock } from "@/lib/crypto/biometric";
import type { Profile, DecryptedVaultItem } from "@/types/vault";

type SupabaseClient = ReturnType<typeof createClient>;

interface VaultItemRow {
  id: string;
  encrypted_data: string;
  iv: string;
}

async function wipeVaultData(
  supabase: SupabaseClient,
  vaultKey: CryptoKey,
): Promise<void> {
  const { data: rows, error: fetchError } = await supabase
    .from("vault_items")
    .select("id, encrypted_data, iv");
  if (fetchError) throw fetchError;

  const storagePaths: string[] = [];
  for (const row of (rows ?? []) as VaultItemRow[]) {
    try {
      const item = await decryptData<DecryptedVaultItem>(vaultKey, {
        ciphertext: row.encrypted_data,
        iv: row.iv,
      });
      for (const attachment of item.attachments ?? []) {
        storagePaths.push(attachment.storagePath);
      }
    } catch {
      // A row we can't decrypt still gets deleted below — we just can't
      // clean up any attachment it might reference.
    }
  }

  if (storagePaths.length > 0) {
    const { error: storageError } = await supabase.storage
      .from("vault-attachments")
      .remove(storagePaths);
    if (storageError) throw storageError;
  }

  const { error: itemsError } = await supabase
    .from("vault_items")
    .delete()
    .not("id", "is", null);
  if (itemsError) throw itemsError;

  const { error: foldersError } = await supabase
    .from("folders")
    .delete()
    .not("id", "is", null);
  if (foldersError) throw foldersError;
}

/**
 * "Clear vault data" — wipes every item, folder, and attachment, but keeps
 * the account and its master password / encryption setup intact.
 */
export async function clearVaultData(
  profile: Profile,
  password: string,
): Promise<void> {
  const { vaultKey } = await verifyMasterPassword(profile, password);
  const supabase = createClient();
  await wipeVaultData(supabase, vaultKey);
}

export async function deleteAccount(
  profile: Profile,
  password: string,
): Promise<void> {
  const { vaultKey } = await verifyMasterPassword(profile, password);
  const supabase = createClient();

  await wipeVaultData(supabase, vaultKey);

  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      kdf_salt: "",
      encrypted_vault_key: "",
      vault_key_iv: "",
    })
    .eq("id", profile.id);
  if (profileError) throw profileError;

  await removeBiometricUnlock(profile.id);

  await supabase.auth.signOut();
}
