import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_STORE_API_KEY,
  authDomain: import.meta.env.VITE_STORE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_STORE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_STORE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_STORE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_STORE_APP_ID,
  measurementId: import.meta.env.VITE_STORE_MEASUREMENT_ID,
};

const storeApp = initializeApp(firebaseConfig, "storeApp");
export const dbStore = getFirestore(storeApp);
