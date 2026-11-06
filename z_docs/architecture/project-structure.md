# Project Structure

```
proxy.ts                         Route protection entry (runs on requests)
next.config.ts                   Next.js + Serwist (PWA) config
supabase/config.toml             Local Supabase CLI config
public/icons/                    App icons and logo
src/
  app/
    layout.tsx                   Root layout, theme script, session listener
    page.tsx                     Redirect to vault or login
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
    auth/                        VaultGate, MasterPasswordSetup/Unlock, AuthRefreshListener, SessionReasonBanner
    layouts/                     DashboardLayout, AuthLayout, Header, Footer, MenuSheet
    vault/                       VaultItemForm, FolderBar, AttachmentPreviewModal
    theme/                       ThemeProvider (used), ThemeToogle (unused)
    ui/                          Button, Input, Card
  hooks/
    useVault.ts                  All vault data logic
    useProfile.ts                Profile loading with offline cache
    useAutoLock.ts               Idle lock
    useLogout.ts                 Logout
    useAuth.ts                   Old profile hook (unused)
  lib/
    crypto/                      Key derivation, encrypt/decrypt, files, generator
    offline/                     IndexedDB caches and queue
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
