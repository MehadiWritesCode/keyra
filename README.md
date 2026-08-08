# Keyra

A personal, zero-knowledge password manager built with Next.js and Supabase — inspired by Bitwarden's architecture.

## Features

- 🔐 **Zero-knowledge encryption** — your master password never leaves your browser
- 🔑 **Google Sign-In** for authentication, separate master password for vault encryption
- 🛡️ **AES-256-GCM** encryption for all vault data
- 🧂 **Argon2id** key derivation (industry-standard, GPU-resistant)
- ☁️ **Supabase** backend with Row Level Security (RLS)
- ⚡ Built with **Next.js 14** (App Router) + TypeScript + Tailwind CSS

## How it works

Keyra follows a two-step authentication model, similar to Bitwarden:

1. **Sign in with Google** — verifies your identity, creates a Supabase session
2. **Enter your master password** — derives an encryption key entirely in your browser (never sent to the server)

The server and database only ever see encrypted blobs. Even Supabase's admins can't read your vault data, because the decryption key is derived from a secret only you know.

## Tech stack

| Layer          | Technology                                           |
| -------------- | ---------------------------------------------------- |
| Frontend       | Next.js 14 (App Router), TypeScript, Tailwind CSS    |
| Auth           | Supabase Auth (Google OAuth)                         |
| Database       | Supabase (PostgreSQL) with Row Level Security        |
| Encryption     | Web Crypto API (AES-256-GCM)                         |
| Key derivation | Argon2id (`argon2-browser`)                          |
| State          | Zustand (in-memory only — vault key never persisted) |

## Project structure

```
src/
├── app/
│   ├── (auth)/login/          # Google sign-in
│   ├── (dashboard)/vault/     # Main vault UI
│   └── auth/callback/         # OAuth callback handler
├── components/
│   ├── auth/                  # Master password setup/unlock
│   └── vault/                 # Vault item UI
├── lib/
│   ├── crypto/                # deriveKey, encrypt, decrypt
│   └── supabase/              # Supabase client setup
├── store/                     # Zustand vault store
├── hooks/                     # useAuth, useVault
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

## Security model

- Master password is **never** sent to the server, in any form
- Vault encryption key is generated randomly, then wrapped (encrypted) with a key derived from your master password
- All vault items are encrypted client-side with AES-256-GCM before being stored
- Row Level Security ensures each user can only access their own data
- A wrong master password fails decryption silently — no separate "check password" API call is needed

## License

MIT
