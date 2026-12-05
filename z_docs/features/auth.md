# Auth (Sign in, Session, Route Protection)

Keyra uses **two steps**:

1. Sign in with Google (who you are)
2. Enter master password (unlocks your data) — see [master-password.md](./master-password.md)

## Sign in with Google

**File:** `src/app/(auth)/login/page.tsx`

- One button: **Sign in with Google**.
- It starts Supabase OAuth and returns to `/auth/callback`.
- The page also shows a short "How Keyra works" note and a link to the password generator.
- If login fails, the page shows "Login Failed, try again !" (from `?error=auth_failed`).
- The `?reason=` value set by the proxy and `AuthRefreshListener` is **not read** by this page. See "Session reasons" below.

## OAuth callback

**File:** `src/app/auth/callback/route.ts`

1. Reads the `code` from the URL.
2. Exchanges it for a session (cookies are saved).
3. Redirects to `/dashboard/vault` (or the `next` value in the URL).
4. On failure redirects to `/login?error=auth_failed`.

## Route protection (proxy)

**Files:** `proxy.ts`, `src/lib/supabase/proxy.ts`

Runs on almost every request (not static files or images).

| Situation | Result |
| --- | --- |
| No login cookie and not a dashboard route | Continue, no network call |
| `/dashboard/*` and no user | Redirect to `/login?reason=session-expired` |
| `/dashboard/*`, user check failed because of network | Redirect to `/login?reason=session-check-failed` |
| Logged in and visiting `/login` (or `/register`, which does not exist) | Redirect to `/dashboard/vault` |

- The user check has a **5 second timeout** and **one retry** (4 seconds). This helps mobile networks.

## Home page

`src/app/page.tsx` checks the user on the server. Logged in goes to `/dashboard/vault`, otherwise `/login`.

## Session reasons

The proxy and `AuthRefreshListener` send the user to `/login?reason=session-expired` or `/login?reason=session-check-failed`. The login page does not read `reason`, so no message is shown yet. (An old `SessionReasonBanner` component was removed.) See [limits-and-notes.md](../guides/limits-and-notes.md).

## Session refresh on resume

**File:** `src/components/auth/AuthRefreshListener.tsx`

Mobile apps pause timers in the background, so the token may expire. This component checks the session when the app becomes visible again or the device goes online. If the session is gone, it goes to `/login?reason=session-expired`.

It is added once in `src/app/layout.tsx`.

## Logout

**File:** `src/hooks/useLogout.ts`

1. Locks the vault (clears the key from memory).
2. Signs out of Supabase.
3. Goes to `/login`.

A biometric record on the device is **not** removed on logout (see [biometric-unlock.md](./biometric-unlock.md)).

The menu asks "Log out?" first (see [ui-layout.md](../architecture/ui-layout.md)).

## Profile loading

**File:** `src/hooks/useProfile.ts`

Loads the signed-in user and the `profiles` row. It also gives name, email, avatar, and `needsSetup` (true when the master password was never created, i.e. `kdf_salt` is empty).

If offline or the network fails, it uses the cached profile (see [offline.md](./offline.md)).

## Supabase clients

| File | Use |
| --- | --- |
| `src/lib/supabase/client.ts` | Browser client |
| `src/lib/supabase/server.ts` | Server client (reads cookies) |
| `src/lib/supabase/proxy.ts` | Session refresh and redirects |
