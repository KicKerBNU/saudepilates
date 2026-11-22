import { getAnalytics, isSupported, logEvent } from 'firebase/analytics';
import { firebaseConfig } from './config';

let analyticsInstance = null;
let initPromise = null;

/**
 * Initializes Firebase Analytics (GA4 linked to Firebase project).
 * Requires VITE_FIREBASE_MEASUREMENT_ID in env / Netlify.
 */
export async function initFirebaseAnalytics() {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    if (!firebaseConfig.measurementId) {
      if (import.meta.env.DEV) {
        console.warn(
          'Firebase Analytics skipped: missing VITE_FIREBASE_MEASUREMENT_ID'
        );
      }
      return null;
    }

    const supported = await isSupported();
    if (!supported) {
      return null;
    }

    const { getApp } = await import('firebase/app');
    // App is created in config.js when the module graph loads
    await import('./config');
    analyticsInstance = getAnalytics(getApp());
    return analyticsInstance;
  })();

  return initPromise;
}

export function trackPageView(path, title) {
  if (!analyticsInstance) return;
  logEvent(analyticsInstance, 'page_view', {
    page_path: path,
    page_title: title || document.title,
    page_location: window.location.href
  });
}

export async function trackAnalyticsEvent(name, params = {}) {
  await initFirebaseAnalytics();
  if (!analyticsInstance) return;
  logEvent(analyticsInstance, name, params);
}