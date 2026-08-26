import { createClient } from "@/lib/supabase/client";
import {
  deriveMasterKey,
  generateSalt,
  importAesKey,
  uint8ToBase64,
} from "./deriveKey";
import { encryptData } from "./encrypt";
import { verifyMasterPassword } from "./verifyMasterPassword";
import type { Profile } from "@/types/vault";

/**
 * Changes the vault's master password.
 *
 * Important: vault items are encrypted with a separate, randomly-generated
 * "vault key" — the master password only wraps (encrypts) that vault key,
 * it never touches item data directly. So changing the master password
 * does NOT require re-encrypting every vault item; it only requires
 * re-wrapping the *same* vault key under a freshly-derived master key with
 * a new salt. This is fast and safe even for a large vault.
 *
 * Returns the (unchanged) vault key so the caller can keep the session
 * unlocked without forcing a re-login.
 */
export async function changeMasterPassword(
  profile: Profile,
  currentPassword: string,
  newPassword: string,
): Promise<CryptoKey> {
  // Throws "Incorrect master password" if currentPassword is wrong — this
  // doubles as our verification step.
  const { vaultKeyRaw, vaultKey } = await verifyMasterPassword(
    profile,
    currentPassword,
  );

  const newSalt = generateSalt();
  const { rawKey: newMasterKeyRaw } = await deriveMasterKey(
    newPassword,
    newSalt,
  );
  const newMasterKey = await importAesKey(newMasterKeyRaw);

  const wrapped = await encryptData(newMasterKey, {
    vaultKeyRaw: uint8ToBase64(vaultKeyRaw),
  });

  const supabase = createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      kdf_salt: uint8ToBase64(newSalt),
      encrypted_vault_key: wrapped.ciphertext,
      vault_key_iv: wrapped.iv,
    })
    .eq("id", profile.id);

  if (error) throw error;

  return vaultKey;
}
