# Database and Storage

Keyra uses Supabase (PostgreSQL + Storage). Tables below are taken from how the code uses them.

> The SQL migration file is **not in this project folder**. The `supabase/` folder only has `config.toml` (and a `.gitignore`). Add the real SQL file (for example `supabase/migrations/0001_init.sql`) so new setups are easy.

## Tables

### `profiles`

One row per user (`id` is the Supabase user id).

| Column | Meaning |
| --- | --- |
| `id` | User id |
| `email` | Email |
| `kdf_salt` | Salt for the master key (base64). **Empty = master password not set up yet** |
| `kdf_iterations` | Exists, but the code does not read it |
| `encrypted_vault_key` | Vault key encrypted by the master key |
| `vault_key_iv` | IV for the above |
| `created_at` | Created time |

The profile row must exist after sign-in (the app only updates it). It is probably created by a database trigger on sign-up.

### `vault_items`

| Column | Meaning |
| --- | --- |
| `id` | Item id |
| `user_id` | Owner |
| `encrypted_data` | Encrypted JSON of the item |
| `iv` | IV |
| `item_type` | Type (exists, not set by the app) |
| `favorite` | Star |
| `folder_id` | Folder, or empty |
| `deleted_at` | Set when in trash |
| `created_at`, `updated_at` | Times |

### `folders`

| Column | Meaning |
| --- | --- |
| `id` | Folder id |
| `user_id` | Owner |
| `encrypted_name`, `iv` | Encrypted name |
| `deleted_at` | Exists, not used |
| `created_at` | Created time |

## Storage

Bucket: `vault-attachments` (private).
File path: `<user id>/<item id>/<attachment id>.enc`
Content: encrypted text.

## Row Level Security

RLS should limit each user to their own rows and files. The app relies on this: for example, "clear vault" deletes with a filter that matches all rows, and RLS limits it to the signed-in user. Make sure the policies exist for `profiles`, `vault_items`, `folders` and the storage bucket.

## Browser storage (not in Supabase)

Offline data and the biometric record live in the user's own browser (IndexedDB), not in these tables. See [offline.md](../features/offline.md) and [biometric-unlock.md](../features/biometric-unlock.md).

## Supabase config

`supabase/config.toml` is the local Supabase CLI config. Its project id is still `vaultify` (an old name).
