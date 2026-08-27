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

export async function changeMasterPassword(
  profile: Profile,
  currentPassword: string,
  newPassword: string,
): Promise<{ vaultKey: CryptoKey; vaultKeyRaw: Uint8Array }> {
  // Throws "Incorrect master password" if currentPassword is wrong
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

  return { vaultKey, vaultKeyRaw };
}
