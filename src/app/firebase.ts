import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyCJKJrhQKPkJtpQhEjWscd8bk4nkGYnvLA',
  authDomain: 'estetica-7b831.firebaseapp.com',
  projectId: 'estetica-7b831',
  storageBucket: 'estetica-7b831.firebasestorage.app',
  messagingSenderId: '1059010446921',
  appId: '1:1059010446921:web:4995901fc00d7c71e4a198'
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);