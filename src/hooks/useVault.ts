"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useVaultStore } from "@/store/vaultStore";
import { encryptData } from "@/lib/crypto/encrypt";
import { decryptData } from "@/lib/crypto/decrypt";
import type { DecryptedVaultItem, VaultItemRow } from "@/types/vault";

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
}

export type VaultItemInput = Omit<DecryptedVaultItem, "id">;

export function useVault() {
  const [items, setItems] = useState<VaultItem[]>([]);
  const [folders, setFolders] = useState<VaultFolder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const vaultKey = useVaultStore((s) => s.vaultKey);
  const supabase = createClient();

  const fetchItems = useCallback(async () => {
    if (!vaultKey) return;

    setLoading(true);
    setError(null);

    try {
      const { data, error: dbError } = await supabase
        .from("vault_items")
        .select("*")
        .order("created_at", { ascending: false });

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

      setItems(decrypted);
    } catch (err) {
      console.error(err);
      setError("Failed to load vault items");
    } finally {
      setLoading(false);
    }
  }, [vaultKey]);

  const fetchFolders = useCallback(async () => {
    if (!vaultKey) return;

    try {
      const { data, error: dbError } = await supabase
        .from("folders")
        .select("*")
        .order("created_at", { ascending: true });

      if (dbError) throw dbError;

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
    } catch (err) {
      console.error(err);
      setError("Failed to load folders");
    }
  }, [vaultKey]);

  useEffect(() => {
    fetchItems();
    fetchFolders();
  }, [fetchItems, fetchFolders]);

  const addItem = useCallback(
    async (item: VaultItemInput, folderId: string | null = null) => {
      if (!vaultKey) throw new Error("Vault is locked");

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const encrypted = await encryptData(vaultKey, item);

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

      const { error: dbError } = await supabase
        .from("vault_items")
        .update({ encrypted_data: encrypted.ciphertext, iv: encrypted.iv })
        .eq("id", id);

      if (dbError) throw dbError;
      await fetchItems();
    },
    [vaultKey, fetchItems],
  );

  const deleteItem = useCallback(async (id: string) => {
    const { error: dbError } = await supabase
      .from("vault_items")
      .delete()
      .eq("id", id);

    if (dbError) throw dbError;
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const toggleFavorite = useCallback(async (id: string, favorite: boolean) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, favorite } : i)));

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
    // এই folder-এর item গুলো uncategorized হয়ে যাবে (schema-তে ON DELETE constraint নেই বলে ম্যানুয়ালি করছি)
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

  return {
    items,
    folders,
    loading,
    error,
    addItem,
    updateItem,
    deleteItem,
    toggleFavorite,
    moveItemToFolder,
    addFolder,
    renameFolder,
    deleteFolder,
    refetch: fetchItems,
  };
}
