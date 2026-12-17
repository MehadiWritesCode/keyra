# Biometric Unlock

Unlock the vault with Face ID, a fingerprint or Windows Hello instead of typing the master password. It is **optional** and set up **per device and per browser**.

**Files:** `src/lib/crypto/biometric.ts`, `src/components/auth/MasterPasswordUnlock.tsx`, `src/app/dashboard/settings/page.tsx` (`BiometricUnlockRow`), `src/lib/offline/db.ts`, `src/store/vaultStore.ts`

## How it works

It uses WebAuthn with the **PRF extension**. The authenticator gives back a secret that only your device can produce after you verify yourself. Keyra turns that secret into an AES key and uses it to wrap the vault key.

```
Biometric check  ->  authenticator returns a PRF secret
        |
        v
HKDF-SHA-256 (info "keyra-biometric-wrap-v1")  ->  wrapping key
        |
        v
wrapping key encrypts the vault key (AES-256-GCM)  ->  saved in IndexedDB on this device
```

The master password is **not** stored and the vault key is never stored in plain form.

## Turn on

**Where:** Settings, Account, **Biometric unlock** switch.

1. The vault must be unlocked in this session. The raw vault key bytes are kept in memory for this (`vaultKeyRaw` in the store). If they are missing, the app says: "Unlock your vault with your master password once, then try again."
2. Keyra creates a platform passkey (user verification required, discoverable credential preferred).
3. It asks the authenticator for a PRF secret using a random 32-byte salt.
4. It wraps the vault key with the PRF-derived key.
5. It saves the credential id, the PRF salt and the wrapped key in IndexedDB.

The switch is **hidden** when the device has no platform authenticator. If the authenticator does not support PRF, the app shows: "This device's authenticator doesn't support the security feature Keyra needs (WebAuthn PRF)."

## Unlock

The unlock screen shows **Unlock with biometrics** only when both are true:

- a biometric record exists for this account on this device, and
- the device still has a platform authenticator.

Steps: ask for the biometric, get the PRF secret, rebuild the wrapping key, decrypt the vault key, open the vault.

The unlock screen puts **Unlock with biometrics** at the top as the main action, with the master password form below it. The biometric prompt opens **automatically** when the screen appears (once per visit); this can be switched off per device in Settings, **Biometric unlock**, **Open prompt automatically** (stored in `localStorage` key `keyra-biometric-autoprompt`, default on). The password field is only focused automatically when the prompt is not about to open, so the keyboard does not cover the biometric dialog. While waiting, the button shows a pulsing fingerprint and "Waiting for biometrics…". If the browser blocks it (for example Safari needs a tap) or the user cancels, no error is shown and the **Unlock with biometrics** button stays available for a manual try.

If it fails the user sees "Biometric verification failed. Use your master password instead." (or a similar message) and can type the master password.

## Rules

- It does **not** replace the master password. The master password always works.
- A failed or cancelled biometric prompt does **not** count toward the wrong-password lockout. A successful biometric unlock resets the counter.
- The button is disabled while a lockout is active.
- It works **offline**, because the record is in IndexedDB (the profile cache must still be valid, see [offline.md](./offline.md)).
- Another device or browser has its own setup. Nothing is synced.

## Turn off and cleanup

| Action                 | Biometric record                                   |
| ---------------------- | -------------------------------------------------- |
| Switch off in Settings | Deleted from this device                           |
| Delete account         | Deleted from this device (`removeBiometricUnlock`) |
| Clear vault data       | Kept (the vault key does not change)               |
| Change master password | Kept (the vault key does not change)               |
| Log out                | Kept on the device                                 |

## Notes

- The record lives in IndexedDB database `keyra-offline`, store `biometricCredentials` (database version 2).
- Anyone who can pass the device's biometric check on that browser profile can unlock the vault. Turn it off on shared devices.
- Biometric records are not removed when you log out, so they are still there for the next sign-in.
