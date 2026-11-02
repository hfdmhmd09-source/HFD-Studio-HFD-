// services/snapshotStore.ts
import { SceneItem } from './sceneImageService';

const DB_NAME = 'HFD_Snapshots';
const STORE_NAME = 'snapshots';
const MAX_SNAPSHOTS = 5;
const MAX_SIZE_BYTES = 120 * 1024 * 1024;

interface Snapshot {
  id: string;
  label: string;
  timestamp: number;
  data: {
    inputText: string;
    sceneItems: SceneItem[];
    settings: any;
  };
}

let dbPromise: Promise<IDBDatabase> | null = null;
async function getDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise; // اتصال واحد يُعاد استعماله
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME, { keyPath: 'id' });
    };
    request.onsuccess = () => {
      request.result.onversionchange = () => { try { request.result.close(); } catch {} dbPromise = null; };
      resolve(request.result);
    };
    request.onerror = () => { dbPromise = null; reject(request.error); };
  });
  return dbPromise;
}

export async function saveSnapshot(label: string, data: any) {
  try {
    const blob = new Blob([JSON.stringify(data)]);
    if (blob.size > MAX_SIZE_BYTES) {
      throw new Error('snapshot too large');
    }

    const db = await getDB();
    const snapshots = await listSnapshots();

    if (snapshots.length >= MAX_SNAPSHOTS) {
      const oldest = snapshots.sort((a, b) => a.timestamp - b.timestamp)[0];
      await deleteSnapshot(oldest.id);
    }

    const snapshot: Snapshot = {
      id: Date.now().toString(),
      label,
      timestamp: Date.now(),
      data
    };

    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      transaction.objectStore(STORE_NAME).add(snapshot);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  } catch (e) {
    console.error('Failed to save snapshot:', e);
    throw e;
  }
}

export async function listSnapshots(): Promise<Snapshot[]> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const request = transaction.objectStore(STORE_NAME).getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } catch (e) {
    console.error('Failed to list snapshots:', e);
    return [];
  }
}

export async function restoreSnapshot(id: string): Promise<Snapshot | null> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const request = transaction.objectStore(STORE_NAME).get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  } catch (e) {
    console.error('Failed to restore snapshot:', e);
    return null;
  }
}

export async function deleteSnapshot(id: string) {
  try {
    const db = await getDB();
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      transaction.objectStore(STORE_NAME).delete(id);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  } catch (e) {
    console.error('Failed to delete snapshot:', e);
  }
}
