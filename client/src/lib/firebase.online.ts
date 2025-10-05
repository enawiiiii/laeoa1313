import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_ONLINE_API_KEY,
  authDomain: import.meta.env.VITE_ONLINE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_ONLINE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_ONLINE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_ONLINE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_ONLINE_APP_ID,
  measurementId: import.meta.env.VITE_ONLINE_MEASUREMENT_ID,
};

const onlineApp = initializeApp(firebaseConfig, "onlineApp");
export const dbOnline = getFirestore(onlineApp);
