import { getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: "AIzaSyB3PZNHl0kkl8V40R4xTWHuaX2jfyJx7vQ",
  authDomain: "truthlens-39360.firebaseapp.com",
  projectId: "truthlens-39360",
  storageBucket: "truthlens-39360.firebasestorage.app",
  messagingSenderId: "65229906534",
  appId: "1:65229906534:web:551e08fead011f55a143a7",
} as const;

export const firebaseApp =
  getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);

export const firebaseAuth = getAuth(firebaseApp);
export const firestoreDb = getFirestore(firebaseApp);
