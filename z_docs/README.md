# Keyra — Docs

Keyra is a personal **zero-knowledge password manager**. Your passwords are encrypted in your browser before they are saved. The server and database only see scrambled data.

## What you can do

- Sign in with Google, then unlock the vault with a master password (or biometrics on a device you choose)
- Save logins (site, username, password, notes, URL, custom fields)
- Organize with folders, favorites and search
- Attach encrypted files
- Delete to trash and restore
- Work offline and sync later
- Check vault health and breached passwords
- Generate memorable passwords
- Import and export
- Install as an app (PWA)

## Feature docs

| Feature | File |
| --- | --- |
| Sign in with Google, sessions, route protection | [auth.md](./features/auth.md) |
| Master password: setup, unlock, change, lockout | [master-password.md](./features/master-password.md) |
| Biometric unlock (Face ID, fingerprint, Windows Hello) | [biometric-unlock.md](./features/biometric-unlock.md) |
| How encryption works | [encryption.md](./architecture/encryption.md) |
| Auto-lock after idle | [auto-lock.md](./features/auto-lock.md) |
| Vault items (add, edit, delete, search, copy) | [vault-items.md](./features/vault-items.md) |
| Folders and drag-and-drop | [folders.md](./features/folders.md) |
| File attachments | [attachments.md](./features/attachments.md) |
| Trash | [trash.md](./features/trash.md) |
| Offline mode and sync | [offline.md](./features/offline.md) |
| Import and export | [import-export.md](./features/import-export.md) |
| Security check (vault health, breach check) | [security-check.md](./features/security-check.md) |
| Password generator | [password-generator.md](./features/password-generator.md) |
| Settings page and danger zone | [settings.md](./features/settings.md) |
| Layout, menu, theme, UI parts | [ui-layout.md](./architecture/ui-layout.md) |
| PWA (install, offline app shell) | [pwa.md](./features/pwa.md) |

## Setup and reference

| Topic | File |
| --- | --- |
| Database tables and storage | [database.md](./architecture/database.md) |
| Install, env variables, run | [setup.md](./guides/setup.md) |
| Folder structure | [project-structure.md](./architecture/project-structure.md) |
| Known limits, bugs and ideas | [limits-and-notes.md](./guides/limits-and-notes.md) |

## Tech stack (short)

- Next.js 16 (App Router, webpack) + React 19 + TypeScript + Tailwind CSS 4
- Supabase: Auth (Google), PostgreSQL with Row Level Security, Storage
- Web Crypto API (AES-256-GCM) and `hash-wasm` (Argon2id)
- WebAuthn (PRF extension) for optional biometric unlock
- Zustand (keeps the vault key in memory only)
- IndexedDB via `idb` (offline cache)
- Serwist (service worker)
- Lucide icons

## Big picture

```
Google sign-in  ->  Supabase session
        |
        v
Master password  ->  Argon2id  ->  master key
(or biometrics -> device key, if turned on)
        |
        v
master key unlocks the vault key (random AES key)
        |
        v
vault key encrypts / decrypts every item, folder name, file
        |
        v
Supabase stores only encrypted data
```
