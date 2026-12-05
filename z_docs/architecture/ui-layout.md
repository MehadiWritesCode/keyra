# Layout, Menu, Theme and UI Parts

## Dashboard layout

**File:** `src/components/layouts/DashboardLayout.tsx`

Header, main area, footer. Used by vault, settings, security and trash pages.

- `Header.tsx`: logo and name on the left, a three-dot menu button on the right. Sticky at the top.
- `Footer.tsx`: a short privacy line and the author name ("M. Mehadi Hasan").

## Menu

**File:** `src/components/layouts/MenuSheet.tsx`

A bottom sheet on mobile and a small popup on desktop. Items:

| Item | What it does |
| --- | --- |
| Theme | Switch dark and light |
| Settings | Go to `/dashboard/settings` |
| Password generator | Go to `/generator` |
| Security check | Go to `/dashboard/security` |
| Lock vault | Locks at once (needs master password again) |
| Log out | Confirm box, then sign out |

## Auth layout

**File:** `src/components/layouts/AuthLayout.tsx`

The centered card page used by login, master password setup and unlock. It has a decorative background on desktop and an optional logout button.

## Theme

**File:** `src/components/theme/ThemeProvider.tsx`

- Two modes: dark and light. Default is dark unless the device prefers light.
- Saved in `localStorage` under `keyra-theme`.
- Adds or removes the `dark` class on the page.
- `src/app/layout.tsx` has a small inline script meant to avoid a flash of the wrong theme. It reads a different key (`theme`) and has a "system" mode, so it does not match the provider. See [limits-and-notes.md](../guides/limits-and-notes.md).

## UI building blocks

**Folder:** `src/components/ui/`

| File | What it is |
| --- | --- |
| `Button.tsx` | Variants: primary, secondary, danger, ghost. Sizes: sm, md, lg. Supports loading, icon, full width |
| `Input.tsx` | `Input` and `Textarea` with label and error support |

## Mobile vs desktop

Many components use a small `useIsMobile()` hook (a `matchMedia` check at 640 px) instead of only CSS breakpoints. The same hook is copied in four files: `AuthLayout.tsx`, `FolderBar.tsx`, `vault/page.tsx` and `settings/page.tsx`.

## Other

- Icons: `lucide-react`.
- Global styles and helper classes (like `container-lg`, `divider`, animations) are in `src/app/globals.css`.
- Metadata and the root layout are in `src/app/layout.tsx`.
