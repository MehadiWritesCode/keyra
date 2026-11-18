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

export interface Profile {
  id: string;
  email: string;
  kdf_salt: string;
  kdf_iterations: number;
  encrypted_vault_key: string;
  vault_key_iv: string;
  created_at: string;
}

export interface VaultKeyPayload {
  vaultKeyRaw: string; // base64 — random generated AES key, master key wrap
}

export interface CustomField {
  id: string;
  label: string;
  value: string;
  isSecret: boolean;
}

export interface VaultAttachment {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  storagePath: string;
  iv: string;
}

export interface DecryptedVaultItem {
  id: string;
  site: string;
  username: string;
  password: string;
  notes?: string;
  url?: string;
  customFields?: CustomField[];
  attachments?: VaultAttachment[];
}

export interface VaultItemRow {
  id: string;
  user_id: string;
  encrypted_data: string;
  iv: string;
  item_type: string;
  favorite: boolean;
  folder_id: string | null;
  created_at: string;
  updated_at: string;
}
