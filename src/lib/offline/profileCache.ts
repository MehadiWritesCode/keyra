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

import type { Profile } from "@/types/vault";

const DB_NAME = "keyra_offline_cache";
const DB_VERSION = 1;
const STORE_NAME = "profile";
const CACHE_KEY = "current";

// Cached profile expires after this long — after that we treat it as
// stale and require a fresh network fetch instead of trusting it.
const TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface ProfileCache {
  profile: Profile;
  email: string | null;
  name: string | null;
  avatarUrl: string | null;
  cachedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB not available"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function readProfileCache(): Promise<ProfileCache | null> {
  try {
    const db = await openDb();
    const cache = await new Promise<ProfileCache | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(CACHE_KEY);
      req.onsuccess = () => resolve((req.result as ProfileCache) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();

    if (!cache) return null;

    // Expired — treat as absent so callers fall through to a fresh fetch
    // (or an explicit "no cache" error) instead of serving stale data forever.
    if (Date.now() - cache.cachedAt > TTL_MS) {
      await clearProfileCache();
      return null;
    }

    return cache;
  } catch {
    return null;
  }
}

export async function writeProfileCache(cache: ProfileCache): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(cache, CACHE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // Storage blocked/unavailable (private browsing, quota, etc.) —
    // caching is a nice-to-have, so fail silently.
  }
}

export async function clearProfileCache(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(CACHE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // ignore
  }
}
