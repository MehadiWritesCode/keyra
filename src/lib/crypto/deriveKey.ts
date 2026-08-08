import argon2 from "argon2-browser";

export interface DerivedKeyResult {
  rawKey: Uint8Array;
  saltBase64: string;
}

export function generateSalt(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(16));
}

export function uint8ToBase64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}

export function base64ToUint8(base64: string): Uint8Array {
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

/**
 * @param masterPassword
 * @param salt
 */
export async function deriveMasterKey(
  masterPassword: string,
  salt: Uint8Array,
): Promise<DerivedKeyResult> {
  const result = await argon2.hash({
    pass: masterPassword,
    salt,
    type: argon2.ArgonType.Argon2id,
    hashLen: 32, // 32 bytes = AES-256 key length
    time: 3, // iterations
    mem: 65536, // 64 MB — brute-force costly
    parallelism: 1,
  });

  return {
    rawKey: result.hash,
    saltBase64: uint8ToBase64(salt),
  };
}

export async function importAesKey(rawKey: Uint8Array): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", rawKey, { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
}
