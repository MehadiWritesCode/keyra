"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Eye,
  EyeOff,
  Copy,
  Trash2,
  Star,
  GripVertical,
  FolderInput,
  X,
  ChevronDown,
} from "lucide-react";
import { DashboardLayout } from "@/components/layouts/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { useVault, type VaultItem } from "@/hooks/useVault";
import { VaultItemForm } from "@/components/vault/VaultItemForm";
import { FolderBar, type FolderFilter } from "@/components/vault/FolderBar";
import Link from "next/link";

// Single source of truth for the mobile/desktop split.
// Using JS instead of Tailwind's `sm:` prefix avoids both variants ever
// rendering at once in environments where the CSS viewport width doesn't
// match the visual frame size (device-frame previews, scaled iframes, etc.)
function useIsMobile(breakpointPx = 640) {
  const [isMobile, setIsMobile] = useState(true); // default to mobile-first

  useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${breakpointPx - 1}px)`);
    const update = () => setIsMobile(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, [breakpointPx]);

  return isMobile;
}

export default function VaultPage() {
  const {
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
  } = useVault();

  const isMobile = useIsMobile();

  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [visiblePasswordId, setVisiblePasswordId] = useState<string | null>(
    null,
  );
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<VaultItem | undefined>();
  const [folderFilter, setFolderFilter] = useState<FolderFilter>("all");

  const [draggingItem, setDraggingItem] = useState<VaultItem | null>(null);
  const [dragPos, setDragPos] = useState({ x: 0, y: 0 });
  const [dropTargetId, setDropTargetId] = useState<FolderFilter | null>(null);

  // Collapsed-by-default on mobile; irrelevant on desktop (always expanded).
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const folderCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    let uncategorized = 0;
    items.forEach((i) => {
      if (i.folderId) counts[i.folderId] = (counts[i.folderId] ?? 0) + 1;
      else uncategorized++;
    });
    return { counts, uncategorized };
  }, [items]);

  const filteredItems = items.filter((item) => {
    const matchesSearch =
      item.site.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.username.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesFolder =
      folderFilter === "all"
        ? true
        : folderFilter === "uncategorized"
          ? !item.folderId
          : item.folderId === folderFilter;

    return matchesSearch && matchesFolder;
  });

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

  const handleMoveToFolder = async (itemId: string, value: string) => {
    await moveItemToFolder(itemId, value === "" ? null : value);
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchQuery("");
  };

  const handleDragStart = (e: React.PointerEvent, item: VaultItem) => {
    e.preventDefault();
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setDraggingItem(item);
    setDragPos({ x: e.clientX, y: e.clientY });
  };

  const handleDragMove = (e: React.PointerEvent) => {
    if (!draggingItem) return;
    setDragPos({ x: e.clientX, y: e.clientY });

    const el = document.elementFromPoint(e.clientX, e.clientY);
    const target = el?.closest("[data-folder-id]") as HTMLElement | null;
    setDropTargetId((target?.dataset.folderId as FolderFilter) ?? null);
  };

  const handleDragEnd = async () => {
    if (draggingItem && dropTargetId && dropTargetId !== "all") {
      const newFolderId =
        dropTargetId === "uncategorized" ? null : dropTargetId;
      if (newFolderId !== draggingItem.folderId) {
        try {
          await moveItemToFolder(draggingItem.id, newFolderId);
        } catch (err) {
          console.error(err);
        }
      }
    }
    setDraggingItem(null);
    setDropTargetId(null);
  };

  return (
    <DashboardLayout onLogout={() => console.log("logout")}>
      <div className="space-y-4 mt-4 md:mt-0">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 sm:px-0">
          {/* Title — shrinks out of the way while mobile search is open */}
          <div
            className={[
              "min-w-0 overflow-hidden transition-all duration-300 ease-out",
              isMobile && searchOpen
                ? "flex-0 w-0 opacity-0"
                : "flex-1 opacity-100",
            ].join(" ")}
          >
            <h1 className="text-xl sm:text-3xl font-bold text-slate-900 dark:text-white truncate">
              Your Vault
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm truncate">
              {items.length} {items.length === 1 ? "item" : "items"} stored
              securely
            </p>
          </div>

          {/* Desktop: static full search bar */}
          {!isMobile && (
            <div className="flex-1 relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="search"
                placeholder="Search passwords..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all"
              />
            </div>
          )}

          {/* Mobile: search icon that grows into an inline input, sliding open to the left */}
          {isMobile && (
            <div
              className={[
                "flex items-center h-10 rounded-full bg-slate-100 dark:bg-slate-800 transition-all duration-300 ease-out overflow-hidden",
                searchOpen ? "flex-1 min-w-0" : "w-10 shrink-0",
              ].join(" ")}
            >
              <button
                onClick={() => setSearchOpen((v) => !v)}
                className="w-10 h-10 flex items-center justify-center shrink-0 text-slate-500 dark:text-slate-400"
                aria-label={searchOpen ? "Close search" : "Search"}
              >
                <Search className="w-[18px] h-[18px]" />
              </button>
              <input
                type="search"
                autoFocus={searchOpen}
                placeholder="Search passwords..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={[
                  "bg-transparent text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none min-w-0 transition-opacity duration-200",
                  searchOpen ? "flex-1 opacity-100 pr-2" : "w-0 opacity-0 pr-0",
                ].join(" ")}
              />
              {searchOpen && (
                <button
                  onClick={closeSearch}
                  className="w-9 h-10 flex items-center justify-center shrink-0 text-slate-400"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {/* Add button */}
          {isMobile ? (
            !searchOpen && (
              <Button
                icon={<Plus className="w-[18px] h-[18px]" />}
                className="!px-3.5 shrink-0"
                onClick={openAddForm}
                aria-label="Add Password"
              />
            )
          ) : (
            <Button
              icon={<Plus className="w-5 h-5" />}
              onClick={openAddForm}
              className="shrink-0"
            >
              Add Password
            </Button>
          )}
        </div>

        {/* Folder bar */}
        <FolderBar
          folders={folders}
          activeFilter={folderFilter}
          onSelectFilter={setFolderFilter}
          folderCounts={folderCounts.counts}
          uncategorizedCount={folderCounts.uncategorized}
          totalCount={items.length}
          dropTargetId={dropTargetId}
          isDragging={!!draggingItem}
          onAddFolder={addFolder}
          onRenameFolder={renameFolder}
          onDeleteFolder={deleteFolder}
        />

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
            {filteredItems.map((item) => {
              const isExpanded = !isMobile || expandedIds.has(item.id);

              return (
                <div
                  key={item.id}
                  className={[
                    "px-4 py-4 sm:p-0 sm:bg-white sm:dark:bg-slate-800 sm:rounded-lg sm:border sm:border-slate-200 sm:dark:border-slate-700 sm:hover:border-slate-300 sm:dark:hover:border-slate-600 transition-all",
                    draggingItem?.id === item.id ? "opacity-40" : "",
                  ].join(" ")}
                >
                  <div className="sm:p-6 space-y-3 sm:space-y-4">
                    {/* Header — tappable to expand/collapse on mobile */}
                    <button
                      type="button"
                      onClick={() => isMobile && toggleExpanded(item.id)}
                      className={[
                        "w-full flex items-start justify-between gap-2 text-left",
                        isMobile ? "cursor-pointer" : "cursor-default",
                      ].join(" ")}
                    >
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-slate-900 dark:text-white truncate">
                          {item.site}
                        </h3>
                        {item.url && isExpanded && (
                          <Link
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            {item.url}
                          </Link>
                        )}
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        {!isMobile && (
                          <span
                            role="button"
                            tabIndex={0}
                            onPointerDown={(e) => handleDragStart(e, item)}
                            onPointerMove={handleDragMove}
                            onPointerUp={handleDragEnd}
                            onPointerCancel={handleDragEnd}
                            style={{ touchAction: "none" }}
                            className="p-1.5 text-slate-300 dark:text-slate-600 hover:text-slate-500 dark:hover:text-slate-400 cursor-grab active:cursor-grabbing"
                            aria-label="Drag to move to folder"
                            title="Drag to a folder"
                          >
                            <GripVertical className="w-4 h-4" />
                          </span>
                        )}

                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavorite(item.id, !item.favorite);
                          }}
                          className="p-1.5"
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
                        </span>

                        {isMobile && (
                          <ChevronDown
                            className={[
                              "w-4 h-4 text-slate-400 transition-transform duration-200",
                              isExpanded ? "rotate-180" : "",
                            ].join(" ")}
                          />
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <>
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
                                  : "•".repeat(
                                      Math.min(item.password.length, 14),
                                    )}
                              </code>
                              <button
                                onClick={() =>
                                  setVisiblePasswordId(
                                    visiblePasswordId === item.id
                                      ? null
                                      : item.id,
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

                        {/* Folder select (fallback for no-drag) */}
                        {folders.length > 0 && (
                          <div className="flex items-center gap-1.5 text-xs text-slate-400">
                            <FolderInput className="w-3.5 h-3.5 shrink-0" />
                            <select
                              value={item.folderId ?? ""}
                              onChange={(e) =>
                                handleMoveToFolder(item.id, e.target.value)
                              }
                              className="flex-1 bg-transparent text-slate-600 dark:text-slate-300 text-xs py-1 focus:outline-none"
                            >
                              <option value="">No folder</option>
                              {folders.map((f) => (
                                <option key={f.id} value={f.id}>
                                  {f.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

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
                      </>
                    )}
                  </div>
                </div>
              );
            })}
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
                : folderFilter !== "all"
                  ? "No items in this folder"
                  : "Add your first password to get started"}
            </p>
            {!searchQuery && folderFilter === "all" && (
              <Button icon={<Plus className="w-5 h-5" />} onClick={openAddForm}>
                Add Password
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Floating drag ghost */}
      {draggingItem && (
        <div
          className="fixed z-[70] pointer-events-none flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium shadow-xl"
          style={{
            left: dragPos.x + 12,
            top: dragPos.y + 12,
          }}
        >
          <GripVertical className="w-4 h-4 opacity-80" />
          {draggingItem.site}
        </div>
      )}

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
