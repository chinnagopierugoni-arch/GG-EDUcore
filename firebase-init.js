import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-analytics.js";

const firebaseConfig = {
  apiKey: "AIzaSyCGzo8T2YwTrdfOGWEYk38cIva1nHazynE",
  authDomain: "gg-educore.firebaseapp.com",
  projectId: "gg-educore",
  storageBucket: "gg-educore.firebasestorage.app",
  messagingSenderId: "1030437142764",
  appId: "1:1030437142764:web:4034207db3d6ae843a65c9",
  measurementId: "G-556798KDYJ"
};

const app = initializeApp(firebaseConfig);
getAnalytics(app);
