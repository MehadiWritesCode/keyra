import { createClient } from "@/lib/supabase/client";
import { decryptData } from "@/lib/crypto/decrypt";
import { verifyMasterPassword } from "@/lib/crypto/verifyMasterPassword";
import type { Profile, DecryptedVaultItem } from "@/types/vault";

type SupabaseClient = ReturnType<typeof createClient>;

interface VaultItemRow {
  id: string;
  encrypted_data: string;
  iv: string;
}

/**
 * Deletes every vault item, folder, and attachment file belonging to the
 * current user. Attachments are removed from Storage first (their paths
 * only exist inside the encrypted item payloads, so each row has to be
 * decrypted to find them) before the database rows are deleted.
 */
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

  // PostgREST requires an explicit filter on delete — `.not("id", "is", null)`
  // matches every row while satisfying that requirement. RLS already scopes
  // every query here to the signed-in user.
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

/**
 * "Delete account" — wipes all vault data, then resets this user's profile
 * row (clearing the KDF salt / wrapped vault key so the account looks
 * freshly-registered) and signs out.
 *
 * Note: this removes everything Keyra itself controls with the anon key.
 * It does not delete the underlying Supabase Auth identity (e.g. the
 * Google account link) — that requires a service-role/admin call, which
 * isn't something the browser client can do. If full account deletion is
 * needed, add a small server-side (edge function) endpoint that calls
 * `supabase.auth.admin.deleteUser(userId)` and have this function call it
 * after `wipeVaultData` succeeds.
 */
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

  await supabase.auth.signOut();
}
