# Setup

## You need

- Node.js 18 or newer
- A Supabase project
- Google OAuth set up in Supabase

## Install

```bash
npm install
```

## Supabase setup

1. Create a project at https://supabase.com
2. Create the tables and RLS policies (see [database.md](../architecture/database.md))
3. Turn on Google: Authentication, Providers, Google
4. Add your site URL and `/auth/callback` to the allowed redirect URLs
5. Create a private storage bucket named `vault-attachments` with policies for each user's own folder

## Environment variables

Create `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Both are public keys and are safe in the browser. Security comes from RLS and encryption.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server (webpack) at http://localhost:3000 |
| `npm run build` | Production build (webpack) |
| `npm start` | Run the production build |
| `npm run lint` | ESLint |

The service worker only works in production. See [pwa.md](../features/pwa.md).

## Note for AI coding tools

`AGENTS.md` says this Next.js version has breaking changes. Read the guides in `node_modules/next/dist/docs/` before changing Next.js code.

## Deploy

Set the same two environment variables on your host. Add the live URL to Supabase's allowed redirect URLs.

## License

GNU GPL v3 (see `LICENSE`).
