// Import the functions you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";
import { getAnalytics } from "firebase/analytics";

// YOUR ACTUAL CONFIG (paste here)
const firebaseConfig = {
  apiKey: "AIzaSyDCPEX3IGIed_EB11GkjR-xxtEoGE0bRec",
  authDomain: "hyderabad-connect-178ff.firebaseapp.com",
  projectId: "hyderabad-connect-178ff",
  storageBucket: "hyderabad-connect-178ff.firebasestorage.app",
  messagingSenderId: "186030514334",
  appId: "1:186030514334:web:081871b9f45f0335149b8f"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const analytics = getAnalytics(app);

export default app;