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
  createdAt: string;
}

export type VaultItemInput = Omit<DecryptedVaultItem, "id">;

export function useVault() {
  const [items, setItems] = useState<VaultItem[]>([]);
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

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const addItem = useCallback(
    async (item: VaultItemInput) => {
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
      // rollback on failure
      setItems((prev) =>
        prev.map((i) => (i.id === id ? { ...i, favorite: !favorite } : i)),
      );
      throw dbError;
    }
  }, []);

  return {
    items,
    loading,
    error,
    addItem,
    updateItem,
    deleteItem,
    toggleFavorite,
    refetch: fetchItems,
  };
}
