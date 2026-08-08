import type { EncryptedPayload } from "./encrypt";

export async function decryptData<T = unknown>(
  key: CryptoKey,
  payload: EncryptedPayload,
): Promise<T> {
  const ciphertext = base64ToBuffer(payload.ciphertext);
  const iv = base64ToBuffer(payload.iv);

  try {
    const plainBuffer = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: new Uint8Array(iv) },
      key,
      ciphertext,
    );
    const decoded = new TextDecoder().decode(plainBuffer);
    return JSON.parse(decoded) as T;
  } catch (err) {
    throw new Error(
      "Decryption failed — ভুল মাস্টার পাসওয়ার্ড অথবা corrupted data",
    );
  }
}

function base64ToBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}
