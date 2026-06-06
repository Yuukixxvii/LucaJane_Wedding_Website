import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCYWpx3m7w6J4Kh1DpsyckN2koQ-8Py_Xg",
  authDomain: "lucajune-wedding-website.firebaseapp.com",
  projectId: "lucajune-wedding-website",
  storageBucket: "lucajune-wedding-website.firebasestorage.app",
  messagingSenderId: "819272397914",
  appId: "1:819272397914:web:f211b6eadfbd6d62851463",
  measurementId: "G-F7DB26KTDK",
};

const app = initializeApp(firebaseConfig);

// THIS LINE IS IMPORTANT
export const db = getFirestore(app);

export const auth = getAuth(app);
