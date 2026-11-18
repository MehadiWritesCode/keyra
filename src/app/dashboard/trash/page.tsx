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
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  RotateCcw,
  Trash2,
  ShieldAlert,
  Loader2,
  Inbox,
  X,
} from "lucide-react";
import { DashboardLayout } from "@/components/layouts/DashboardLayout";
import { useVault, type VaultItem } from "@/hooks/useVault";
import { useLogout } from "@/hooks/useLogout";

// Skip static prerendering for this route. It's entirely client-state driven
// (vault items, IndexedDB cache) so there's nothing meaningful to prerender,
// and prerendering was what triggered the "indexedDB is not defined" build error.
export const dynamic = "force-dynamic";

function ConfirmModal({
  title,
  description,
  confirmLabel,
  danger = true,
  loading,
  onCancel,
  onConfirm,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {title}
          </h2>
          <button
            onClick={onCancel}
            className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white active:scale-90 transition-transform"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
          {description}
        </p>
        <div className="mt-5 flex gap-2">
          <button
            onClick={onCancel}
            className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 active:bg-slate-100 dark:active:bg-slate-800 active:scale-[0.98] transition-all touch-manipulation"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={[
              "flex-1 rounded-lg py-2.5 text-sm font-medium text-white active:scale-[0.98] transition-all touch-manipulation disabled:opacity-50 inline-flex items-center justify-center gap-2",
              danger
                ? "bg-red-600 hover:bg-red-700 active:bg-red-800"
                : "bg-blue-600 hover:bg-blue-700 active:bg-blue-800",
            ].join(" ")}
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function TrashPage() {
  const router = useRouter();
  const handleLogout = useLogout();
  const {
    trashedItems,
    trashLoading,
    fetchTrashedItems,
    restoreItem,
    permanentlyDeleteItem,
    emptyTrash,
  } = useVault();

  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VaultItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [emptyConfirmOpen, setEmptyConfirmOpen] = useState(false);
  const [emptying, setEmptying] = useState(false);

  useEffect(() => {
    fetchTrashedItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRestore = async (id: string) => {
    setRestoringId(id);
    try {
      await restoreItem(id);
    } finally {
      setRestoringId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await permanentlyDeleteItem(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleEmptyTrash = async () => {
    setEmptying(true);
    try {
      await emptyTrash();
      setEmptyConfirmOpen(false);
    } finally {
      setEmptying(false);
    }
  };

  return (
    <DashboardLayout onLogout={handleLogout}>
      <div className="max-w-lg mx-auto px-4 sm:px-0 py-6 sm:py-10">
        <button
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 mb-5"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Trash
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-1">
              Items are kept here until you delete them permanently
            </p>
          </div>
          {trashedItems.length > 0 && (
            <button
              onClick={() => setEmptyConfirmOpen(true)}
              className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline shrink-0"
            >
              Empty trash
            </button>
          )}
        </div>

        {trashLoading ? (
          <div className="flex items-center justify-center py-16 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        ) : trashedItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3">
              <Inbox className="w-5 h-5 text-slate-400" />
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Trash is empty
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 border-y sm:border sm:rounded-xl border-slate-100 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900/40">
            {trashedItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 px-4 py-3.5"
              >
                <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 text-sm font-semibold text-slate-500 dark:text-slate-400">
                  {(item.site || "?").charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                    {item.site || "Untitled"}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {item.username || "No username"}
                  </p>
                </div>
                <button
                  onClick={() => handleRestore(item.id)}
                  disabled={restoringId === item.id}
                  className="p-2 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 active:scale-90 transition-transform disabled:opacity-50"
                  aria-label="Restore"
                >
                  {restoringId === item.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RotateCcw className="w-4 h-4" />
                  )}
                </button>
                <button
                  onClick={() => setDeleteTarget(item)}
                  className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 active:scale-90 transition-transform"
                  aria-label="Delete permanently"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {deleteTarget && (
        <ConfirmModal
          title="Delete permanently?"
          description={`"${deleteTarget.site || "This item"}" will be permanently deleted. This cannot be undone.`}
          confirmLabel="Delete"
          loading={deleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}

      {emptyConfirmOpen && (
        <ConfirmModal
          title="Empty trash?"
          description="Every item in trash will be permanently deleted. This cannot be undone."
          confirmLabel="Empty trash"
          loading={emptying}
          onCancel={() => setEmptyConfirmOpen(false)}
          onConfirm={handleEmptyTrash}
        />
      )}
    </DashboardLayout>
  );
}
