"use client";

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

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useVaultStore } from "@/store/vaultStore";
import { encryptData } from "@/lib/crypto/encrypt";
import { decryptData } from "@/lib/crypto/decrypt";
import { encryptFile, decryptFile } from "@/lib/crypto/encryptFile";
import {
  cacheVaultItems,
  getCachedVaultItems,
  cacheFolders,
  getCachedFolders,
  queuePendingChange,
  getPendingChanges,
  clearPendingChange,
} from "@/lib/offline/db";
import type {
  DecryptedVaultItem,
  VaultItemRow,
  VaultAttachment,
} from "@/types/vault";

export interface VaultItem extends Omit<DecryptedVaultItem, "id"> {
  id: string;
  favorite: boolean;
  folderId: string | null;
  createdAt: string;
}

export interface VaultFolder {
  id: string;
  name: string;
  createdAt: string;
}

interface FolderRow {
  id: string;
  encrypted_name: string;
  iv: string;
  created_at: string;
  deleted_at: string | null;
}

export type VaultItemInput = Omit<DecryptedVaultItem, "id">;

export function useVault() {
  const [items, setItems] = useState<VaultItem[]>([]);
  const [folders, setFolders] = useState<VaultFolder[]>([]);
  const [trashedItems, setTrashedItems] = useState<VaultItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [trashLoading, setTrashLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);

  const vaultKey = useVaultStore((s) => s.vaultKey);
  const supabase = createClient();

  const fetchItems = useCallback(async () => {
    if (!vaultKey) return;

    setLoading(true);
    setError(null);

    try {
      if (navigator.onLine) {
        const { data, error: dbError } = await supabase
          .from("vault_items")
          .select("*")
          .is("deleted_at", null)
          .order("created_at", { ascending: false });

        if (dbError) throw dbError;

        // raw encrypted rows local-e cache kore rakhchi offline access-er jonno
        await cacheVaultItems(data as VaultItemRow[]);

        const decrypted = await Promise.all(
          (data as VaultItemRow[]).map(async (row) => {
            const payload = await decryptData<VaultItemInput>(vaultKey, {
              ciphertext: row.encrypted_data,
              iv: row.iv,
            });
            return {
              id: row.id,
              ...payload,
              favorite: row.favorite,
              folderId: row.folder_id ?? null,
              createdAt: row.created_at,
            } satisfies VaultItem;
          }),
        );

        setItems(decrypted);
      } else {
        throw new Error("offline");
      }
    } catch (err) {
      // network fail hole ba sotti offline hole cached data theke dekhabo
      try {
        const cachedRows = await getCachedVaultItems();
        const decrypted = await Promise.all(
          cachedRows.map(async (row) => {
            const payload = await decryptData<VaultItemInput>(vaultKey, {
              ciphertext: row.encrypted_data,
              iv: row.iv,
            });
            return {
              id: row.id,
              ...payload,
              favorite: row.favorite,
              folderId: row.folder_id ?? null,
              createdAt: row.created_at,
            } satisfies VaultItem;
          }),
        );
        setItems(decrypted);
        if (!navigator.onLine) {
          setError(null);
        } else {
          console.error(err);
          setError("Failed to load vault items");
        }
      } catch (cacheErr) {
        console.error(cacheErr);
        setError("Failed to load vault items");
      }
    } finally {
      setLoading(false);
    }
  }, [vaultKey]);

  const fetchFolders = useCallback(async () => {
    if (!vaultKey) return;

    try {
      if (navigator.onLine) {
        const { data, error: dbError } = await supabase
          .from("folders")
          .select("*")
          .is("deleted_at", null)
          .order("created_at", { ascending: true });

        if (dbError) throw dbError;

        await cacheFolders(data as FolderRow[]);

        const decrypted = await Promise.all(
          (data as FolderRow[]).map(async (row) => {
            const payload = await decryptData<{ name: string }>(vaultKey, {
              ciphertext: row.encrypted_name,
              iv: row.iv,
            });
            return {
              id: row.id,
              name: payload.name,
              createdAt: row.created_at,
            } satisfies VaultFolder;
          }),
        );

        setFolders(decrypted);
      } else {
        throw new Error("offline");
      }
    } catch (err) {
      try {
        const cachedRows = await getCachedFolders();
        const decrypted = await Promise.all(
          cachedRows.map(async (row) => {
            const payload = await decryptData<{ name: string }>(vaultKey, {
              ciphertext: row.encrypted_name,
              iv: row.iv,
            });
            return {
              id: row.id,
              name: payload.name,
              createdAt: row.created_at,
            } satisfies VaultFolder;
          }),
        );
        setFolders(decrypted);
        if (navigator.onLine) {
          console.error(err);
          setError("Failed to load folders");
        }
      } catch (cacheErr) {
        console.error(cacheErr);
        setError("Failed to load folders");
      }
    }
  }, [vaultKey]);

  // ---- Trash (offline support lagbe na, trash view-e online thakteo hobe) ----

  const fetchTrashedItems = useCallback(async () => {
    if (!vaultKey) return;

    setTrashLoading(true);
    setError(null);

    try {
      const { data, error: dbError } = await supabase
        .from("vault_items")
        .select("*")
        .not("deleted_at", "is", null)
        .order("deleted_at", { ascending: false });

      if (dbError) throw dbError;

      const decrypted = await Promise.all(
        (data as VaultItemRow[]).map(async (row) => {
          const payload = await decryptData<VaultItemInput>(vaultKey, {
            ciphertext: row.encrypted_data,
            iv: row.iv,
          });
          return {
            id: row.id,
            ...payload,
            favorite: row.favorite,
            folderId: row.folder_id ?? null,
            createdAt: row.created_at,
          } satisfies VaultItem;
        }),
      );

      setTrashedItems(decrypted);
    } catch (err) {
      console.error(err);
      setError("Failed to load trash");
    } finally {
      setTrashLoading(false);
    }
  }, [vaultKey]);

  const restoreItem = useCallback(
    async (id: string) => {
      const { error: dbError } = await supabase
        .from("vault_items")
        .update({ deleted_at: null })
        .eq("id", id);

      if (dbError) throw dbError;

      setTrashedItems((prev) => prev.filter((i) => i.id !== id));
      await fetchItems();
    },
    [fetchItems],
  );

  const removeAttachmentFiles = useCallback(async (deleted: VaultItem[]) => {
    const paths = deleted.flatMap(
      (item) => item.attachments?.map((a) => a.storagePath) ?? [],
    );
    if (paths.length === 0) return;

    const { error: storageError } = await supabase.storage
      .from("vault-attachments")
      .remove(paths);

    if (storageError) console.error("Attachment cleanup failed:", storageError);
  }, []);

  const permanentlyDeleteItem = useCallback(
    async (id: string) => {
      const { error: dbError } = await supabase
        .from("vault_items")
        .delete()
        .eq("id", id);

      if (dbError) throw dbError;
      await removeAttachmentFiles(trashedItems.filter((i) => i.id === id));
      setTrashedItems((prev) => prev.filter((i) => i.id !== id));
    },
    [trashedItems, removeAttachmentFiles],
  );

  const emptyTrash = useCallback(async () => {
    if (trashedItems.length === 0) return;

    const { error: dbError } = await supabase
      .from("vault_items")
      .delete()
      .in(
        "id",
        trashedItems.map((i) => i.id),
      );

    if (dbError) throw dbError;
    await removeAttachmentFiles(trashedItems);
    setTrashedItems([]);
  }, [trashedItems, removeAttachmentFiles]);

  useEffect(() => {
    fetchItems();
    fetchFolders();
  }, [fetchItems, fetchFolders]);

  // ---- Offline sync ----

  const syncPendingChanges = useCallback(async () => {
    if (!navigator.onLine || !vaultKey) return;

    const pending = await getPendingChanges();
    for (const change of pending) {
      try {
        if (change.type === "addItem") {
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (!user) continue;

          const { error: dbError } = await supabase.from("vault_items").insert({
            user_id: user.id,
            encrypted_data: change.payload.ciphertext,
            iv: change.payload.iv,
            folder_id: change.folderId ?? null,
          });
          if (dbError) throw dbError;
        } else if (change.type === "updateItem") {
          const { error: dbError } = await supabase
            .from("vault_items")
            .update({
              encrypted_data: change.payload.ciphertext,
              iv: change.payload.iv,
            })
            .eq("id", change.itemId);
          if (dbError) throw dbError;
        } else if (change.type === "deleteItem") {
          const { error: dbError } = await supabase
            .from("vault_items")
            .update({ deleted_at: new Date().toISOString() })
            .eq("id", change.itemId);
          if (dbError) throw dbError;
        }
        await clearPendingChange(change.id);
      } catch (err) {
        console.error("Sync failed for change:", change.id, err);
      }
    }

    await fetchItems();
    await fetchFolders();
  }, [vaultKey, fetchItems, fetchFolders]);

  // Listens for the browser coming back online and flushes any changes
  // that were queued while offline. Placed after syncPendingChanges is
  // declared above so it's not referenced before its declaration.
  useEffect(() => {
    const goOnline = () => {
      setIsOffline(false);
      syncPendingChanges();
    };
    const goOffline = () => setIsOffline(true);

    setIsOffline(!navigator.onLine);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, [syncPendingChanges]);

  const addItem = useCallback(
    async (item: VaultItemInput, folderId: string | null = null) => {
      if (!vaultKey) throw new Error("Vault is locked");

      const encrypted = await encryptData(vaultKey, item);

      if (!navigator.onLine) {
        // offline hole local queue-te rekhe optimistic UI update
        const tempId = crypto.randomUUID();
        await queuePendingChange({
          id: crypto.randomUUID(),
          type: "addItem",
          payload: encrypted,
          folderId,
        });
        setItems((prev) => [
          {
            id: tempId,
            ...item,
            favorite: false,
            folderId,
            createdAt: new Date().toISOString(),
          } as VaultItem,
          ...prev,
        ]);
        return;
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error: dbError } = await supabase.from("vault_items").insert({
        user_id: user.id,
        encrypted_data: encrypted.ciphertext,
        iv: encrypted.iv,
        folder_id: folderId,
      });

      if (dbError) throw dbError;
      await fetchItems();
    },
    [vaultKey, fetchItems],
  );

  const updateItem = useCallback(
    async (id: string, item: VaultItemInput) => {
      if (!vaultKey) throw new Error("Vault is locked");

      const encrypted = await encryptData(vaultKey, item);

      if (!navigator.onLine) {
        await queuePendingChange({
          id: crypto.randomUUID(),
          type: "updateItem",
          itemId: id,
          payload: encrypted,
        });
        setItems((prev) =>
          prev.map((i) => (i.id === id ? { ...i, ...item } : i)),
        );
        return;
      }

      const { error: dbError } = await supabase
        .from("vault_items")
        .update({ encrypted_data: encrypted.ciphertext, iv: encrypted.iv })
        .eq("id", id);

      if (dbError) throw dbError;
      await fetchItems();
    },
    [vaultKey, fetchItems],
  );

  const deleteItem = useCallback(
    async (id: string) => {
      const prevItems = items;
      setItems((prev) => prev.filter((i) => i.id !== id));

      if (!navigator.onLine) {
        await queuePendingChange({
          id: crypto.randomUUID(),
          type: "deleteItem",
          itemId: id,
        });
        return;
      }

      const { error: dbError } = await supabase
        .from("vault_items")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", id);

      if (dbError) {
        setItems(prevItems);
        throw dbError;
      }
    },
    [items],
  );

  const toggleFavorite = useCallback(async (id: string, favorite: boolean) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, favorite } : i)));

    if (!navigator.onLine) {
      // offline hole shudhu local state update thakbe, next online sync-e reconcile hobe na
      // (favorite ekta chhoto field, tai eta best-effort — chaile alada pendingChange type banano jay)
      return;
    }

    const { error: dbError } = await supabase
      .from("vault_items")
      .update({ favorite })
      .eq("id", id);

    if (dbError) {
      setItems((prev) =>
        prev.map((i) => (i.id === id ? { ...i, favorite: !favorite } : i)),
      );
      throw dbError;
    }
  }, []);

  // ---- Folder ফিচার ----

  const moveItemToFolder = useCallback(
    async (itemId: string, folderId: string | null) => {
      const prevItems = items;
      setItems((prev) =>
        prev.map((i) => (i.id === itemId ? { ...i, folderId } : i)),
      );

      if (!navigator.onLine) return;

      const { error: dbError } = await supabase
        .from("vault_items")
        .update({ folder_id: folderId })
        .eq("id", itemId);

      if (dbError) {
        setItems(prevItems);
        throw dbError;
      }
    },
    [items],
  );

  const addFolder = useCallback(
    async (name: string) => {
      if (!vaultKey) throw new Error("Vault is locked");
      if (!navigator.onLine)
        throw new Error("Folders can't be created offline yet");

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const encrypted = await encryptData(vaultKey, { name });

      const { error: dbError } = await supabase.from("folders").insert({
        user_id: user.id,
        encrypted_name: encrypted.ciphertext,
        iv: encrypted.iv,
      });

      if (dbError) throw dbError;
      await fetchFolders();
    },
    [vaultKey, fetchFolders],
  );

  const renameFolder = useCallback(
    async (id: string, name: string) => {
      if (!vaultKey) throw new Error("Vault is locked");
      if (!navigator.onLine)
        throw new Error("Folders can't be renamed offline yet");

      const encrypted = await encryptData(vaultKey, { name });

      const { error: dbError } = await supabase
        .from("folders")
        .update({ encrypted_name: encrypted.ciphertext, iv: encrypted.iv })
        .eq("id", id);

      if (dbError) throw dbError;
      await fetchFolders();
    },
    [vaultKey, fetchFolders],
  );

  const deleteFolder = useCallback(async (id: string) => {
    await supabase
      .from("vault_items")
      .update({ folder_id: null })
      .eq("folder_id", id);

    const { error: dbError } = await supabase
      .from("folders")
      .delete()
      .eq("id", id);
    if (dbError) throw dbError;

    setFolders((prev) => prev.filter((f) => f.id !== id));
    setItems((prev) =>
      prev.map((i) => (i.folderId === id ? { ...i, folderId: null } : i)),
    );
  }, []);

  // ---- Attachments (offline unsupported — file upload/download-er jonno network lagbei) ----

  const uploadAttachment = useCallback(
    async (
      itemId: string,
      file: File,
      onProgress?: (pct: number) => void,
    ): Promise<VaultAttachment> => {
      if (!vaultKey) throw new Error("Vault is locked");
      if (!navigator.onLine)
        throw new Error("Attachments require an internet connection");

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      onProgress?.(10);
      const encrypted = await encryptFile(vaultKey, file);
      onProgress?.(40);

      const attachmentId = crypto.randomUUID();
      const storagePath = `${user.id}/${itemId}/${attachmentId}.enc`;

      const { error: uploadError } = await supabase.storage
        .from("vault-attachments")
        .upload(storagePath, encrypted.ciphertext, {
          contentType: "text/plain",
          upsert: false,
        });

      if (uploadError) throw uploadError;
      onProgress?.(90);

      const attachment: VaultAttachment = {
        id: attachmentId,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type || "application/octet-stream",
        storagePath,
        iv: encrypted.iv,
      };

      onProgress?.(100);
      return attachment;
    },
    [vaultKey],
  );

  const downloadAttachment = useCallback(
    async (attachment: VaultAttachment): Promise<Blob> => {
      if (!vaultKey) throw new Error("Vault is locked");
      if (!navigator.onLine)
        throw new Error("Attachments require an internet connection");

      const { data, error: downloadError } = await supabase.storage
        .from("vault-attachments")
        .download(attachment.storagePath);

      if (downloadError) throw downloadError;

      const ciphertext = await data.text();

      return decryptFile(
        vaultKey,
        { ciphertext, iv: attachment.iv },
        attachment.mimeType,
      );
    },
    [vaultKey],
  );

  const deleteAttachment = useCallback(async (storagePath: string) => {
    const { error: deleteError } = await supabase.storage
      .from("vault-attachments")
      .remove([storagePath]);

    if (deleteError) throw deleteError;
  }, []);

  // Bulk-inserts a batch of parsed items in a single request (used by the
  // "Import passwords" flow) instead of calling addItem() in a loop, which
  // would refetch the whole vault after every single row.
  const importItems = useCallback(
    async (newItems: VaultItemInput[]): Promise<number> => {
      if (!vaultKey) throw new Error("Vault is locked");
      if (newItems.length === 0) return 0;
      if (!navigator.onLine) {
        throw new Error("You need to be online to import passwords.");
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const rows = await Promise.all(
        newItems.map(async (item) => {
          const encrypted = await encryptData(vaultKey, item);
          return {
            user_id: user.id,
            encrypted_data: encrypted.ciphertext,
            iv: encrypted.iv,
            folder_id: null,
          };
        }),
      );

      const { error: dbError } = await supabase
        .from("vault_items")
        .insert(rows);
      if (dbError) throw dbError;

      await fetchItems();
      return rows.length;
    },
    [vaultKey, fetchItems],
  );

  return {
    items,
    folders,
    loading,
    error,
    isOffline,
    addItem,
    updateItem,
    deleteItem,
    toggleFavorite,
    moveItemToFolder,
    addFolder,
    renameFolder,
    deleteFolder,
    refetch: fetchItems,
    trashedItems,
    trashLoading,
    fetchTrashedItems,
    restoreItem,
    permanentlyDeleteItem,
    emptyTrash,
    uploadAttachment,
    downloadAttachment,
    deleteAttachment,
    syncPendingChanges,
    importItems,
  };
}
