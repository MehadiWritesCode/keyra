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

export async function encryptFile(
  vaultKey: CryptoKey,
  file: File,
): Promise<{ ciphertext: string; iv: string }> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  const base64 = btoa(binary);

  return encryptData(vaultKey, { fileData: base64 });
}

export async function decryptFile(
  vaultKey: CryptoKey,
  payload: { ciphertext: string; iv: string },
  mimeType: string,
): Promise<Blob> {
  const { fileData } = await decryptData<{ fileData: string }>(
    vaultKey,
    payload,
  );

  const binary = atob(fileData);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return new Blob([bytes], { type: mimeType });
}
