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

import { useEffect, useState } from "react";
import {
  Plus,
  FolderOpen,
  FolderPlus,
  Inbox,
  Pencil,
  X,
  Trash2,
  ChevronDown,
  Check,
} from "lucide-react";
import type { VaultFolder } from "@/hooks/useVault";

export type FolderFilter = "all" | "uncategorized" | string;

interface Props {
  folders: VaultFolder[];
  activeFilter: FolderFilter;
  onSelectFilter: (f: FolderFilter) => void;
  folderCounts: Record<string, number>;
  uncategorizedCount: number;
  totalCount: number;
  dropTargetId: FolderFilter | null;
  isDragging: boolean;
  onAddFolder: (name: string) => Promise<void>;
  onRenameFolder: (id: string, name: string) => Promise<void>;
  onDeleteFolder: (id: string) => Promise<void>;
}

// Same mobile/desktop split logic used across the vault UI.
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

export function FolderBar({
  folders,
  activeFilter,
  onSelectFilter,
  folderCounts,
  uncategorizedCount,
  totalCount,
  dropTargetId,
  isDragging,
  onAddFolder,
  onRenameFolder,
  onDeleteFolder,
}: Props) {
  const isMobile = useIsMobile();

  const [addOpen, setAddOpen] = useState(false);
  const [addValue, setAddValue] = useState("");
  const [editFolder, setEditFolder] = useState<VaultFolder | null>(null);
  const [editValue, setEditValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const handleAdd = async () => {
    const name = addValue.trim();
    if (!name) return;
    setSaving(true);
    try {
      await onAddFolder(name);
      setAddValue("");
      setAddOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleRename = async () => {
    if (!editFolder) return;
    const name = editValue.trim();
    if (!name) return;
    setSaving(true);
    try {
      await onRenameFolder(editFolder.id, name);
      setEditFolder(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editFolder) return;
    if (
      !confirm(
        `Delete "${editFolder.name}"? Items inside will become uncategorized.`,
      )
    )
      return;
    setSaving(true);
    try {
      await onDeleteFolder(editFolder.id);
      setEditFolder(null);
      if (activeFilter === editFolder.id) onSelectFilter("all");
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (folder: VaultFolder) => {
    setEditFolder(folder);
    setEditValue(folder.name);
  };

  // Clean, flat chip style — no scale/ring drama, just a subtle border
  // and a solid fill when active.
  const chipBase =
    "shrink-0 flex items-center gap-1.5 px-3 h-8 rounded-full text-[13px] font-medium border transition-colors";

  const chipClass = (id: FolderFilter, active: boolean) =>
    [
      chipBase,
      active
        ? "bg-blue-600 border-blue-600 text-white"
        : "bg-transparent border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300",
      isDragging && dropTargetId === id
        ? "border-blue-500 bg-blue-50 dark:bg-blue-950/40"
        : "",
    ].join(" ");

  const activeLabel =
    activeFilter === "all"
      ? "All"
      : activeFilter === "uncategorized"
        ? "Unfiled"
        : (folders.find((f) => f.id === activeFilter)?.name ?? "All");

  const activeCount =
    activeFilter === "all"
      ? totalCount
      : activeFilter === "uncategorized"
        ? uncategorizedCount
        : (folderCounts[activeFilter] ?? 0);

  const activeIcon =
    activeFilter === "all" ? (
      <FolderOpen className="w-3.5 h-3.5 shrink-0" />
    ) : activeFilter === "uncategorized" ? (
      <Inbox className="w-3.5 h-3.5 shrink-0" />
    ) : null;

  return (
    <>
      <div className="px-4 sm:px-0">
        {isMobile ? (
          // Mobile: single dropdown trigger instead of horizontal scroll chips
          <div className="flex items-center gap-2">
            <button
              onClick={() => setDropdownOpen(true)}
              className="flex-1 min-w-0 flex items-center gap-2 px-3.5 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-white"
            >
              {activeIcon}
              <span className="truncate">{activeLabel}</span>
              <span className="opacity-60 text-xs tabular-nums">
                {activeCount}
              </span>
              <ChevronDown className="w-4 h-4 ml-auto text-slate-400 shrink-0" />
            </button>

            <button
              onClick={() => setAddOpen(true)}
              title="New folder"
              aria-label="New folder"
              className="shrink-0 w-10 h-10 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500"
            >
              <FolderPlus className="w-4 h-4" />
            </button>
          </div>
        ) : (
          // Desktop: original horizontal chip row (also used as drag-drop targets)
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-none">
            <button
              data-folder-id="all"
              onClick={() => onSelectFilter("all")}
              className={chipClass("all", activeFilter === "all")}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              All
              <span className="opacity-60 text-xs tabular-nums">
                {totalCount}
              </span>
            </button>

            <button
              data-folder-id="uncategorized"
              onClick={() => onSelectFilter("uncategorized")}
              className={chipClass(
                "uncategorized",
                activeFilter === "uncategorized",
              )}
            >
              <Inbox className="w-3.5 h-3.5" />
              Unfiled
              <span className="opacity-60 text-xs tabular-nums">
                {uncategorizedCount}
              </span>
            </button>

            {folders.map((folder) => {
              const active = activeFilter === folder.id;
              return (
                <button
                  key={folder.id}
                  data-folder-id={folder.id}
                  onClick={() => {
                    if (active) {
                      openEdit(folder);
                    } else {
                      onSelectFilter(folder.id);
                    }
                  }}
                  className={chipClass(folder.id, active)}
                >
                  <span className="truncate max-w-[110px]">{folder.name}</span>
                  <span className="opacity-60 text-xs tabular-nums">
                    {folderCounts[folder.id] ?? 0}
                  </span>
                  {active && <Pencil className="w-3 h-3 ml-0.5 opacity-70" />}
                </button>
              );
            })}

            {/* New folder — plain outline icon button, same height as chips */}
            <button
              onClick={() => setAddOpen(true)}
              title="New folder"
              aria-label="New folder"
              className="shrink-0 w-8 h-8 flex items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 hover:text-blue-600 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
            >
              <FolderPlus className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Mobile folder dropdown sheet */}
      {dropdownOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm"
          onClick={() => setDropdownOpen(false)}
        >
          <div
            className="w-full sm:max-w-sm max-h-[70vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white dark:bg-slate-900 p-3 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => {
                onSelectFilter("all");
                setDropdownOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-3 rounded-lg text-sm font-medium text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <FolderOpen className="w-4 h-4 shrink-0 text-slate-400" />
              <span className="flex-1 text-left truncate">All</span>
              <span className="opacity-60 text-xs tabular-nums">
                {totalCount}
              </span>
              {activeFilter === "all" && (
                <Check className="w-4 h-4 text-blue-600 shrink-0" />
              )}
            </button>

            <button
              onClick={() => {
                onSelectFilter("uncategorized");
                setDropdownOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-3 rounded-lg text-sm font-medium text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Inbox className="w-4 h-4 shrink-0 text-slate-400" />
              <span className="flex-1 text-left truncate">Unfiled</span>
              <span className="opacity-60 text-xs tabular-nums">
                {uncategorizedCount}
              </span>
              {activeFilter === "uncategorized" && (
                <Check className="w-4 h-4 text-blue-600 shrink-0" />
              )}
            </button>

            {folders.length > 0 && (
              <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
            )}

            {folders.map((folder) => (
              <div key={folder.id} className="flex items-center gap-1">
                <button
                  onClick={() => {
                    onSelectFilter(folder.id);
                    setDropdownOpen(false);
                  }}
                  className="flex-1 min-w-0 flex items-center gap-2.5 px-3 py-3 rounded-lg text-sm font-medium text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <span className="flex-1 text-left truncate">
                    {folder.name}
                  </span>
                  <span className="opacity-60 text-xs tabular-nums">
                    {folderCounts[folder.id] ?? 0}
                  </span>
                  {activeFilter === folder.id && (
                    <Check className="w-4 h-4 text-blue-600 shrink-0" />
                  )}
                </button>
                <button
                  onClick={() => {
                    openEdit(folder);
                    setDropdownOpen(false);
                  }}
                  className="p-2.5 text-slate-400"
                  aria-label={`Edit ${folder.name}`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}

            <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

            <button
              onClick={() => {
                setDropdownOpen(false);
                setAddOpen(true);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-3 rounded-lg text-sm font-medium text-blue-600 dark:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Plus className="w-4 h-4 shrink-0" />
              New folder
            </button>
          </div>
        </div>
      )}

      {/* Add folder modal */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4"
          onClick={() => !saving && setAddOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                New folder
              </h2>
              <button
                onClick={() => setAddOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              autoFocus
              value={addValue}
              onChange={(e) => setAddValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAdd()}
              placeholder="e.g. Work, Social, Banking"
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => setAddOpen(false)}
                className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                onClick={handleAdd}
                disabled={saving || !addValue.trim()}
                className="flex-1 rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white disabled:opacity-50"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rename / delete folder modal */}
      {editFolder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4"
          onClick={() => !saving && setEditFolder(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Edit folder
              </h2>
              <button
                onClick={() => setEditFolder(null)}
                className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              autoFocus
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleRename()}
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <div className="mt-4 flex gap-2">
              <button
                onClick={handleDelete}
                disabled={saving}
                className="px-3.5 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-50"
                aria-label="Delete folder"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                onClick={handleRename}
                disabled={saving || !editValue.trim()}
                className="flex-1 rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white disabled:opacity-50"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
