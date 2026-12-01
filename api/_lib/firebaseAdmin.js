import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

let services;

export function getAdminServices() {
  if (services) return services;

  const projectId = process.env.VITE_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!projectId || !clientEmail || !privateKey) {
    const error = new Error('Firebase Admin environment variables are not configured');
    error.code = 'FIREBASE_ADMIN_NOT_CONFIGURED';
    throw error;
  }

  const app = getApps()[0] || initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
  });

  services = { auth: getAuth(app), db: getFirestore(app) };
  return services;
}

export async function requireFirebaseUser(req) {
  const authorization = req.headers?.authorization || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    const error = new Error('A Firebase ID token is required');
    error.code = 'AUTH_REQUIRED';
    throw error;
  }

  const { auth } = getAdminServices();
  return auth.verifyIdToken(match[1]);
}
