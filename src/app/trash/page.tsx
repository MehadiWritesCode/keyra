"use client";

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

// Skip static prerendering for this route. It's entirely client-state driven
// (vault items, IndexedDB cache) so there's nothing meaningful to prerender,
// and prerendering was what triggered the "indexedDB is not defined" build error.
export const dynamic = "force-dynamic";

// ---------------------------------------------------------------------------
// Confirm modal (empty trash / permanently delete one item)
// ---------------------------------------------------------------------------
function ConfirmModal({
  title,
  description,
  confirmLabel,
  onClose,
  onConfirm,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    setSaving(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {title}
          </h2>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-start gap-2.5 rounded-lg bg-red-50 dark:bg-red-950/30 px-3.5 py-3 mb-4">
          <ShieldAlert className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
          <p className="text-xs text-red-700 dark:text-red-300 leading-relaxed">
            {description}
          </p>
        </div>

        {error && (
          <p className="text-xs text-red-600 dark:text-red-400 mb-3">{error}</p>
        )}

        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={saving}
            className="flex-1 rounded-lg bg-red-600 hover:bg-red-700 py-2.5 text-sm font-medium text-white disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Single trashed item row
// ---------------------------------------------------------------------------
function TrashItemRow({
  item,
  onRestore,
  onDeleteForever,
}: {
  item: VaultItem;
  onRestore: (id: string) => Promise<void>;
  onDeleteForever: (id: string) => void;
}) {
  const [restoring, setRestoring] = useState(false);

  const handleRestore = async () => {
    setRestoring(true);
    try {
      await onRestore(item.id);
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="flex items-center gap-3 px-4 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
      <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          {item.site?.charAt(0)?.toUpperCase() || "?"}
        </span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
          {item.site || "Untitled"}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
          {item.username}
        </p>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <button
          onClick={handleRestore}
          disabled={restoring}
          title="Restore"
          className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:text-slate-400 dark:hover:text-blue-400 dark:hover:bg-blue-950/40 disabled:opacity-50"
        >
          {restoring ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RotateCcw className="w-4 h-4" />
          )}
        </button>
        <button
          onClick={() => onDeleteForever(item.id)}
          title="Delete forever"
          className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:text-slate-400 dark:hover:text-red-400 dark:hover:bg-red-950/40"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Trash Page
// ---------------------------------------------------------------------------
export default function TrashPage() {
  const router = useRouter();
  const {
    trashedItems,
    trashLoading,
    fetchTrashedItems,
    restoreItem,
    permanentlyDeleteItem,
    emptyTrash,
  } = useVault();

  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [emptyTrashOpen, setEmptyTrashOpen] = useState(false);

  useEffect(() => {
    fetchTrashedItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRestore = async (id: string) => {
    await restoreItem(id);
  };

  const handleDeleteForever = async () => {
    if (!deleteTargetId) return;
    await permanentlyDeleteItem(deleteTargetId);
    setDeleteTargetId(null);
  };

  const handleEmptyTrash = async () => {
    await emptyTrash();
  };

  return (
    <DashboardLayout onLogout={() => console.log("logout")}>
      <div className="space-y-6 mt-5 md:mt-0 pb-10">
        {/* Header */}
        <div className="px-4 sm:px-0 flex items-start justify-between gap-3">
          <div>
            <button
              onClick={() => router.back()}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to settings
            </button>
            <h1 className="text-xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Trash
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-1">
              Restore recently deleted items, or delete them forever
            </p>
          </div>

          {trashedItems.length > 0 && (
            <button
              onClick={() => setEmptyTrashOpen(true)}
              className="shrink-0 rounded-lg border border-red-200 dark:border-red-900/60 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
            >
              Empty trash
            </button>
          )}
        </div>

        <div className="max-w-lg">
          {trashLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-5 h-5 text-slate-400 animate-spin" />
            </div>
          ) : trashedItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center px-4">
              <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3">
                <Inbox className="w-5 h-5 text-slate-400" />
              </div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Trash is empty
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Deleted items will show up here
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border-y sm:border sm:rounded-xl border-slate-100 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900/40">
              {trashedItems.map((item) => (
                <TrashItemRow
                  key={item.id}
                  item={item}
                  onRestore={handleRestore}
                  onDeleteForever={(id) => setDeleteTargetId(id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {deleteTargetId && (
        <ConfirmModal
          title="Delete forever"
          description="This item will be permanently deleted and cannot be recovered."
          confirmLabel="Delete forever"
          onClose={() => setDeleteTargetId(null)}
          onConfirm={handleDeleteForever}
        />
      )}

      {emptyTrashOpen && (
        <ConfirmModal
          title="Empty trash"
          description={`This will permanently delete all ${trashedItems.length} item(s) in trash. This cannot be undone.`}
          confirmLabel="Empty trash"
          onClose={() => setEmptyTrashOpen(false)}
          onConfirm={handleEmptyTrash}
        />
      )}
    </DashboardLayout>
  );
}
