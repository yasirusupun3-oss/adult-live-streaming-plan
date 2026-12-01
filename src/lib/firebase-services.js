import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from './firebase.js';

export function watchAuth(callback) {
  if (!auth) return () => {};
  return onAuthStateChanged(auth, callback);
}

export async function registerAccount(email, password, displayName) {
  if (!auth) throw new Error('Firebase is not configured yet');
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  if (displayName) await updateProfile(credential.user, { displayName });
  return credential.user;
}

export async function loginAccount(email, password) {
  if (!auth) throw new Error('Firebase is not configured yet');
  const credential = await signInWithEmailAndPassword(auth, email, password);
  return credential.user;
}

export async function logoutAccount() {
  if (auth) await signOut(auth);
}

export async function getProfile(uid) {
  if (!db) return null;
  const snapshot = await getDoc(doc(db, 'users', uid));
  return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null;
}

export async function saveProfile(uid, profile) {
  if (!db) throw new Error('Firebase is not configured yet');
  await setDoc(doc(db, 'users', uid), {
    ...profile,
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function createLiveRoom(room) {
  if (!db) throw new Error('Firebase is not configured yet');
  const reference = await addDoc(collection(db, 'rooms'), {
    ...room,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return reference.id;
}

export async function endLiveRoom(roomId) {
  if (!db) throw new Error('Firebase is not configured yet');
  await updateDoc(doc(db, 'rooms', roomId), {
    status: 'offline',
    updatedAt: serverTimestamp(),
  });
}

export function watchLiveRooms(callback, onError) {
  if (!db) return () => {};
  const roomsQuery = query(
    collection(db, 'rooms'),
    where('status', '==', 'live'),
    limit(30),
  );
  return onSnapshot(roomsQuery, (snapshot) => {
    const rooms = snapshot.docs
      .map((item) => ({ id: item.id, ...item.data() }))
      .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
    callback(rooms);
  }, onError);
}

export function watchMessages(roomId, callback, onError) {
  if (!db || !roomId) return () => {};
  const messagesQuery = query(collection(db, 'rooms', roomId, 'messages'), limit(80));
  return onSnapshot(messagesQuery, (snapshot) => {
    const messages = snapshot.docs
      .map((item) => ({ id: item.id, ...item.data() }))
      .sort((a, b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0));
    callback(messages);
  }, onError);
}

export async function sendRoomMessage(roomId, user, text) {
  if (!db) throw new Error('Firebase is not configured yet');
  await addDoc(collection(db, 'rooms', roomId, 'messages'), {
    authorId: user.uid,
    authorName: user.displayName || user.email?.split('@')[0] || 'Viewer',
    text: text.trim().slice(0, 1000),
    createdAt: serverTimestamp(),
  });
}

export async function createReport(report) {
  if (!db) throw new Error('Firebase is not configured yet');
  await addDoc(collection(db, 'reports'), {
    ...report,
    createdAt: serverTimestamp(),
    status: 'open',
  });
}

export async function blockUser(uid, blockedUserId) {
  if (!db) throw new Error('Firebase is not configured yet');
  await setDoc(doc(db, 'users', uid, 'blocks', blockedUserId), {
    blockedAt: serverTimestamp(),
  });
}
