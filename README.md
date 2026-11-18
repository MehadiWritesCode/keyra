# Keyra

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Visit-brightgreen)](<[https://your-live-demo-url.com](https://keyra-vault.vercel.app)>)

A personal, zero-knowledge password manager built with Next.js and Supabase — inspired by Bitwarden's architecture.

## 📄 License

[![License: AGPL v3](https://img.shields.io/badge/License-AGPLv3-blue.svg)](https://www.gnu.org/licenses/agpl-3.0)

Copyright © 2026 **Md. Mehadi Hasan**.

Keyra is licensed under the [GNU Affero General Public License v3.0](./LICENSE) (AGPL-3.0-only), with additional attribution and naming terms under Section 7 of the AGPL-3.0. See the [NOTICE.md](./NOTICE.md) file for details.

Created by **Md. Mehadi Hasan**.

## Features

- 🔐 **Zero-knowledge encryption** — your master password never leaves your browser
- 🔑 **Google Sign-In** for authentication, separate master password for vault encryption
- 🛡️ **AES-256-GCM** encryption for all vault data (items, folder names, and attachments)
- 🧂 **WASM-based key derivation** for deriving your encryption key from your master password
- 📁 **Folders** to organize vault items
- 📎 **Encrypted file attachments**, stored in Supabase Storage
- 🗑️ **Trash** — soft-delete with restore, permanent delete, and empty trash
- 📤 **Vault export** to JSON backup (import from Chrome/Bitwarden/LastPass in progress)
- 📶 **Offline support** — cached vault data via IndexedDB, with a pending-change queue that syncs once you're back online
- 📱 **Installable PWA** with offline app-shell caching (via Serwist)
- ☁️ **Supabase** backend with Row Level Security (RLS)
- ⚡ Built with **Next.js 16** (App Router, Turbopack) + TypeScript + Tailwind CSS 4

## How it works

Keyra follows a two-step authentication model, similar to Bitwarden:

1. **Sign in with Google** — verifies your identity, creates a Supabase session
2. **Enter your master password** — derives an encryption key entirely in your browser (never sent to the server)

The server and database only ever see encrypted blobs. Even Supabase's admins can't read your vault data, because the decryption key is derived from a secret only you know.

## Tech stack

| Layer          | Technology                                                     |
| -------------- | -------------------------------------------------------------- |
| Frontend       | Next.js 16 (App Router, Turbopack), TypeScript, Tailwind CSS 4 |
| Auth           | Supabase Auth (Google OAuth)                                   |
| Database       | Supabase (PostgreSQL) with Row Level Security                  |
| File storage   | Supabase Storage (encrypted attachments)                       |
| Encryption     | Web Crypto API (AES-256-GCM)                                   |
| Key derivation | `hash-wasm`                                                    |
| Offline cache  | IndexedDB (`idb`)                                              |
| PWA / SW       | Serwist (`@serwist/next`)                                      |
| State          | Zustand (in-memory only — vault key never persisted)           |
| Validation     | Zod                                                            |

## Project structure

```
src/
├── app/
│   ├── login/                 # Google sign-in
│   ├── dashboard/
│   │   ├── settings/          # Account, vault export, danger zone
│   │   └── ...                # Main vault UI
│   ├── trash/                 # Deleted items — restore or delete forever
│   ├── auth/callback/         # OAuth callback handler
│   ├── manifest.ts            # PWA manifest
│   └── sw.ts                  # Service worker (Serwist)
├── components/
│   ├── auth/                  # Master password setup/unlock, VaultGate
│   ├── layouts/                # DashboardLayout, AuthLayout
│   └── ui/                    # Shared UI primitives
├── lib/
│   ├── crypto/                 # deriveKey, encrypt, decrypt, encryptFile/decryptFile
│   ├── offline/                 # IndexedDB cache + pending-change queue (db.ts)
│   └── supabase/                # Supabase client setup
├── store/                     # Zustand vault store (vault key, unlock state)
├── hooks/                     # useVault, useProfile
└── types/                     # TypeScript types

supabase/
└── migrations/                # SQL schema + RLS policies
```

## Getting started

### 1. Clone and install

```bash
git clone https://github.com/MehadiWritesCode/keyra.git
cd keyra
npm install
```

### 2. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Run the SQL migration in `supabase/migrations/0001_init.sql` via the SQL Editor
3. Enable Google OAuth under **Authentication → Providers → Google**
4. Create a `vault-attachments` storage bucket for encrypted file uploads

### 3. Configure environment variables

Create a `.env.local` file:

```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> **Note:** the service worker (offline app-shell caching) is disabled in development and only runs in production builds. To test offline/PWA behavior locally, run:
>
> ```bash
> npm run build
> npm start
> ```

## Offline behavior

- While online, vault items and folders are cached in IndexedDB after every successful fetch.
- Going offline switches Keyra to reading from that cache automatically — no vault data is lost, but attachments, folder creation/renaming, and trash actions require a connection.
- Changes made while offline (add/update/delete of vault items) are queued locally and synced back to Supabase automatically once the connection is restored.
- The installable PWA additionally caches the app shell itself (via a Serwist-managed service worker), so the app can still open — not just show cached data — while fully offline.

## Security model

- Master password is **never** sent to the server, in any form
- Vault encryption key is generated randomly, then wrapped (encrypted) with a key derived from your master password
- All vault items, folder names, and file attachments are encrypted client-side with AES-256-GCM before being stored
- Row Level Security ensures each user can only access their own data
- A wrong master password fails decryption silently — no separate "check password" API call is needed

## License

This project is licensed under the GNU General Public License v3.0 — see the [LICENSE](./LICENSE) file for details.
