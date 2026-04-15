import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAG39QB57qW_sNcl20zBp-UXtrfej6CnaY",
  authDomain: "indonesia-luxe.firebaseapp.com",
  projectId: "indonesia-luxe",
  storageBucket: "indonesia-luxe.firebasestorage.app",
  messagingSenderId: "998739791876",
  appId: "1:998739791876:web:e1cbda670934a69498e551",
  measurementId: "G-M4G9919JMH"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
