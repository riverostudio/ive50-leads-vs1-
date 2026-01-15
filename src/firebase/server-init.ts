
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { firebaseConfig } from '@/firebase/config';

// This file is intended for server-side use only.

export function initializeServerApp() {
  if (getApps().length === 0) {
    // For server-side initialization, we directly use the firebaseConfig
    // as App Hosting environment variables are not available here.
    const serverApp = initializeApp(firebaseConfig, 'server');
    return getSdks(serverApp);
  }
  
  // If already initialized, return the SDKs for the server app instance
  try {
    const serverApp = getApp('server');
    return getSdks(serverApp);
  } catch (e) {
    // This can happen if the default app was initialized first.
    // Fallback to default app, but this might have client-side implications if not handled carefully.
    const defaultApp = getApp();
    return getSdks(defaultApp);
  }
}

function getSdks(firebaseApp: FirebaseApp) {
  return {
    firestore: getFirestore(firebaseApp),
  };
}
