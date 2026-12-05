# Keyra

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Visit-brightgreen)](https://keyra-vault.vercel.app)
[![License: AGPL v3](https://img.shields.io/badge/License-AGPLv3-blue.svg)](https://www.gnu.org/licenses/agpl-3.0)

A personal, zero-knowledge password manager built with Next.js and Supabase — inspired by Bitwarden's architecture.

Full documentation lives in [`z_docs/`](./z_docs/README.md).

## License

Copyright © 2026 **Md. Mehadi Hasan**.

Keyra is licensed under the [GNU Affero General Public License v3.0](./LICENSE) (AGPL-3.0-only), with additional attribution and naming terms under Section 7 of the AGPL-3.0. See [NOTICE.md](./NOTICE.md) for details.

Created by **Md. Mehadi Hasan**.

## Features

- 🔐 **Zero-knowledge encryption** — your master password never leaves your browser
- 🔑 **Google Sign-In** for authentication, with a separate master password for vault encryption
- 🛡️ **AES-256-GCM** encryption for all vault data (items, folder names, and attachments)
- 🧂 **Argon2id key derivation** (WASM, via `hash-wasm`) to derive the key that protects your vault key
- 👆 **Biometric unlock** (optional) — Face ID, fingerprint or Windows Hello on a device you choose, using WebAuthn PRF
- ⏱️ **Auto-lock** after 5 minutes idle, plus a manual **Lock vault** button
- 📁 **Folders** to organize items, with drag and drop
- 📎 **Encrypted file attachments**, stored in Supabase Storage
- 🗑️ **Trash** — soft-delete with restore, permanent delete, and empty trash
- 🩺 **Security check** — weak, reused, old and duplicate passwords, insecure URLs, plus an optional breach check (Have I Been Pwned, k-anonymity)
- 🎲 **Password generator** — memorable word-based passwords, available without signing in
- 📤 **Export** to a JSON backup and 📥 **import** from Chrome, Bitwarden, LastPass or Keyra files (CSV / JSON)
- 📶 **Offline support** — cached vault data via IndexedDB, with a pending-change queue that syncs once you're back online
- 📱 **Installable PWA** with offline app-shell caching (via Serwist)
- ☁️ **Supabase** backend with Row Level Security (RLS)
- ⚡ Built with **Next.js 16** (App Router) + React 19 + TypeScript + Tailwind CSS 4

## How it works

Keyra follows a two-step authentication model, similar to Bitwarden:

1. **Sign in with Google** — verifies your identity and creates a Supabase session
2. **Enter your master password** — derives an encryption key entirely in your browser (never sent to the server)

The server and database only ever see encrypted blobs. Even Supabase's admins can't read your vault data, because the decryption key is derived from a secret only you know.

## Tech stack

| Layer          | Technology                                                       |
| -------------- | ---------------------------------------------------------------- |
| Frontend       | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4    |
| Auth           | Supabase Auth (Google OAuth)                                     |
| Database       | Supabase (PostgreSQL) with Row Level Security                    |
| File storage   | Supabase Storage (encrypted attachments)                         |
| Encryption     | Web Crypto API (AES-256-GCM)                                     |
| Key derivation | `hash-wasm` (Argon2id)                                           |
| Biometrics     | WebAuthn with the PRF extension                                  |
| Offline cache  | IndexedDB (`idb`)                                                |
| PWA / SW       | Serwist (`@serwist/next`)                                        |
| State          | Zustand (in-memory only — the vault key is never persisted)      |
| Icons          | Lucide                                                           |

## Project structure

```
proxy.ts                       # Route protection (runs on requests)
next.config.ts                 # Next.js + Serwist config
scripts/add-header.mjs         # Adds the licence header to source files
supabase/config.toml           # Local Supabase CLI config
src/
├── app/
│   ├── (auth)/login/          # Google sign-in
│   ├── auth/callback/         # OAuth callback handler
│   ├── dashboard/
│   │   ├── vault/             # Main vault screen
│   │   ├── settings/          # Account, biometrics, import/export, danger zone
│   │   ├── security/          # Security check
│   │   └── trash/             # Deleted items — restore or delete forever
│   ├── generator/             # Password generator (public)
│   ├── privacy/, terms/       # Static legal pages
│   ├── manifest.ts            # PWA manifest
│   └── sw.ts                  # Service worker (Serwist)
├── components/
│   ├── auth/                  # Master password setup/unlock, VaultGate, AuthRefreshListener
│   ├── layouts/               # DashboardLayout, AuthLayout, Header, Footer, MenuSheet
│   ├── vault/                 # VaultItemForm, FolderBar, AttachmentPreviewModal
│   ├── theme/                 # ThemeProvider
│   └── ui/                    # Button, Input
├── lib/
│   ├── crypto/                # deriveKey, encrypt/decrypt, files, biometric, password generator
│   ├── offline/               # IndexedDB cache, pending-change queue, profile cache
│   ├── security/              # Security audit, unlock lockout
│   ├── import/                # Import file parser
│   ├── vault/                 # Danger actions (clear vault, delete account)
│   └── supabase/              # Browser, server and proxy clients
├── store/                     # Zustand vault store (vault key, unlock state)
├── hooks/                     # useVault, useProfile, useAutoLock, useLogout
└── types/                     # TypeScript types
```

See [`z_docs/architecture/project-structure.md`](./z_docs/architecture/project-structure.md) for the full map.

## Getting started

### 1. Clone and install

```bash
git clone https://github.com/MehadiWritesCode/keyra.git
cd keyra
npm install
```

Node.js 18 or newer is required.

### 2. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Create the `profiles`, `vault_items` and `folders` tables and their RLS policies. The SQL migration is **not in this repository yet** — the tables and columns are described in [`z_docs/architecture/database.md`](./z_docs/architecture/database.md)
3. Enable Google OAuth under **Authentication → Providers → Google**
4. Add your site URL and `/auth/callback` to the allowed redirect URLs
5. Create a private storage bucket named `vault-attachments`, with policies so each user can only reach their own folder

### 3. Configure environment variables

Copy `.env.example` to `.env.local` and fill it in:

```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

| Command         | What it does                         |
| --------------- | ------------------------------------ |
| `npm run dev`   | Dev server (webpack)                 |
| `npm run build` | Production build (webpack)           |
| `npm start`     | Run the production build             |
| `npm run lint`  | ESLint                               |

> **Note:** the service worker (offline app-shell caching) is disabled in development and only runs in production builds. To test offline/PWA behavior locally, run:
>
> ```bash
> npm run build
> npm start
> ```

## Offline behavior

- While online, vault items and folders are cached in IndexedDB after every successful fetch.
- Going offline switches Keyra to reading from that cache automatically. Attachments, folder creation/renaming, trash, import and the breach check need a connection.
- Adding, editing and deleting items while offline is queued locally and synced to Supabase once the connection is restored. Favorites and moving items between folders are **not** queued.
- The unlock screen works offline for up to 7 days after the last online visit (the profile is cached for that long).
- The installable PWA also caches the app shell, so the app can open while fully offline.

## Security model

- The master password is **never** sent to the server, in any form
- A random vault key encrypts your data. It is wrapped (encrypted) with a key derived from your master password using Argon2id
- All vault items, folder names and file attachments are encrypted client-side with AES-256-GCM before being stored
- Row Level Security ensures each user can only access their own data
- A wrong master password fails decryption — no separate "check password" API call is needed
- Repeated wrong passwords trigger a lockout (stored in the browser, so it slows people down but is not a hard barrier)
- Optional biometric unlock keeps a copy of the vault key on that device only, wrapped with a key that comes from your device's authenticator
- Exported JSON backups are **not encrypted**

## Known limits

No password recovery (by design), Google sign-in only, 10 MB per attachment, and a few rough edges. See [`z_docs/guides/limits-and-notes.md`](./z_docs/guides/limits-and-notes.md).

## License

Licensed under the GNU Affero General Public License v3.0 (AGPL-3.0-only) with additional terms — see [LICENSE](./LICENSE) and [NOTICE.md](./NOTICE.md).
