# Firebase / Google Analytics setup

## Why you saw “No data received yet”

Analytics was not fully wired in the apps:

- **Web:** Firebase Analytics was never initialized (only a Google Ads tag `AW-…` in `index.html`, not GA4).
- **iOS:** `FirebaseAnalytics` was not included in the Xcode project.
- **Android:** `firebase-analytics` was not a dependency.

Code now sends events from all three clients when configured.

## Firebase Console (one-time)

1. [Firebase Console → saudepilates-170df](https://console.firebase.google.com/project/saudepilates-170df/settings/integrations)
2. Under **Google Analytics**, confirm a **GA4 property** is linked to this Firebase project.
3. If not linked: **Link** → create or select a GA4 property.
4. **Project settings → Your apps** → each platform (Web, iOS, Android) should appear.
5. **Web app:** copy **Measurement ID** (`G-XXXXXXXX`) into `.env` and Netlify as `VITE_FIREBASE_MEASUREMENT_ID`.

## Web (Netlify + local)

Use the **Measurement ID** from GA4 → property `481449134` → Web data stream (e.g. `G-B0KTCDJHD8`).  
It must match Firebase → Integrations → Web stream.

`.env` / Netlify:

```env
VITE_FIREBASE_MEASUREMENT_ID=G-B0KTCDJHD8
```

(Plus the other `VITE_FIREBASE_*` values.)

The build injects the official **gtag.js** snippet into `index.html` so GA4 “data collection” checks pass. If production still shows an old `G-…` ID, update Netlify and **clear cache and deploy**.

In GA4 → **Admin → Data streams → Web → Test your website**, enter `https://saudepilates.com.br` after deploy.

## iOS

1. `cd ios && xcodegen generate`
2. Rebuild and run on a **real device** or simulator (not only TestFlight archive required for first events).
3. Firebase includes Analytics when `FirebaseAnalytics` is linked (already in `project.yml`).

**Verify in real time:** Xcode → Edit scheme → Run → Arguments → add  
`-FIRAnalyticsDebugEnabled`  
Then open Firebase Console → **Analytics → DebugView** and use the app.

## Android

Rebuild after Gradle sync (`firebase-analytics-ktx` added). Events are automatic; optional DebugView:

```bash
adb shell setprop debug.firebase.analytics.app com.saudepilates.app
```

## Timing

| View | When data appears |
|------|-------------------|
| **DebugView** | Minutes (with debug flags above) |
| **Realtime** | ~30 minutes |
| **GA mobile app / main reports** | Often **24–48 hours** for new properties |

The Google Analytics **iOS app** reads the same GA4 property; if the property is new or apps never sent events before, “no data” is expected until you run the updated build and wait.

## Privacy

Declare **Analytics** in App Store **App Privacy** if you collect usage data for product analytics (Firebase Analytics / GA4).