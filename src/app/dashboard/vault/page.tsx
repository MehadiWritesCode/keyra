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

import { useEffect, useMemo, useRef, useState } from "react";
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
  Inbox,
  Paperclip,
  KeyRound,
} from "lucide-react";
import { DashboardLayout } from "@/components/layouts/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { useVault, type VaultItem } from "@/hooks/useVault";
import { VaultItemForm } from "@/components/vault/VaultItemForm";
import { FolderBar, type FolderFilter } from "@/components/vault/FolderBar";
import { AttachmentPreviewModal } from "@/components/vault/AttachmentPreviewModal";
import type { VaultAttachment } from "@/types/vault";
import Link from "next/link";
import { useLogout } from "@/hooks/useLogout";

function useIsMobile(breakpointPx = 640) {
  const [isMobile, setIsMobile] = useState(true);

  useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${breakpointPx - 1}px)`);
    const update = () => setIsMobile(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, [breakpointPx]);

  return isMobile;
}

const LONG_PRESS_MS = 350;
const MOVE_CANCEL_PX = 10;
const AUTOSCROLL_EDGE_PX = 56;
const AUTOSCROLL_MAX_SPEED = 14;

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
    downloadAttachment,
  } = useVault();

  const isMobile = useIsMobile();

  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [visiblePasswordId, setVisiblePasswordId] = useState<string | null>(
    null,
  );
  const [visibleFieldId, setVisibleFieldId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<VaultItem | undefined>();
  const [folderFilter, setFolderFilter] = useState<FolderFilter>("all");

  const [previewState, setPreviewState] = useState<{
    attachments: VaultAttachment[];
    index: number;
  } | null>(null);

  const [draggingItem, setDraggingItem] = useState<VaultItem | null>(null);
  const [dragPos, setDragPos] = useState({ x: 0, y: 0 });
  const [dropTargetId, setDropTargetId] = useState<FolderFilter | null>(null);

  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressTriggeredRef = useRef(false);
  const pressStartRef = useRef({ x: 0, y: 0 });

  const folderScrollRef = useRef<HTMLDivElement>(null);
  const autoScrollRafRef = useRef<number | null>(null);
  const autoScrollDirRef = useRef<0 | 1 | -1>(0);
  const autoScrollSpeedRef = useRef(0);
  const handleLogout = useLogout();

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
    if (!confirm("Move this password to Trash? You can restore it later."))
      return;
    await deleteItem(id);
  };

  const handleMoveToFolder = async (itemId: string, value: string) => {
    await moveItemToFolder(itemId, value === "" ? null : value);
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchQuery("");
  };

  const openAttachmentPreview = (
    attachments: VaultAttachment[],
    attachment: VaultAttachment,
  ) => {
    const index = attachments.findIndex((a) => a.id === attachment.id);
    setPreviewState({ attachments, index: index === -1 ? 0 : index });
  };

  const stopAutoScroll = () => {
    if (autoScrollRafRef.current != null) {
      cancelAnimationFrame(autoScrollRafRef.current);
      autoScrollRafRef.current = null;
    }
    autoScrollDirRef.current = 0;
    autoScrollSpeedRef.current = 0;
  };

  const startAutoScrollLoop = () => {
    if (autoScrollRafRef.current != null) return;
    const step = () => {
      const el = folderScrollRef.current;
      if (el && autoScrollDirRef.current !== 0) {
        el.scrollLeft += autoScrollDirRef.current * autoScrollSpeedRef.current;
        autoScrollRafRef.current = requestAnimationFrame(step);
      } else {
        autoScrollRafRef.current = null;
      }
    };
    autoScrollRafRef.current = requestAnimationFrame(step);
  };

  const updateFolderAutoScroll = (clientX: number, clientY: number) => {
    const el = folderScrollRef.current;
    if (!el) {
      stopAutoScroll();
      return;
    }
    const rect = el.getBoundingClientRect();

    if (clientY < rect.top - 20 || clientY > rect.bottom + 20) {
      stopAutoScroll();
      return;
    }

    let dir: 0 | 1 | -1 = 0;
    let speed = 0;

    if (clientX < rect.left + AUTOSCROLL_EDGE_PX) {
      const depth = Math.min(
        1,
        (rect.left + AUTOSCROLL_EDGE_PX - clientX) / AUTOSCROLL_EDGE_PX,
      );
      dir = -1;
      speed = AUTOSCROLL_MAX_SPEED * depth;
    } else if (clientX > rect.right - AUTOSCROLL_EDGE_PX) {
      const depth = Math.min(
        1,
        (clientX - (rect.right - AUTOSCROLL_EDGE_PX)) / AUTOSCROLL_EDGE_PX,
      );
      dir = 1;
      speed = AUTOSCROLL_MAX_SPEED * depth;
    }

    autoScrollDirRef.current = dir;
    autoScrollSpeedRef.current = speed;

    if (dir !== 0) {
      startAutoScrollLoop();
    } else {
      stopAutoScroll();
    }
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

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleHeaderPointerDown = (e: React.PointerEvent, item: VaultItem) => {
    if (!isMobile) return;
    longPressTriggeredRef.current = false;
    pressStartRef.current = { x: e.clientX, y: e.clientY };
    const pointerId = e.pointerId;
    const el = e.currentTarget as HTMLElement;

    clearLongPressTimer();
    longPressTimerRef.current = setTimeout(() => {
      longPressTriggeredRef.current = true;
      try {
        el.setPointerCapture(pointerId);
      } catch {
        // ignore
      }
      if (navigator.vibrate) navigator.vibrate(15);
      setDraggingItem(item);
      setDragPos({ x: pressStartRef.current.x, y: pressStartRef.current.y });
    }, LONG_PRESS_MS);
  };

  const handleHeaderPointerMove = (e: React.PointerEvent) => {
    if (!isMobile) return;

    if (!longPressTriggeredRef.current) {
      const dx = e.clientX - pressStartRef.current.x;
      const dy = e.clientY - pressStartRef.current.y;
      if (Math.hypot(dx, dy) > MOVE_CANCEL_PX) {
        clearLongPressTimer();
      }
      return;
    }

    setDragPos({ x: e.clientX, y: e.clientY });
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const target = el?.closest("[data-folder-id]") as HTMLElement | null;
    setDropTargetId((target?.dataset.folderId as FolderFilter) ?? null);

    updateFolderAutoScroll(e.clientX, e.clientY);
  };

  const handleHeaderPointerUp = async (item: VaultItem) => {
    if (!isMobile) return;
    clearLongPressTimer();
    stopAutoScroll();

    if (!longPressTriggeredRef.current) {
      toggleExpanded(item.id);
      return;
    }

    longPressTriggeredRef.current = false;

    if (dropTargetId && dropTargetId !== "all") {
      const newFolderId =
        dropTargetId === "uncategorized" ? null : dropTargetId;
      if (newFolderId !== item.folderId) {
        try {
          await moveItemToFolder(item.id, newFolderId);
        } catch (err) {
          console.error(err);
        }
      }
    }
    setDraggingItem(null);
    setDropTargetId(null);
  };

  const handleHeaderPointerCancel = () => {
    if (!isMobile) return;
    clearLongPressTimer();
    stopAutoScroll();
    longPressTriggeredRef.current = false;
    setDraggingItem(null);
    setDropTargetId(null);
  };

  useEffect(() => {
    if (!draggingItem) stopAutoScroll();
  }, [draggingItem]);

  useEffect(() => {
    return () => stopAutoScroll();
  }, []);

  const mobileFolderChipClass = (id: FolderFilter) =>
    [
      "flex flex-col items-center gap-1 shrink-0 w-16 transition-transform",
      dropTargetId === id ? "scale-110" : "",
    ].join(" ");

  const mobileFolderCircleClass = (id: FolderFilter) =>
    [
      "w-12 h-12 rounded-full flex items-center justify-center border-2 transition-colors",
      dropTargetId === id
        ? "bg-blue-600 border-blue-600 text-white"
        : "bg-slate-100 dark:bg-slate-800 border-transparent text-slate-500 dark:text-slate-400",
    ].join(" ");

  // Brand-new or emptied vault, as opposed to a search or folder with no hits.
  const isEmptyVault =
    !loading && items.length === 0 && !searchQuery && folderFilter === "all";

  return (
    <DashboardLayout onLogout={handleLogout}>
      <div className="space-y-4 mt-4 md:mt-0">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 sm:px-0">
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

          {isEmptyVault ? null : isMobile ? (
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

        {error && (
          <div className="mx-4 sm:mx-0 rounded-lg bg-red-50 dark:bg-red-950/40 px-4 py-3">
            <p className="text-sm font-medium text-red-600 dark:text-red-400">
              {error}
            </p>
          </div>
        )}

        {loading && (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin" />
          </div>
        )}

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
                    <div
                      onPointerDown={(e) => handleHeaderPointerDown(e, item)}
                      onPointerMove={handleHeaderPointerMove}
                      onPointerUp={() => handleHeaderPointerUp(item)}
                      onPointerCancel={handleHeaderPointerCancel}
                      style={isMobile ? { touchAction: "pan-y" } : undefined}
                      className={[
                        "w-full flex items-start justify-between gap-2 select-none",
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
                          onPointerDown={(e) => e.stopPropagation()}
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
                    </div>

                    {isExpanded && (
                      <>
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
                                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 active:scale-90 transition-transform"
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
                                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 active:scale-90 transition-transform"
                              >
                                {visiblePasswordId === item.id ? (
                                  <EyeOff className="w-4 h-4" />
                                ) : (
                                  <Eye className="w-4 h-4" />
                                )}
                              </button>
                              <button
                                onClick={() => handleCopy(item.password)}
                                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 active:scale-90 transition-transform"
                              >
                                <Copy className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {item.customFields &&
                            item.customFields.length > 0 && (
                              <>
                                {item.customFields.map((field) => (
                                  <div key={field.id}>
                                    <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                      {field.label || "Field"}
                                    </label>
                                    <div className="flex items-center gap-1 mt-1">
                                      <code className="flex-1 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-900 px-3 py-2 rounded-lg font-mono truncate">
                                        {field.isSecret
                                          ? visibleFieldId === field.id
                                            ? field.value
                                            : "•".repeat(
                                                Math.min(
                                                  field.value.length,
                                                  14,
                                                ),
                                              )
                                          : field.value}
                                      </code>
                                      {field.isSecret && (
                                        <button
                                          onClick={() =>
                                            setVisibleFieldId(
                                              visibleFieldId === field.id
                                                ? null
                                                : field.id,
                                            )
                                          }
                                          className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 active:scale-90 transition-transform"
                                        >
                                          {visibleFieldId === field.id ? (
                                            <EyeOff className="w-4 h-4" />
                                          ) : (
                                            <Eye className="w-4 h-4" />
                                          )}
                                        </button>
                                      )}
                                      <button
                                        onClick={() => handleCopy(field.value)}
                                        className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 active:scale-90 transition-transform"
                                      >
                                        <Copy className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </>
                            )}
                        </div>

                        {item.attachments && item.attachments.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {item.attachments.map((att) => (
                              <button
                                key={att.id}
                                onClick={() =>
                                  openAttachmentPreview(item.attachments!, att)
                                }
                                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all"
                              >
                                <Paperclip className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate max-w-[120px]">
                                  {att.fileName}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}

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
                            className="px-3 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 active:scale-95 transition-all"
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

        {!loading && filteredItems.length === 0 && (
          <div className="text-center py-16 px-4">
            <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-800 mx-auto mb-4 flex items-center justify-center">
              {isEmptyVault ? (
                <KeyRound className="w-6 h-6 text-slate-400 dark:text-slate-600" />
              ) : (
                <Search className="w-6 h-6 text-slate-400 dark:text-slate-600" />
              )}
            </div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1">
              {isEmptyVault ? "No passwords yet" : "No passwords found"}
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

      {isMobile && draggingItem && (
        <div className="fixed inset-x-0 bottom-0 z-[65] pb-[max(env(safe-area-inset-bottom),1rem)] pt-4 bg-gradient-to-t from-white dark:from-slate-900 from-60% to-transparent">
          <p className="text-center text-xs font-medium text-slate-400 mb-2">
            Drop on a folder
          </p>
          <div
            ref={folderScrollRef}
            className="flex items-start gap-3 overflow-x-auto px-4 pb-1 scrollbar-none"
          >
            <div
              data-folder-id="uncategorized"
              className={mobileFolderChipClass("uncategorized")}
            >
              <div className={mobileFolderCircleClass("uncategorized")}>
                <Inbox className="w-5 h-5" />
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate w-full text-center">
                Unfiled
              </span>
            </div>

            {folders.map((f) => (
              <div
                key={f.id}
                data-folder-id={f.id}
                className={mobileFolderChipClass(f.id)}
              >
                <div className={mobileFolderCircleClass(f.id)}>
                  <span className="text-sm font-semibold">
                    {f.name.slice(0, 1).toUpperCase()}
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate w-full text-center">
                  {f.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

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

      {previewState && (
        <AttachmentPreviewModal
          attachments={previewState.attachments}
          initialIndex={previewState.index}
          onClose={() => setPreviewState(null)}
          downloadAttachment={downloadAttachment}
        />
      )}
    </DashboardLayout>
  );
}
