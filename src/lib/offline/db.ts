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

import { openDB, type IDBPDatabase, DBSchema } from "idb";
import type { VaultItemRow } from "@/types/vault";
import type { EncryptedPayload } from "@/lib/crypto/encrypt";

interface FolderRow {
  id: string;
  encrypted_name: string;
  iv: string;
  created_at: string;
  deleted_at: string | null;
}

export interface BiometricCredentialRow {
  userId: string;
  credentialId: string; // base64 — the WebAuthn credential's rawId
  prfSalt: string; // base64 — fixed "first" input re-used on every unlock to get the same PRF secret
  wrappedKey: EncryptedPayload; // vaultKeyRaw, AES-GCM wrapped under the PRF-derived key
  createdAt: number;
}

type PendingChange =
  | {
      id: string;
      type: "addItem";
      payload: { ciphertext: string; iv: string };
      folderId: string | null;
    }
  | {
      id: string;
      type: "updateItem";
      itemId: string;
      payload: { ciphertext: string; iv: string };
    }
  | { id: string; type: "deleteItem"; itemId: string };

interface KeyraDB extends DBSchema {
  vaultItems: { key: string; value: VaultItemRow };
  folders: { key: string; value: FolderRow };
  pendingChanges: { key: string; value: PendingChange };
  biometricCredentials: { key: string; value: BiometricCredentialRow };
}

let dbPromise: Promise<IDBPDatabase<KeyraDB>> | null = null;

function getDB(): Promise<IDBPDatabase<KeyraDB>> | null {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return null;
  }
  if (!dbPromise) {
    dbPromise = openDB<KeyraDB>("keyra-offline", 2, {
      upgrade(db) {
        // Guard each createObjectStore with a contains() check s
        if (!db.objectStoreNames.contains("vaultItems")) {
          db.createObjectStore("vaultItems", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("folders")) {
          db.createObjectStore("folders", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("pendingChanges")) {
          db.createObjectStore("pendingChanges", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("biometricCredentials")) {
          db.createObjectStore("biometricCredentials", { keyPath: "userId" });
        }
      },
    });
  }
  return dbPromise;
}

export async function cacheVaultItems(rows: VaultItemRow[]) {
  const db = await getDB();
  if (!db) return;
  const tx = db.transaction("vaultItems", "readwrite");
  await tx.store.clear();
  await Promise.all(rows.map((row) => tx.store.put(row)));
  await tx.done;
}

export async function getCachedVaultItems() {
  const db = await getDB();
  if (!db) return [];
  return db.getAll("vaultItems");
}

export async function cacheFolders(rows: FolderRow[]) {
  const db = await getDB();
  if (!db) return;
  const tx = db.transaction("folders", "readwrite");
  await tx.store.clear();
  await Promise.all(rows.map((row) => tx.store.put(row)));
  await tx.done;
}

export async function getCachedFolders() {
  const db = await getDB();
  if (!db) return [];
  return db.getAll("folders");
}

export async function queuePendingChange(change: PendingChange) {
  const db = await getDB();
  if (!db) return;
  await db.put("pendingChanges", change);
}

export async function getPendingChanges() {
  const db = await getDB();
  if (!db) return [];
  return db.getAll("pendingChanges");
}

export async function clearPendingChange(id: string) {
  const db = await getDB();
  if (!db) return;
  await db.delete("pendingChanges", id);
}

export async function saveBiometricCredential(row: BiometricCredentialRow) {
  const db = await getDB();
  if (!db) return;
  await db.put("biometricCredentials", row);
}

export async function getBiometricCredential(
  userId: string,
): Promise<BiometricCredentialRow | null> {
  const db = await getDB();
  if (!db) return null;
  return (await db.get("biometricCredentials", userId)) ?? null;
}

export async function deleteBiometricCredential(userId: string) {
  const db = await getDB();
  if (!db) return;
  await db.delete("biometricCredentials", userId);
}
