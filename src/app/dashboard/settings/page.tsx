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

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  KeyRound,
  Download,
  Upload,
  Trash2,
  ShieldAlert,
  FileText,
  ScrollText,
  MessageCircleQuestion,
  ChevronRight,
  X,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Fingerprint,
} from "lucide-react";

import { DashboardLayout } from "@/components/layouts/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { useVault, type VaultItemInput } from "@/hooks/useVault";
import { useProfile } from "@/hooks/useProfile";
import { useVaultStore } from "@/store/vaultStore";
import type { Profile } from "@/types/vault";
import { changeMasterPassword } from "@/lib/crypto/changeMasterPassword";
import { clearVaultData, deleteAccount } from "@/lib/vault/danger-actions";
import { parsePasswordExport } from "@/lib/import/parsePasswordExport";
import { useLogout } from "@/hooks/useLogout";
import {
  BiometricUnsupportedError,
  getAutoPromptPreference,
  setAutoPromptPreference,
  hasBiometricUnlock,
  isPlatformBiometricAvailable,
  registerBiometricUnlock,
  removeBiometricUnlock,
} from "@/lib/crypto/biometric";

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

// ---------------------------------------------------------------------------
// Small building blocks
// ---------------------------------------------------------------------------
function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <h2 className="px-4 sm:px-1 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500 mb-2">
      {children}
    </h2>
  );
}

function SettingsGroup({ children }: { children: ReactNode }) {
  return (
    <div className="divide-y divide-slate-100 dark:divide-slate-800 border-y sm:border sm:rounded-xl border-slate-100 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900/40">
      {children}
    </div>
  );
}

function Switch({
  checked,
  onChange,
  disabled,
  ariaLabel,
}: {
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={onChange}
      disabled={disabled}
      className={[
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200",
        "touch-manipulation disabled:opacity-40 disabled:cursor-not-allowed",
        checked ? "bg-accent-500" : "bg-slate-200 dark:bg-slate-700",
      ].join(" ")}
    >
      <span
        className={[
          "inline-block h-[18px] w-[18px] transform rounded-full bg-white shadow transition-transform duration-200",
          checked ? "translate-x-[22px]" : "translate-x-[2px]",
        ].join(" ")}
      />
    </button>
  );
}

// ---------------------------------------------------------------------------
// Biometric unlock row — set up on this device via the WebAuthn PRF
// extension. Enabling it requires the vault to already be unlocked this
// session (so the raw vault key bytes are in memory to wrap).
// ---------------------------------------------------------------------------
function BiometricUnlockRow({ profile }: { profile: Profile }) {
  const vaultKeyRaw = useVaultStore((s) => s.vaultKeyRaw);

  const [checking, setChecking] = useState(true);
  const [supported, setSupported] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoPrompt, setAutoPrompt] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setAutoPrompt(getAutoPromptPreference());
      const [platformSupported, alreadyEnabled] = await Promise.all([
        isPlatformBiometricAvailable(),
        hasBiometricUnlock(profile.id),
      ]);
      if (!cancelled) {
        setSupported(platformSupported);
        setEnabled(alreadyEnabled);
        setChecking(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [profile.id]);

  if (checking || !supported) return null;

  const handleToggle = async () => {
    setError(null);
    setBusy(true);
    try {
      if (enabled) {
        await removeBiometricUnlock(profile.id);
        setEnabled(false);
      } else {
        if (!vaultKeyRaw) {
          setError(
            "Unlock your vault with your master password once, then try again.",
          );
          return;
        }
        await registerBiometricUnlock(profile.id, profile.email, vaultKeyRaw);
        setEnabled(true);
      }
    } catch (err) {
      setError(
        err instanceof BiometricUnsupportedError
          ? err.message
          : "Something went wrong setting that up. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleAutoPromptToggle = () => {
    const next = !autoPrompt;
    setAutoPrompt(next);
    setAutoPromptPreference(next);
  };

  return (
    <div className="px-4 py-3.5">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 bg-slate-100 dark:bg-slate-800">
          <Fingerprint className="w-[18px] h-[18px] text-slate-600 dark:text-slate-300" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            Biometric unlock
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {enabled
              ? "Enabled on this device"
              : "Use Face ID / fingerprint / Windows Hello to unlock on this device"}
          </p>
        </div>
        {busy ? (
          <Loader2 className="w-4 h-4 text-slate-400 animate-spin shrink-0" />
        ) : (
          <Switch
            checked={enabled}
            onChange={handleToggle}
            disabled={busy}
            ariaLabel="Biometric unlock"
          />
        )}
      </div>
      {enabled && (
        <div className="flex items-center gap-3 mt-3 ml-12">
          <div className="flex-1 min-w-0">
            <p className="text-sm text-slate-900 dark:text-white">
              Open prompt automatically
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Show the biometric prompt as soon as the unlock screen appears
            </p>
          </div>
          <Switch
            checked={autoPrompt}
            onChange={handleAutoPromptToggle}
            ariaLabel="Open biometric prompt automatically"
          />
        </div>
      )}
      {error && (
        <p className="text-xs text-red-600 dark:text-red-400 mt-2 ml-12">
          {error}
        </p>
      )}
    </div>
  );
}

function SettingsRow({
  icon: Icon,
  label,
  description,
  onClick,
  disabled = false,
  danger = false,
  trailing,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  description?: string;
  onClick?: () => void;
  disabled?: boolean;
  danger?: boolean;
  trailing?: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={[
        "w-full flex items-center gap-3 px-4 py-3.5 text-left transition-all duration-100",
        "hover:bg-slate-50 dark:hover:bg-slate-800/50",
        // Mobile has no hover state, so tap feedback relies on :active.
        // touch-manipulation removes the browser's default tap-delay/ghost-click.
        "active:bg-slate-100 dark:active:bg-slate-800 active:scale-[0.99]",
        "touch-manipulation select-none",
        "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:active:bg-transparent disabled:active:scale-100",
      ].join(" ")}
    >
      <div
        className={[
          "w-9 h-9 rounded-full flex items-center justify-center shrink-0",
          danger
            ? "bg-red-50 dark:bg-red-950/40"
            : "bg-slate-100 dark:bg-slate-800",
        ].join(" ")}
      >
        <Icon
          className={[
            "w-[18px] h-[18px]",
            danger
              ? "text-red-600 dark:text-red-400"
              : "text-slate-600 dark:text-slate-300",
          ].join(" ")}
        />
      </div>
      <div className="flex-1 min-w-0">
        <p
          className={[
            "text-sm font-medium truncate",
            danger
              ? "text-red-600 dark:text-red-400"
              : "text-slate-900 dark:text-white",
          ].join(" ")}
        >
          {label}
        </p>
        {description && (
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {description}
          </p>
        )}
      </div>
      {trailing ?? (
        <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
      )}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Modal shell (matches the style already used in FolderBar's modals)
// ---------------------------------------------------------------------------
function ModalShell({
  title,
  onClose,
  children,
  closable = true,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  closable?: boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4"
      onClick={() => closable && onClose()}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {title}
          </h2>
          {closable && (
            <button
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white active:scale-90 transition-transform"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}

function PasswordField({
  value,
  onChange,
  placeholder,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  autoFocus?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        type={visible ? "text" : "password"}
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3.5 py-2.5 pr-10 rounded-lg bg-slate-100 dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 active:scale-90 transition-transform"
      >
        {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Change master password modal
// ---------------------------------------------------------------------------
function ChangePasswordModal({
  profile,
  onClose,
}: {
  profile: Profile;
  onClose: () => void;
}) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const setVaultKey = useVaultStore((s) => s.setVaultKey);

  const canSubmit = current.length > 0 && next.length >= 12 && next === confirm;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSaving(true);
    setError(null);
    try {
      const { vaultKey, vaultKeyRaw } = await changeMasterPassword(
        profile,
        current,
        next,
      );

      setVaultKey(vaultKey, vaultKeyRaw);
      setDone(true);
      setTimeout(onClose, 900);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  if (done) {
    return (
      <ModalShell title="Master password" onClose={onClose} closable={false}>
        <div className="flex flex-col items-center text-center py-4">
          <CheckCircle2 className="w-10 h-10 text-green-500 mb-3" />
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Master password updated.
          </p>
        </div>
      </ModalShell>
    );
  }

  return (
    <ModalShell title="Change master password" onClose={onClose}>
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
        Your master password never leaves your device. If you forget it, vault
        data can&apos;t be recovered.
      </p>
      <div className="space-y-3">
        <PasswordField
          value={current}
          onChange={setCurrent}
          placeholder="Current master password"
          autoFocus
        />
        <PasswordField
          value={next}
          onChange={setNext}
          placeholder="New master password (min 12 characters)"
        />
        <PasswordField
          value={confirm}
          onChange={setConfirm}
          placeholder="Confirm new master password"
        />
      </div>
      {error && (
        <p className="text-xs text-red-600 dark:text-red-400 mt-3">{error}</p>
      )}
      <div className="mt-5 flex gap-2">
        <button
          onClick={onClose}
          className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 active:bg-slate-100 dark:active:bg-slate-800 active:scale-[0.98] transition-all touch-manipulation"
        >
          Cancel
        </button>
        <Button
          onClick={handleSubmit}
          disabled={!canSubmit || saving}
          isLoading={saving}
          className="flex-1"
        >
          Update
        </Button>
      </div>
    </ModalShell>
  );
}

// ---------------------------------------------------------------------------
// Reusable password-confirmed danger action modal
// (used for both "Clear vault data" and "Delete account")
// ---------------------------------------------------------------------------
function DangerConfirmModal({
  title,
  description,
  confirmLabel,
  requireTypedPhrase,
  onClose,
  onConfirm,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  requireTypedPhrase?: string; // e.g. "DELETE"
  onClose: () => void;
  onConfirm: (password: string) => Promise<void>;
}) {
  const [password, setPassword] = useState("");
  const [typedPhrase, setTypedPhrase] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const phraseOk = requireTypedPhrase
    ? typedPhrase === requireTypedPhrase
    : true;
  const canSubmit = password.length > 0 && phraseOk;

  const handleConfirm = async () => {
    if (!canSubmit) return;
    setSaving(true);
    setError(null);
    try {
      await onConfirm(password);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Couldn't verify password. Try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell title={title} onClose={onClose}>
      <div className="flex items-start gap-2.5 rounded-lg bg-red-50 dark:bg-red-950/30 px-3.5 py-3 mb-4">
        <ShieldAlert className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
        <p className="text-xs text-red-700 dark:text-red-300 leading-relaxed">
          {description}
        </p>
      </div>

      <div className="space-y-3">
        <PasswordField
          value={password}
          onChange={setPassword}
          placeholder="Enter your master password"
          autoFocus
        />
        {requireTypedPhrase && (
          <input
            value={typedPhrase}
            onChange={(e) => setTypedPhrase(e.target.value)}
            placeholder={`Type "${requireTypedPhrase}" to confirm`}
            className="w-full px-3.5 py-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/30"
          />
        )}
      </div>

      {error && (
        <p className="text-xs text-red-600 dark:text-red-400 mt-3">{error}</p>
      )}

      <div className="mt-5 flex gap-2">
        <button
          onClick={onClose}
          className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 active:bg-slate-100 dark:active:bg-slate-800 active:scale-[0.98] transition-all touch-manipulation"
        >
          Cancel
        </button>
        <button
          onClick={handleConfirm}
          disabled={!canSubmit || saving}
          className="flex-1 rounded-lg bg-red-600 hover:bg-red-700 active:bg-red-800 active:scale-[0.98] transition-all touch-manipulation py-2.5 text-sm font-medium text-white disabled:opacity-50 disabled:active:scale-100 inline-flex items-center justify-center gap-2"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          {confirmLabel}
        </button>
      </div>
    </ModalShell>
  );
}

// ---------------------------------------------------------------------------
// Main Settings Page
// ---------------------------------------------------------------------------
export default function SettingsPage() {
  const isMobile = useIsMobile();
  const router = useRouter();
  const importInputRef = useRef<HTMLInputElement>(null);

  // Real vault data — decrypted items/folders come straight out of this hook.
  const { items, folders, loading: vaultLoading, importItems } = useVault();

  const {
    profile,
    email,
    name,
    avatarUrl,
    loading: profileLoading,
  } = useProfile();
  const displayName = name || email?.split("@")[0] || "User";
  const displayEmail = email || "";

  const [modal, setModal] = useState<
    "changePassword" | "clearVault" | "deleteAccount" | null
  >(null);
  const [exporting, setExporting] = useState(false);
  const [failedAvatar, setFailedAvatar] = useState<string | null>(null);
  const [importFileName, setImportFileName] = useState<string | null>(null);
  const [importState, setImportState] = useState<
    "idle" | "parsing" | "importing" | "done" | "error"
  >("idle");
  const [importError, setImportError] = useState<string | null>(null);
  const [importSummary, setImportSummary] = useState<{
    imported: number;
    skipped: number;
  } | null>(null);

  const handleExport = async () => {
    if (vaultLoading) return;
    setExporting(true);
    try {
      const exportPayload = {
        exportedAt: new Date().toISOString(),
        version: 1,
        folders: folders.map((f) => ({
          id: f.id,
          name: f.name,
          createdAt: f.createdAt,
        })),
        items: items.map((i) => ({
          id: i.id,
          site: i.site,
          username: i.username,
          password: i.password,
          notes: i.notes ?? "",
          url: i.url ?? "",
          folderId: i.folderId,
          favorite: i.favorite,
          createdAt: i.createdAt,
        })),
      };

      const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `keyra-vault-export-${new Date()
        .toISOString()
        .slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  const handleImportClick = () => importInputRef.current?.click();

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset the input immediately so re-selecting the same file re-fires
    // onChange (browsers don't fire change events for an unchanged value).
    e.target.value = "";
    if (!file) return;

    setImportFileName(file.name);
    setImportError(null);
    setImportSummary(null);
    setImportState("parsing");

    try {
      const text = await file.text();
      const result = parsePasswordExport(file.name, text);

      if (result.items.length === 0) {
        setImportState("error");
        setImportError(
          "Couldn't find any importable items in that file. Make sure it's an unmodified export from Chrome, Bitwarden, LastPass, or Keyra.",
        );
        return;
      }

      setImportState("importing");
      const imported = await importItems(result.items as VaultItemInput[]);
      setImportSummary({ imported, skipped: result.skipped });
      setImportState("done");
    } catch (err) {
      setImportState("error");
      setImportError(
        err instanceof Error ? err.message : "Couldn't read that file.",
      );
    }
  };

  const handleClearVault = async (password: string) => {
    if (!profile)
      throw new Error("Still loading your profile — try again in a moment.");
    await clearVaultData(profile, password);
    // The wipe happens directly against the database, bypassing useVault's
    // local state — reload so every part of the UI reflects the now-empty
    // vault instead of trying to patch state in three different places.
    window.location.reload();
  };

  const handleDeleteAccount = async (password: string) => {
    if (!profile)
      throw new Error("Still loading your profile — try again in a moment.");
    await deleteAccount(profile, password);
    router.push("/");
  };
  const handleLogout = useLogout();
  return (
    <DashboardLayout onLogout={handleLogout}>
      <div className="space-y-6 mt-5 md:mt-0 pb-10">
        {/* Header */}
        <div className="px-4 sm:px-0">
          <h1 className="text-xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Settings
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-1">
            Manage your account, vault, and preferences
          </p>
        </div>

        <div className="max-w-lg space-y-6">
          {/* Account */}
          <div>
            <SectionLabel>Account</SectionLabel>
            <SettingsGroup>
              <div className="flex items-center gap-3 px-4 py-3.5">
                <div className="w-9 h-9 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center text-sm font-semibold text-blue-700 dark:text-blue-300 shrink-0 overflow-hidden">
                  {avatarUrl && avatarUrl !== failedAvatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarUrl}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedAvatar(avatarUrl)}
                      alt={displayName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    displayName.charAt(0).toUpperCase()
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                    {profileLoading ? "Loading…" : displayName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {profileLoading
                      ? "Loading…"
                      : displayEmail
                        ? `${displayEmail} · Signed in with Google`
                        : "Signed in with Google"}
                  </p>
                </div>
              </div>
              <SettingsRow
                icon={KeyRound}
                label="Change master password"
                description="Update the password that unlocks your vault"
                onClick={() => setModal("changePassword")}
              />
              {profile && <BiometricUnlockRow profile={profile} />}
            </SettingsGroup>
          </div>

          {/* Vault */}
          <div>
            <SectionLabel>Vault</SectionLabel>
            <SettingsGroup>
              <SettingsRow
                icon={Download}
                label="Export vault"
                description={
                  exporting
                    ? "Preparing your download…"
                    : `Download a backup of your ${items.length} item${
                        items.length === 1 ? "" : "s"
                      }`
                }
                onClick={handleExport}
                disabled={exporting || vaultLoading}
                trailing={
                  exporting || vaultLoading ? (
                    <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
                  ) : undefined
                }
              />
              <SettingsRow
                icon={Upload}
                label="Import passwords"
                description={
                  importState === "parsing"
                    ? `Reading ${importFileName}…`
                    : importState === "importing"
                      ? `Importing into your vault…`
                      : importState === "done" && importSummary
                        ? `Imported ${importSummary.imported} item${
                            importSummary.imported === 1 ? "" : "s"
                          }${
                            importSummary.skipped > 0
                              ? ` · skipped ${importSummary.skipped}`
                              : ""
                          }`
                        : importState === "error" && importError
                          ? importError
                          : "From Chrome, Bitwarden, LastPass, or CSV"
                }
                onClick={handleImportClick}
                disabled={
                  importState === "parsing" || importState === "importing"
                }
                trailing={
                  importState === "parsing" || importState === "importing" ? (
                    <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
                  ) : importState === "done" ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  ) : importState === "error" ? (
                    <AlertCircle className="w-4 h-4 text-red-500" />
                  ) : undefined
                }
              />
              <SettingsRow
                icon={Trash2}
                label="Trash"
                description="Recover recently deleted items"
                onClick={() => router.push("/dashboard/trash")}
              />
            </SettingsGroup>
            <input
              ref={importInputRef}
              type="file"
              accept=".csv,.json"
              className="hidden"
              onChange={handleImportFile}
            />
          </div>

          {/* Support & Legal */}
          <div>
            <SectionLabel>Support &amp; Legal</SectionLabel>
            <SettingsGroup>
              <SettingsRow
                icon={MessageCircleQuestion}
                label="Contact support"
                onClick={() => window.open("mailto:support@keyra.app")}
              />
              <SettingsRow
                icon={FileText}
                label="Privacy policy"
                onClick={() => window.open("/privacy", "_blank")}
              />
              <SettingsRow
                icon={ScrollText}
                label="Terms of service"
                onClick={() => window.open("/terms", "_blank")}
              />
            </SettingsGroup>
          </div>

          {/* Danger Zone */}
          <div>
            <SectionLabel>Danger zone</SectionLabel>
            <SettingsGroup>
              <SettingsRow
                icon={Trash2}
                label="Clear vault data"
                description="Permanently delete all stored passwords"
                danger
                onClick={() => setModal("clearVault")}
              />
              <SettingsRow
                icon={ShieldAlert}
                label="Delete account"
                description="Permanently delete your account and all data"
                danger
                onClick={() => setModal("deleteAccount")}
              />
            </SettingsGroup>
          </div>
        </div>
      </div>

      {modal === "changePassword" && profile && (
        <ChangePasswordModal profile={profile} onClose={() => setModal(null)} />
      )}

      {modal === "clearVault" && (
        <DangerConfirmModal
          title="Clear vault data"
          description="This permanently deletes every password and folder in your vault. This cannot be undone."
          confirmLabel="Clear vault"
          onClose={() => setModal(null)}
          onConfirm={handleClearVault}
        />
      )}

      {modal === "deleteAccount" && (
        <DangerConfirmModal
          title="Delete account"
          description="This permanently deletes your account, vault, and all associated data. This cannot be undone."
          confirmLabel="Delete account"
          requireTypedPhrase="DELETE"
          onClose={() => setModal(null)}
          onConfirm={handleDeleteAccount}
        />
      )}
    </DashboardLayout>
  );
}
