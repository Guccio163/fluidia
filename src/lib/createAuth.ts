import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FirebaseApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';

// Ta funkcja istnieje tylko w wersji dla React Native, której typów TypeScript tu nie widzi.
const { getReactNativePersistence } = FirebaseAuth as unknown as {
  getReactNativePersistence: (storage: typeof AsyncStorage) => FirebaseAuth.Persistence;
};

export const createAuth = (app: FirebaseApp) =>
  FirebaseAuth.initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
