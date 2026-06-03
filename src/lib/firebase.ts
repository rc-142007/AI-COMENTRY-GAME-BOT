import { initializeApp, getApp, getApps } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";

export interface FirebaseBundle {
  db: Firestore | null;
  auth: Auth | null;
  isReady: boolean;
}

export function tryInitializeFirebase(config: any): FirebaseBundle {
  try {
    if (config && config.apiKey && config.projectId) {
      const app = getApps().length === 0 ? initializeApp(config) : getApp();
      const db = getFirestore(app);
      const auth = getAuth(app);
      return {
        db,
        auth,
        isReady: true
      };
    }
  } catch (e) {
    console.warn("[FIREBASE] Graceful initialization deferral:", e);
  }
  return { db: null, auth: null, isReady: false };
}
