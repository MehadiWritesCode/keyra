"use client";

import { useState } from "react";
import { Plus, Search, Eye, EyeOff, Copy, Trash2, Star } from "lucide-react";
import { DashboardLayout } from "@/components/layouts/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { useVault, type VaultItem } from "@/hooks/useVault";
import { VaultItemForm } from "@/components/vault/VaultItemForm";

export default function VaultPage() {
  const {
    items,
    loading,
    error,
    addItem,
    updateItem,
    deleteItem,
    toggleFavorite,
  } = useVault();

  const [searchQuery, setSearchQuery] = useState("");
  const [visiblePasswordId, setVisiblePasswordId] = useState<string | null>(
    null,
  );
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<VaultItem | undefined>();

  const filteredItems = items.filter(
    (item) =>
      item.site.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.username.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const openAddForm = () => {
    setEditingItem(undefined);
    setFormOpen(true);
  };

  const openEditForm = (item: VaultItem) => {
    setEditingItem(item);
    setFormOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this password? This cannot be undone.")) return;
    await deleteItem(id);
  };

  return (
    <DashboardLayout onLogout={() => console.log("logout")}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between px-4 sm:px-0">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Your Vault
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
              {items.length} {items.length === 1 ? "item" : "items"} stored
              securely
            </p>
          </div>

          <Button
            icon={<Plus className="w-5 h-5" />}
            className="w-full sm:w-auto"
            onClick={openAddForm}
          >
            Add Password
          </Button>
        </div>

        {/* Search — borderless on mobile */}
        <div className="px-4 sm:px-0">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="search"
              placeholder="Search passwords..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-xl sm:rounded-lg bg-slate-100 dark:bg-slate-800 sm:border-2 sm:border-slate-200 sm:dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all"
            />
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mx-4 sm:mx-0 rounded-lg bg-red-50 dark:bg-red-950/40 px-4 py-3">
            <p className="text-sm font-medium text-red-600 dark:text-red-400">
              {error}
            </p>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin" />
          </div>
        )}

        {/* Items */}
        {!loading && filteredItems.length > 0 && (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 sm:divide-y-0 sm:grid-vault-items sm:px-0">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="px-4 py-4 sm:p-0 sm:bg-white sm:dark:bg-slate-800 sm:rounded-lg sm:border sm:border-slate-200 sm:dark:border-slate-700 sm:hover:border-slate-300 sm:dark:hover:border-slate-600 transition-colors"
              >
                <div className="sm:p-6 space-y-3 sm:space-y-4">
                  {/* Header */}
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-slate-900 dark:text-white truncate">
                        {item.site}
                      </h3>
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          {item.url}
                        </a>
                      )}
                    </div>

                    <button
                      onClick={() => toggleFavorite(item.id, !item.favorite)}
                      className="p-1.5 -mr-1.5 flex-shrink-0"
                      title={
                        item.favorite
                          ? "Remove from favorites"
                          : "Add to favorites"
                      }
                    >
                      <Star
                        className={`w-4 h-4 ${
                          item.favorite
                            ? "fill-amber-400 text-amber-400"
                            : "text-slate-300 dark:text-slate-600"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Credentials */}
                  <div className="space-y-2.5">
                    <div>
                      <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Username
                      </label>
                      <div className="flex items-center gap-1 mt-1">
                        <code className="flex-1 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-900 px-3 py-2 rounded-lg font-mono truncate">
                          {item.username}
                        </code>
                        <button
                          onClick={() => handleCopy(item.username)}
                          className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Password
                      </label>
                      <div className="flex items-center gap-1 mt-1">
                        <code className="flex-1 text-sm bg-slate-50 dark:bg-slate-900 px-3 py-2 rounded-lg font-mono truncate">
                          {visiblePasswordId === item.id
                            ? item.password
                            : "•".repeat(Math.min(item.password.length, 14))}
                        </code>
                        <button
                          onClick={() =>
                            setVisiblePasswordId(
                              visiblePasswordId === item.id ? null : item.id,
                            )
                          }
                          className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                        >
                          {visiblePasswordId === item.id ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          onClick={() => handleCopy(item.password)}
                          className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 pt-1">
                    <Button
                      variant="secondary"
                      size="sm"
                      fullWidth
                      onClick={() => openEditForm(item)}
                    >
                      Edit
                    </Button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="px-3 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && filteredItems.length === 0 && (
          <div className="text-center py-16 px-4">
            <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-800 mx-auto mb-4 flex items-center justify-center">
              <Search className="w-6 h-6 text-slate-400 dark:text-slate-600" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1">
              No passwords found
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
              {searchQuery
                ? "Try adjusting your search"
                : "Add your first password to get started"}
            </p>
            {!searchQuery && (
              <Button icon={<Plus className="w-5 h-5" />} onClick={openAddForm}>
                Add Password
              </Button>
            )}
          </div>
        )}
      </div>

      {formOpen && (
        <VaultItemForm
          initial={editingItem}
          onSave={(data) =>
            editingItem ? updateItem(editingItem.id, data) : addItem(data)
          }
          onClose={() => setFormOpen(false)}
        />
      )}
    </DashboardLayout>
  );
}
