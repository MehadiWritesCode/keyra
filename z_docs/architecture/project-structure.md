# Project Structure

```
proxy.ts                         Route protection entry (runs on requests)
next.config.ts                   Next.js + Serwist (PWA) config
.env.example                     Names of the two required env variables
AGENTS.md                        Note for AI coding tools (Next.js version warning)
LICENSE, NOTICE.md               AGPL-3.0 licence and extra attribution terms
scripts/add-header.mjs           Adds the licence header to files in src/
supabase/config.toml             Local Supabase CLI config
public/icons/                    App icons and logo
src/
  app/
    layout.tsx                   Root layout, theme script, session listener
    page.tsx                     Redirect to vault or login
    apple-icon.png, favicon.ico  App icons used by the browser and iOS
    manifest.ts                  PWA manifest
    sw.ts                        Service worker source
    globals.css                  Global styles
    (auth)/login/page.tsx        Google sign-in
    auth/callback/route.ts       OAuth callback
    generator/page.tsx           Password generator (public)
    privacy/page.tsx             Privacy policy
    terms/page.tsx               Terms of service
    dashboard/
      layout.tsx                 Wraps pages with VaultGate
      vault/page.tsx             Main vault screen
      settings/page.tsx          Settings, import/export, danger zone
      security/page.tsx          Security check
      trash/page.tsx             Trash
  components/
    auth/                        VaultGate, MasterPasswordSetup/Unlock, AuthRefreshListener
    layouts/                     DashboardLayout, AuthLayout, Header, Footer, MenuSheet
    vault/                       VaultItemForm, FolderBar, AttachmentPreviewModal
    theme/                       ThemeProvider
    ui/                          Button, Input (and Textarea)
  hooks/
    useVault.ts                  All vault data logic
    useProfile.ts                Profile loading with offline cache
    useAutoLock.ts               Idle lock
    useLogout.ts                 Logout
  lib/
    crypto/                      Key derivation, encrypt/decrypt, files, biometric unlock, generator
    offline/                     IndexedDB caches, queue, biometric record
    security/                    Audit checks, unlock lockout
    import/                      Import file parser
    vault/                       Danger actions (clear vault, delete account)
    supabase/                    Browser, server, proxy clients
  store/vaultStore.ts            In-memory vault key (Zustand)
  types/vault.ts                 Shared types
```

## Feature to file map

| Feature | Main files |
| --- | --- |
| Auth | `login/page.tsx`, `auth/callback/route.ts`, `lib/supabase/*`, `proxy.ts` |
| Master password | `components/auth/*`, `lib/crypto/*`, `lib/security/unlockAttempts.ts` |
| Biometric unlock | `lib/crypto/biometric.ts`, `MasterPasswordUnlock.tsx`, `settings/page.tsx`, `lib/offline/db.ts` |
| Vault items | `dashboard/vault/page.tsx`, `VaultItemForm.tsx`, `hooks/useVault.ts` |
| Folders | `FolderBar.tsx`, `hooks/useVault.ts` |
| Attachments | `VaultItemForm.tsx`, `AttachmentPreviewModal.tsx`, `lib/crypto/encryptFile.ts` |
| Trash | `dashboard/trash/page.tsx`, `hooks/useVault.ts` |
| Offline | `lib/offline/*`, `hooks/useVault.ts`, `hooks/useProfile.ts` |
| Import/export | `dashboard/settings/page.tsx`, `lib/import/parsePasswordExport.ts` |
| Security check | `dashboard/security/page.tsx`, `lib/security/audit.ts` |
| Generator | `generator/page.tsx`, `lib/crypto/password-generator.ts` |
| PWA | `next.config.ts`, `app/sw.ts`, `app/manifest.ts` |

## Import shortcut

`@/` points to `src/`. Example: `@/hooks/useVault`.

## Routes

| Route | Login needed? |
| --- | --- |
| `/` | No (redirects) |
| `/login`, `/generator`, `/privacy`, `/terms` | No |
| `/dashboard/vault`, `/settings`, `/security`, `/trash` | Yes, plus master password |
