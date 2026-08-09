import { openDB, type IDBPDatabase, DBSchema } from "idb";
import type { VaultItemRow } from "@/types/vault";

interface FolderRow {
  id: string;
  encrypted_name: string;
  iv: string;
  created_at: string;
  deleted_at: string | null;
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
}

// IMPORTANT: do NOT call openDB() at module scope.
// Next.js prerenders "use client" pages on the server during `next build`,
// and `indexedDB` does not exist there. Initializing lazily (only when one
// of the exported functions is actually invoked, and only in the browser)
// avoids crashing the build.
let dbPromise: Promise<IDBPDatabase<KeyraDB>> | null = null;

function getDB(): Promise<IDBPDatabase<KeyraDB>> | null {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return null;
  }
  if (!dbPromise) {
    dbPromise = openDB<KeyraDB>("keyra-offline", 1, {
      upgrade(db) {
        db.createObjectStore("vaultItems", { keyPath: "id" });
        db.createObjectStore("folders", { keyPath: "id" });
        db.createObjectStore("pendingChanges", { keyPath: "id" });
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
