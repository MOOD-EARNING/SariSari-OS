
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

// Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyBKKzz383Fp_zNvuzZW0ZXRxntXDusONa8",
  authDomain: "sarisari-os-39c56.firebaseapp.com",
  projectId: "sarisari-os-39c56",
  storageBucket: "sarisari-os-39c56.firebasestorage.app",
  messagingSenderId: "679950597090",
  appId: "1:679950597090:web:620773cbcc1999ae3197bb"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Firebase Services
export const auth = getAuth(app);
export const db = getFirestore(app);
