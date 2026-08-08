"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import type { VaultItem, VaultItemInput } from "@/hooks/useVault";

interface Props {
  initial?: VaultItem;
  onSave: (item: VaultItemInput) => Promise<void>;
  onClose: () => void;
}

export function VaultItemForm({ initial, onSave, onClose }: Props) {
  const [site, setSite] = useState(initial?.site ?? "");
  const [username, setUsername] = useState(initial?.username ?? "");
  const [password, setPassword] = useState(initial?.password ?? "");
  const [url, setUrl] = useState(initial?.url ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!site.trim() || !username.trim() || !password) {
      setError("Site, username, and password are required");
      return;
    }

    setSaving(true);
    try {
      await onSave({
        site: site.trim(),
        username: username.trim(),
        password,
        url: url.trim() || undefined,
        notes: notes.trim() || undefined,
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
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Sheet / Modal */}
      <div className="relative w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-slate-900 flex items-center justify-between px-6 py-5">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            {initial ? "Edit password" : "Add password"}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 -mr-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 pb-8 space-y-4">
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

          {error && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950/40 px-4 py-3">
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
    </div>
  );
}
