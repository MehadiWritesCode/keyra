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

import { useRef, useState, type DragEvent } from "react";
import {
  X,
  Upload,
  FileText,
  Image as ImageIcon,
  File as FileIcon,
  Trash2,
  Plus,
  Loader2,
  AlertCircle,
  RotateCw,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { useVault } from "@/hooks/useVault";
import type { VaultItem, VaultItemInput } from "@/hooks/useVault";
import type { CustomField, VaultAttachment } from "@/types/vault";
import { AttachmentPreviewModal } from "@/components/vault/AttachmentPreviewModal";

interface Props {
  initial?: VaultItem;
  onSave: (item: VaultItemInput) => Promise<void>;
  onClose: () => void;
}

interface PendingUpload {
  localId: string;
  file: File;
  previewUrl?: string;
  progress: number;
  status: "uploading" | "done" | "error";
  attachment?: VaultAttachment;
  errorMsg?: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function FileTypeIcon({ mimeType }: { mimeType: string }) {
  if (mimeType.startsWith("image/")) return <ImageIcon className="w-4 h-4" />;
  if (mimeType === "application/pdf") return <FileText className="w-4 h-4" />;
  return <FileIcon className="w-4 h-4" />;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ACCEPTED_TYPES = "image/*,.pdf,.txt,.doc,.docx";

export function VaultItemForm({ initial, onSave, onClose }: Props) {
  const { uploadAttachment, deleteAttachment, downloadAttachment } = useVault();

  const [site, setSite] = useState(initial?.site ?? "");
  const [username, setUsername] = useState(initial?.username ?? "");
  const [password, setPassword] = useState(initial?.password ?? "");
  const [url, setUrl] = useState(initial?.url ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [customFields, setCustomFields] = useState<CustomField[]>(
    initial?.customFields ?? [],
  );
  const [existingAttachments, setExistingAttachments] = useState<
    VaultAttachment[]
  >(initial?.attachments ?? []);
  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const [removedAttachmentPaths, setRemovedAttachmentPaths] = useState<
    string[]
  >([]);

  const [previewAttachment, setPreviewAttachment] = useState<{
    attachment: VaultAttachment;
    index: number;
  } | null>(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const draftItemIdRef = useRef(initial?.id ?? crypto.randomUUID());

  const addCustomField = () => {
    setCustomFields((prev) => [
      ...prev,
      { id: crypto.randomUUID(), label: "", value: "", isSecret: false },
    ]);
  };

  const updateCustomField = (id: string, patch: Partial<CustomField>) => {
    setCustomFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    );
  };

  const removeCustomField = (id: string) => {
    setCustomFields((prev) => prev.filter((f) => f.id !== id));
  };

  const processFiles = async (files: FileList | File[]) => {
    const fileArray = Array.from(files);

    for (const file of fileArray) {
      if (file.size > MAX_FILE_SIZE) {
        setError(`"${file.name}" exceeds the 10MB limit`);
        continue;
      }

      const localId = crypto.randomUUID();
      const previewUrl = file.type.startsWith("image/")
        ? URL.createObjectURL(file)
        : undefined;

      setPendingUploads((prev) => [
        ...prev,
        { localId, file, previewUrl, progress: 0, status: "uploading" },
      ]);

      try {
        const attachment = await uploadAttachment(
          draftItemIdRef.current,
          file,
          (pct) =>
            setPendingUploads((prev) =>
              prev.map((p) =>
                p.localId === localId ? { ...p, progress: pct } : p,
              ),
            ),
        );

        setPendingUploads((prev) =>
          prev.map((p) =>
            p.localId === localId
              ? { ...p, status: "done", progress: 100, attachment }
              : p,
          ),
        );
      } catch (err) {
        console.error(err);
        setPendingUploads((prev) =>
          prev.map((p) =>
            p.localId === localId
              ? { ...p, status: "error", errorMsg: "Upload failed" }
              : p,
          ),
        );
      }
    }
  };

  const retryUpload = async (localId: string) => {
    const pending = pendingUploads.find((p) => p.localId === localId);
    if (!pending) return;

    setPendingUploads((prev) =>
      prev.map((p) =>
        p.localId === localId
          ? { ...p, status: "uploading", progress: 0, errorMsg: undefined }
          : p,
      ),
    );

    try {
      const attachment = await uploadAttachment(
        draftItemIdRef.current,
        pending.file,
        (pct) =>
          setPendingUploads((prev) =>
            prev.map((p) =>
              p.localId === localId ? { ...p, progress: pct } : p,
            ),
          ),
      );
      setPendingUploads((prev) =>
        prev.map((p) =>
          p.localId === localId
            ? { ...p, status: "done", progress: 100, attachment }
            : p,
        ),
      );
    } catch (err) {
      console.error(err);
      setPendingUploads((prev) =>
        prev.map((p) =>
          p.localId === localId
            ? { ...p, status: "error", errorMsg: "Upload failed" }
            : p,
        ),
      );
    }
  };

  const removePendingUpload = async (localId: string) => {
    const pending = pendingUploads.find((p) => p.localId === localId);
    if (pending?.previewUrl) URL.revokeObjectURL(pending.previewUrl);

    if (pending?.attachment) {
      try {
        await deleteAttachment(pending.attachment.storagePath);
      } catch (err) {
        console.error(err);
      }
    }

    setPendingUploads((prev) => prev.filter((p) => p.localId !== localId));
  };

  const removeExistingAttachment = (attachment: VaultAttachment) => {
    setExistingAttachments((prev) =>
      prev.filter((a) => a.id !== attachment.id),
    );
    setRemovedAttachmentPaths((prev) => [...prev, attachment.storagePath]);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
    }
    e.target.value = "";
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
  };

  const allAttachments: VaultAttachment[] = [
    ...existingAttachments,
    ...pendingUploads
      .filter((p) => p.status === "done" && p.attachment)
      .map((p) => p.attachment!),
  ];

  const openPreview = (attachment: VaultAttachment) => {
    const index = allAttachments.findIndex((a) => a.id === attachment.id);
    setPreviewAttachment({ attachment, index: index === -1 ? 0 : index });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!site.trim() || !username.trim() || !password) {
      setError("Site, username, and password are required");
      return;
    }

    const stillUploading = pendingUploads.some((p) => p.status === "uploading");
    if (stillUploading) {
      setError("Please wait for attachments to finish uploading");
      return;
    }

    setSaving(true);
    try {
      await Promise.all(
        removedAttachmentPaths.map((path) =>
          deleteAttachment(path).catch((err) => console.error(err)),
        ),
      );

      const finalAttachments: VaultAttachment[] = [
        ...existingAttachments,
        ...pendingUploads
          .filter((p) => p.status === "done" && p.attachment)
          .map((p) => p.attachment!),
      ];

      const cleanCustomFields = customFields
        .filter((f) => f.label.trim() || f.value.trim())
        .map((f) => ({ ...f, label: f.label.trim() }));

      await onSave({
        site: site.trim(),
        username: username.trim(),
        password,
        url: url.trim() || undefined,
        notes: notes.trim() || undefined,
        customFields: cleanCustomFields.length ? cleanCustomFields : undefined,
        attachments: finalAttachments.length ? finalAttachments : undefined,
      });
      onClose();
    } catch (err) {
      console.error(err);
      setError("Failed to save. Please try again.");
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 z-10 bg-white dark:bg-slate-900 flex items-center justify-between px-6 py-5 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            {initial ? "Edit password" : "Add password"}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 -mr-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-90 transition-transform"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 pb-8 pt-4 space-y-4">
          <Input
            label="Site name"
            placeholder="GitHub"
            value={site}
            onChange={(e) => setSite(e.target.value)}
            required
          />
          <Input
            label="Username or email"
            placeholder="you@example.com"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
          <Input
            label="Password"
            type="text"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <Input
            label="Website URL"
            type="url"
            placeholder="https://github.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <Textarea
            label="Notes"
            placeholder="Optional"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
          />

          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Custom fields
              </label>
              <button
                type="button"
                onClick={addCustomField}
                className="flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 active:scale-95 transition-transform"
              >
                <Plus className="w-3.5 h-3.5" />
                Add field
              </button>
            </div>

            {customFields.length > 0 && (
              <div className="space-y-2">
                {customFields.map((field) => (
                  <div
                    key={field.id}
                    className="flex items-start gap-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 p-2.5"
                  >
                    <div className="flex-1 space-y-1.5 min-w-0">
                      <input
                        value={field.label}
                        onChange={(e) =>
                          updateCustomField(field.id, {
                            label: e.target.value,
                          })
                        }
                        placeholder="Label (e.g. Backup code)"
                        className="w-full px-2.5 py-1.5 rounded-md bg-white dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                      <input
                        value={field.value}
                        onChange={(e) =>
                          updateCustomField(field.id, {
                            value: e.target.value,
                          })
                        }
                        placeholder="Value"
                        className="w-full px-2.5 py-1.5 rounded-md bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder-slate-400 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                      <label className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
                        <input
                          type="checkbox"
                          checked={field.isSecret}
                          onChange={(e) =>
                            updateCustomField(field.id, {
                              isSecret: e.target.checked,
                            })
                          }
                          className="rounded"
                        />
                        Treat as secret (masked by default)
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeCustomField(field.id)}
                      className="p-1.5 mt-0.5 text-slate-400 hover:text-red-500 active:scale-90 transition-transform"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2.5 pt-1">
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Attachments
            </label>

            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
              className={[
                "relative flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed px-4 py-6 cursor-pointer transition-colors",
                dragActive
                  ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30"
                  : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/40",
              ].join(" ")}
            >
              <Upload
                className={[
                  "w-5 h-5 transition-colors",
                  dragActive
                    ? "text-blue-600 dark:text-blue-400"
                    : "text-slate-400",
                ].join(" ")}
              />
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Click to upload
                </span>{" "}
                or drag and drop
              </p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                Images, PDF, or documents — up to 10MB
              </p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept={ACCEPTED_TYPES}
                onChange={handleFileInputChange}
                className="hidden"
              />
            </div>

            {(existingAttachments.length > 0 || pendingUploads.length > 0) && (
              <div className="space-y-2">
                {existingAttachments.map((att) => (
                  <div
                    key={att.id}
                    className="group flex items-center gap-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 px-3 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => openPreview(att)}
                      className="w-9 h-9 rounded-md bg-white dark:bg-slate-900 flex items-center justify-center shrink-0 text-slate-500 dark:text-slate-400 overflow-hidden"
                    >
                      <FileTypeIcon mimeType={att.mimeType} />
                    </button>
                    <button
                      type="button"
                      onClick={() => openPreview(att)}
                      className="flex-1 min-w-0 text-left"
                    >
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {att.fileName}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {formatFileSize(att.fileSize)}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeExistingAttachment(att)}
                      className="p-1.5 text-slate-400 hover:text-red-500 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 active:scale-90 transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}

                {pendingUploads.map((pending) => (
                  <div
                    key={pending.localId}
                    className="group flex items-center gap-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 px-3 py-2.5"
                  >
                    <div className="w-9 h-9 rounded-md bg-white dark:bg-slate-900 flex items-center justify-center shrink-0 overflow-hidden">
                      {pending.previewUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={pending.previewUrl}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <FileTypeIcon
                          mimeType={
                            pending.file.type || "application/octet-stream"
                          }
                        />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {pending.file.name}
                      </p>

                      {pending.status === "uploading" && (
                        <div className="mt-1 h-1 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className="h-full bg-blue-600 transition-all duration-200 ease-out rounded-full"
                            style={{ width: `${pending.progress}%` }}
                          />
                        </div>
                      )}

                      {pending.status === "done" && (
                        <p className="text-[11px] text-slate-400">
                          {formatFileSize(pending.file.size)}
                        </p>
                      )}

                      {pending.status === "error" && (
                        <div className="flex items-center gap-1 mt-0.5">
                          <AlertCircle className="w-3 h-3 text-red-500 shrink-0" />
                          <p className="text-[11px] text-red-500">
                            {pending.errorMsg ?? "Upload failed"}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      {pending.status === "uploading" && (
                        <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
                      )}
                      {pending.status === "error" && (
                        <button
                          type="button"
                          onClick={() => retryUpload(pending.localId)}
                          className="p-1.5 text-slate-400 hover:text-blue-500 active:scale-90 transition-transform"
                          title="Retry"
                        >
                          <RotateCw className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removePendingUpload(pending.localId)}
                        className="p-1.5 text-slate-400 hover:text-red-500 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 active:scale-90 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg bg-red-50 dark:bg-red-950/40 px-4 py-3">
              <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
              <p className="text-sm font-medium text-red-600 dark:text-red-400">
                {error}
              </p>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button type="submit" fullWidth isLoading={saving}>
              Save
            </Button>
          </div>
        </form>
      </div>

      {previewAttachment && (
        <AttachmentPreviewModal
          attachments={allAttachments}
          initialIndex={previewAttachment.index}
          onClose={() => setPreviewAttachment(null)}
          downloadAttachment={downloadAttachment}
        />
      )}
    </div>
  );
}
