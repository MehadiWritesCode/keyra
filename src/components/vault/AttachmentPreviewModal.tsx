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
  X,
  Download,
  ChevronLeft,
  ChevronRight,
  Loader2,
  FileText,
  File as FileIcon,
} from "lucide-react";
import type { VaultAttachment } from "@/types/vault";

interface Props {
  attachments: VaultAttachment[];
  initialIndex: number;
  onClose: () => void;
  downloadAttachment: (attachment: VaultAttachment) => Promise<Blob>;
}

export function AttachmentPreviewModal({
  attachments,
  initialIndex,
  onClose,
  downloadAttachment,
}: Props) {
  const [index, setIndex] = useState(initialIndex);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const current = attachments[index];
  const isImage = current?.mimeType.startsWith("image/");
  const isPdf = current?.mimeType === "application/pdf";

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;

    const load = async () => {
      setLoading(true);
      setError(false);
      setBlobUrl(null);
      try {
        const blob = await downloadAttachment(current);
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setBlobUrl(objectUrl);
      } catch (err) {
        console.error(err);
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    if (current) load();

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [current, downloadAttachment]);

  const goPrev = () =>
    setIndex((i) => (i - 1 + attachments.length) % attachments.length);
  const goNext = () => setIndex((i) => (i + 1) % attachments.length);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const handleDownload = () => {
    if (!blobUrl || !current) return;
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = current.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  if (!current) return null;

  return (
    <div className="fixed inset-0 z-[80] flex flex-col bg-black/90 backdrop-blur-sm">
      <div className="flex items-center justify-between px-4 sm:px-6 py-4 shrink-0">
        <div className="min-w-0 pr-3">
          <p className="text-sm font-medium text-white truncate">
            {current.fileName}
          </p>
          {attachments.length > 1 && (
            <p className="text-xs text-white/50">
              {index + 1} of {attachments.length}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={handleDownload}
            disabled={!blobUrl}
            className="p-2.5 text-white/80 hover:text-white hover:bg-white/10 rounded-full active:scale-90 transition-all disabled:opacity-30"
            title="Download"
          >
            <Download className="w-5 h-5" />
          </button>
          <button
            onClick={onClose}
            className="p-2.5 text-white/80 hover:text-white hover:bg-white/10 rounded-full active:scale-90 transition-all"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center relative px-4 sm:px-16 pb-6 min-h-0">
        {attachments.length > 1 && (
          <button
            onClick={goPrev}
            className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-full active:scale-90 transition-all z-10"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        <div className="max-w-full max-h-full flex items-center justify-center">
          {loading && (
            <div className="flex flex-col items-center gap-3 text-white/60">
              <Loader2 className="w-8 h-8 animate-spin" />
              <p className="text-sm">Decrypting…</p>
            </div>
          )}

          {!loading && error && (
            <div className="flex flex-col items-center gap-2 text-white/60">
              <FileText className="w-10 h-10" />
              <p className="text-sm">Couldn&apos;t load this file</p>
            </div>
          )}

          {!loading && !error && blobUrl && isImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={blobUrl}
              alt={current.fileName}
              className="max-w-full max-h-[75vh] object-contain rounded-lg shadow-2xl"
            />
          )}

          {!loading && !error && blobUrl && isPdf && (
            <iframe
              src={blobUrl}
              title={current.fileName}
              className="w-[90vw] sm:w-[70vw] h-[75vh] rounded-lg bg-white"
            />
          )}

          {!loading && !error && blobUrl && !isImage && !isPdf && (
            <div className="flex flex-col items-center gap-3 text-white/70">
              <FileIcon className="w-12 h-12" />
              <p className="text-sm">Preview not available</p>
              <button
                onClick={handleDownload}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 transition-all text-sm"
              >
                <Download className="w-4 h-4" />
                Download to view
              </button>
            </div>
          )}
        </div>

        {attachments.length > 1 && (
          <button
            onClick={goNext}
            className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-full active:scale-90 transition-all z-10"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}
      </div>
    </div>
  );
}
