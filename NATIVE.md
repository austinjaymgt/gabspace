# gabspace iOS and Android apps

The phone apps are the same React app wrapped with [Capacitor](https://capacitorjs.com).
The website (app.gabspace.io) is unchanged: the native projects only add the
`ios/` and `android/` folders, and code that differs in the app goes through
`src/lib/native.js`.

- App ID (permanent): `io.gabspace.app`
- App name: `gabspace`
- Config: `capacitor.config.json`

## One-time setup on your Mac

1. **Node 24 or newer** (Capacitor 9 requires it): install the LTS from
   [nodejs.org](https://nodejs.org), then check with `node -v`.
2. **Xcode** from the Mac App Store (large download). Open it once to accept
   the licence and let it install its components.
3. **Android Studio** from [developer.android.com/studio](https://developer.android.com/studio)
   (only needed for the Android app).
4. Clone the repo, then in its folder:
   ```sh
   npm install
   ```
5. Create a file named `.env` in the repo folder with the same two values the
   live site uses (Vercel → cl-gabpace → Settings → Environment Variables):
   ```
   VITE_SUPABASE_URL=...
   VITE_SUPABASE_ANON_KEY=...
   ```
   The app is built on your Mac, so it reads these from `.env`, not from Vercel.
   `.env` is git-ignored and never committed.

## Run the app

```sh
npm run ios       # builds the web app, copies it in, opens Xcode
npm run android   # same, opens Android Studio
```

In Xcode: pick your iPhone (plugged in) or a simulator at the top, then press ▶.
The first time, open **App → Signing & Capabilities** and choose your team.

After any code change, run `npm run cap:sync` again (or the command above) so
the app gets the new build.

## What's different inside the app

| Thing | Website | App |
|---|---|---|
| Shared portal/invoice links, email return links | current site's address | always `https://app.gabspace.io` |
| `/api/...` calls | same site | `https://app.gabspace.io/api/...` (CORS allowed in `api/_lib/cors.js`) |
| "Copy link" on portals and invoices | copies | opens the share sheet |
| Offline service worker | on | off (the app ships its files) |
| Old Stripe "Cancel subscription" in Settings | shown to legacy payers | hidden (app-store rule) |
| Status bar text | n/a | light on dark screens, dark on light ones |

## Still to do (Phase B, needs the Apple/Google accounts)

1. **Universal links (iOS) and app links (Android)**, so password-reset and
   sign-up emails open the app:
   - iOS: in Xcode, **Signing & Capabilities → + Capability → Associated
     Domains**, add `applinks:app.gabspace.io`. Then publish
     `public/.well-known/apple-app-site-association` with your Team ID.
   - Android: publish `public/.well-known/assetlinks.json` with the app's
     signing-key SHA-256. The intent filter is already in
     `android/app/src/main/AndroidManifest.xml` (paths `/` and `/welcome`).
   - Supabase → Authentication → URL Configuration: make sure
     `https://app.gabspace.io` and `https://app.gabspace.io/welcome` are
     allowed redirect URLs.
2. **Push notifications** (`@capacitor/push-notifications`, an APNs key from
   Apple, Firebase for Android).
3. **Print views** (run of show, proposals) use `window.open` + print, which
   may not work inside the app. Test them, and switch to a share/print plugin
   if needed.
4. **Android back button**: pages are app state, not browser history, so Back
   currently leaves the app. Decide whether it should go to the previous page.
5. Store listings: screenshots, description, privacy answers, a review login.

## Updating icons and splash

Source images are in `assets/` (`icon-only.png`, `icon-foreground.png`,
`icon-background.png`, `splash.png`, `splash-dark.png`). After changing them:

```sh
npm run cap:assets
```
