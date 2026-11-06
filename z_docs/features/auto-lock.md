# Auto-Lock

The vault locks itself when you are idle.

**File:** `src/hooks/useAutoLock.ts`
Used in: `src/components/auth/VaultGate.tsx`

## How it works

- Idle time limit: **5 minutes**.
- The timer resets on: mouse click, key press, touch, scroll, wheel.
- When the time ends, `lock()` clears the vault key from memory. The user sees the unlock screen.
- The hook is active only while the vault is unlocked.

## Background tabs

Browsers pause timers in background tabs. So when the tab becomes visible again, the hook checks how much time passed. If it is 5 minutes or more, it locks at once. If not, it restarts the timer.

## Manual lock

The menu has a **Lock vault** button (see [ui-layout.md](../architecture/ui-layout.md)). It calls `lock()` at once.

## Notes

- Locking does **not** sign you out. You only need the master password again.
- The 5 minute value is a constant in the file. There is no setting for it.
