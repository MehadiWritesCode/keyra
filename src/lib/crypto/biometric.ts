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

import { encryptData } from "./encrypt";
import { decryptData } from "./decrypt";
import { importAesKey, uint8ToBase64, base64ToUint8 } from "./deriveKey";
import {
  getBiometricCredential,
  saveBiometricCredential,
  deleteBiometricCredential,
} from "@/lib/offline/db";

const HKDF_INFO = new TextEncoder().encode("keyra-biometric-wrap-v1");
const RP_NAME = "Keyra";

export class BiometricUnsupportedError extends Error {
  constructor(
    message = "Biometric unlock isn't supported on this device or browser.",
  ) {
    super(message);
    this.name = "BiometricUnsupportedError";
  }
}

function bufToBase64(buf: ArrayBuffer): string {
  return uint8ToBase64(new Uint8Array(buf));
}

function base64ToBuf(b64: string): ArrayBuffer {
  return base64ToUint8(b64).buffer as ArrayBuffer;
}

type PrfExtensionResults = {
  prf?: { enabled?: boolean; results?: { first?: ArrayBuffer } };
};

export async function isPlatformBiometricAvailable(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (!window.PublicKeyCredential) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

const AUTO_PROMPT_KEY = "keyra-biometric-autoprompt";

/**
 * Whether the biometric prompt should open by itself on the unlock screen.
 * Stored per device/browser (localStorage). Defaults to ON.
 */
export function getAutoPromptPreference(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(AUTO_PROMPT_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setAutoPromptPreference(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(AUTO_PROMPT_KEY, enabled ? "on" : "off");
  } catch {
    // storage unavailable — the default (on) simply applies
  }
}

/** Whether this account already has a biometric unlock set up on THIS device. */
export async function hasBiometricUnlock(userId: string): Promise<boolean> {
  const record = await getBiometricCredential(userId);
  return record !== null;
}

async function deriveWrappingKey(secret: ArrayBuffer): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey("raw", secret, "HKDF", false, [
    "deriveKey",
  ]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: new Uint8Array(0), info: HKDF_INFO },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function registerBiometricUnlock(
  userId: string,
  email: string,
  vaultKeyRaw: Uint8Array,
): Promise<void> {
  if (!(await isPlatformBiometricAvailable())) {
    throw new BiometricUnsupportedError(
      "No fingerprint/face unlock is set up on this device.",
    );
  }

  const creation = (await navigator.credentials.create({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: RP_NAME, id: window.location.hostname },
      user: {
        id: new TextEncoder().encode(userId),
        name: email,
        displayName: email,
      },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 }, // ES256
        { type: "public-key", alg: -257 }, // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        userVerification: "required",
        residentKey: "preferred",
      },
      attestation: "none",
      timeout: 60_000,
      extensions: { prf: {} },
    },
  })) as PublicKeyCredential | null;

  if (!creation) {
    throw new BiometricUnsupportedError();
  }

  const prfSalt = crypto.getRandomValues(new Uint8Array(32));

  const assertion = (await navigator.credentials.get({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      allowCredentials: [{ id: creation.rawId, type: "public-key" }],
      userVerification: "required",
      extensions: { prf: { eval: { first: prfSalt } } },
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null;

  const results = assertion?.getClientExtensionResults() as
    | PrfExtensionResults
    | undefined;
  const secret = results?.prf?.results?.first;

  if (!secret) {
    throw new BiometricUnsupportedError(
      "This device's authenticator doesn't support the security feature Keyra needs (WebAuthn PRF). Try a different device or a browser update.",
    );
  }

  const wrappingKey = await deriveWrappingKey(secret);
  const wrappedKey = await encryptData(wrappingKey, {
    vaultKeyRaw: uint8ToBase64(vaultKeyRaw),
  });

  await saveBiometricCredential({
    userId,
    credentialId: bufToBase64(creation.rawId),
    prfSalt: bufToBase64(prfSalt.buffer as ArrayBuffer),
    wrappedKey,
    createdAt: Date.now(),
  });
}

/**
 * Prompts for the platform biometric and, on success, unwraps the vault
 * key that registerBiometricUnlock previously stashed on this device.
 */
export async function unlockWithBiometric(
  userId: string,
): Promise<{ vaultKey: CryptoKey; vaultKeyRaw: Uint8Array }> {
  const record = await getBiometricCredential(userId);
  if (!record) {
    throw new BiometricUnsupportedError(
      "Biometric unlock isn't set up on this device.",
    );
  }

  const assertion = (await navigator.credentials.get({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      allowCredentials: [
        { id: base64ToBuf(record.credentialId), type: "public-key" },
      ],
      userVerification: "required",
      extensions: { prf: { eval: { first: base64ToBuf(record.prfSalt) } } },
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null;

  const results = assertion?.getClientExtensionResults() as
    | PrfExtensionResults
    | undefined;
  const secret = results?.prf?.results?.first;

  if (!secret) {
    throw new Error(
      "Biometric verification failed. Use your master password instead.",
    );
  }

  const wrappingKey = await deriveWrappingKey(secret);

  try {
    const payload = await decryptData<{ vaultKeyRaw: string }>(
      wrappingKey,
      record.wrappedKey,
    );
    const vaultKeyRaw = base64ToUint8(payload.vaultKeyRaw);
    const vaultKey = await importAesKey(vaultKeyRaw);
    return { vaultKey, vaultKeyRaw };
  } catch {
    throw new Error(
      "Couldn't unlock with biometrics. Use your master password instead.",
    );
  }
}

/** Removes the local biometric unlock record for this account on this device. */
export async function removeBiometricUnlock(userId: string): Promise<void> {
  await deleteBiometricCredential(userId);
}
