import { FirebaseApp, initializeApp, getApps, getApp } from 'firebase/app';
import {
  Auth,
  initializeAuth,
  getAuth,
  //@ts-ignore
  getReactNativePersistence
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase, ref, onValue} from 'firebase/database';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: 'AIzaSyB7ZFbRpaQNyFgKE8x-G_OQr4WDHTqOSLc',
  authDomain: 'waterqualityapp-a7d103.firebaseapp.com',
  projectId: 'waterqualityapp-7d103',
  storageBucket: 'waterqualityapp-7d103.appspot.com',
  messagingSenderId: '530547901403',
  appId: '1:530547901403:web:121d37f5cfbabe3d931dfe',
  databaseURL: 'https://waterqualityapp-7d103-default-rtdb.firebaseio.com/'
};

let app: FirebaseApp;
let auth: Auth;

if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
} else {
  app = getApp();
  auth = getAuth(app);
}

const db = getFirestore(app);
const realtimeDB = getDatabase(app);

export { app, auth, db, realtimeDB as database,ref, onValue };
