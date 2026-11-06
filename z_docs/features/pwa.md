# PWA (Install and Offline App Shell)

Users can install Keyra and open it even without internet.

**Files:** `next.config.ts`, `src/app/sw.ts`, `src/app/manifest.ts`, `public/icons/`

## Manifest

**File:** `src/app/manifest.ts`

| Field | Value |
| --- | --- |
| Name | Keyra — Zero-Knowledge Password Manager |
| Short name | Keyra |
| Start page | `/` |
| Display | standalone |
| Orientation | portrait |
| Background and theme color | `#0f0f12` |

Icons from 16 px to 512 px, plus two maskable icons (192 and 512). The Apple icon is `src/app/apple-icon.png`.

## Service worker

**File:** `src/app/sw.ts` (built with Serwist)

- Pre-caches the app files.
- Uses Serwist's default runtime caching for other requests.
- Takes control at once (`skipWaiting` and `clientsClaim`).
- Navigation preload is on.
- The output goes to `public/sw.js` (generated, do not edit).

## Dev vs production

The service worker is **off in development** and works only in production builds.

To test offline or PWA behavior:

```bash
npm run build
npm start
```

## Build mode

Both `dev` and `build` scripts use the `--webpack` flag, because the Serwist plugin needs webpack.

## How it works with offline data

The service worker caches the **app itself** (pages, scripts). The **vault data** is cached separately in IndexedDB. See [offline.md](./offline.md).
