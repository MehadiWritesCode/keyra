# Settings

**File:** `src/app/dashboard/settings/page.tsx`
**Route:** `/dashboard/settings`

## Sections

### Account

- Avatar, name and email, "Signed in with Google".
- **Change master password** (see [master-password.md](./master-password.md)).
- **Biometric unlock** switch (see [biometric-unlock.md](./biometric-unlock.md)). Shown only when the device has Face ID, a fingerprint reader or Windows Hello.

### Vault

- **Export vault** ([import-export.md](./import-export.md))
- **Import passwords** ([import-export.md](./import-export.md))
- **Trash** ([trash.md](./trash.md))

### Support and legal

- **Contact support** (opens an email to `support@keyra.app`)
- **Privacy policy** (`/privacy`)
- **Terms of service** (`/terms`)

These two pages are static text pages.

### Danger zone

Both need the master password.

| Action | What it does |
| --- | --- |
| **Clear vault data** | Deletes all items, folders and attachment files. The account and master password stay. The page reloads after. |
| **Delete account** | Does the same wipe, then clears the profile (salt, wrapped key, IV) so the account looks new, removes the biometric record on this device, signs out, and goes to `/`. You must also type `DELETE`. |

**File:** `src/lib/vault/danger-actions.ts`

How the wipe works:

1. Verify the master password.
2. Load all items and decrypt them to find attachment paths (paths exist only inside encrypted data).
3. Delete those files from storage.
4. Delete all item rows, then all folder rows.

## Important about Delete account

It does **not** delete the Supabase Auth user (the Google link). The browser cannot do that. A server function with admin rights would be needed. After "delete", the same Google account can sign in again and will see the "Create master password" screen. This is explained in a comment in `danger-actions.ts`.

## UI pieces in this file

`SettingsGroup`, `SettingsRow`, `BiometricUnlockRow`, `ModalShell`, `PasswordField`, `ChangePasswordModal`, `DangerConfirmModal`. They live inside this one file, together with another copy of `useIsMobile`.
