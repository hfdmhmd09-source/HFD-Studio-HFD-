// ============================================================================
// HFD Studio - Persistent Voice Library Database (IndexedDB Service)
// Database Name: "HFD_Studio_Voices"
// Store Name: "cloned_voices"
// ============================================================================

export interface StoredVoiceRecord {
  id: string;
  name: string;
  duration: number;
  recordedAt: number;
  audioBlob: Blob;
  profile: {
    pitchShift: number;
    speedFactor: number;
    recommendedBaseVoice: 'Puck' | 'Charon' | 'Fenrir' | 'Kore' | 'Aoede';
    timbreDescription: string;
    eqProfile: 'deep_male' | 'clear_female' | 'child_bright' | 'cartoon_punchy' | 'balanced_warm';
  };
}

export interface HydratedVoiceRecord {
  id: string;
  name: string;
  duration: number;
  recordedAt: number;
  audioBlobUrl: string;
  profile: StoredVoiceRecord['profile'];
}

const DB_NAME = 'HFD_Studio_Voices';
const DB_VERSION = 1;
const STORE_NAME = 'cloned_voices';

class VoiceLibraryDbService {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private openDb(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB is not supported in this browser environment.'));
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('recordedAt', 'recordedAt', { unique: false });
          store.createIndex('name', 'name', { unique: false });
        }
      };

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        this.dbPromise = null;
        reject(request.error);
      };
    });

    return this.dbPromise;
  }

  /**
   * Save or update a cloned voice in IndexedDB as a binary Blob with metadata
   */
  async saveVoice(record: {
    id: string;
    name: string;
    duration: number;
    recordedAt?: number;
    profile: StoredVoiceRecord['profile'];
    audioBlob?: Blob;
    blobUrl?: string;
  }): Promise<void> {
    let blobToStore: Blob | null = null;

    if (record.audioBlob) {
      blobToStore = record.audioBlob;
    } else if (record.blobUrl) {
      try {
        const res = await fetch(record.blobUrl);
        blobToStore = await res.blob();
      } catch (err) {
        console.warn('Could not fetch blob from blobUrl', err);
      }
    }
    // لا يُحفظ صوت فارغ كأنه نجاح
    if (!blobToStore || blobToStore.size < 100) throw new Error('empty-audio');

    const voiceEntry: StoredVoiceRecord = {
      id: record.id || `voice_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      name: record.name.trim() || 'صوت مستنسخ مخصص',
      duration: Math.max(1, Math.round(record.duration || 5)),
      recordedAt: record.recordedAt || Date.now(),
      audioBlob: blobToStore,
      profile: record.profile
    };

    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const putRequest = store.put(voiceEntry);

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      putRequest.onerror = () => reject(putRequest.error);
    });
  }

  /**
   * Fetch all saved voices, order by newest first, and create blob URLs for instant playback
   */
  async getAllVoices(): Promise<HydratedVoiceRecord[]> {
    try {
      const db = await this.openDb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const request = store.getAll();

        request.onsuccess = () => {
          const records: StoredVoiceRecord[] = request.result || [];
          // Sort newest first
          records.sort((a, b) => (b.recordedAt || 0) - (a.recordedAt || 0));

          const hydrated: HydratedVoiceRecord[] = records.map((rec) => ({
            id: rec.id,
            name: rec.name,
            duration: rec.duration,
            recordedAt: rec.recordedAt,
            profile: rec.profile,
            audioBlobUrl: rec.audioBlob ? URL.createObjectURL(rec.audioBlob) : ''
          }));

          resolve(hydrated);
        };

        request.onerror = () => reject(request.error);
      });
    } catch (err) {
      console.warn('Error reading from IndexedDB voice library:', err);
      return [];
    }
  }

  /**
   * Delete a voice record from IndexedDB by ID
   */
  async deleteVoice(id: string): Promise<void> {
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Get single voice by ID
   */
  async getVoiceById(id: string): Promise<HydratedVoiceRecord | null> {
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.get(id);

      request.onsuccess = () => {
        const rec: StoredVoiceRecord = request.result;
        if (!rec) {
          resolve(null);
          return;
        }
        resolve({
          id: rec.id,
          name: rec.name,
          duration: rec.duration,
          recordedAt: rec.recordedAt,
          profile: rec.profile,
          audioBlobUrl: rec.audioBlob ? URL.createObjectURL(rec.audioBlob) : ''
        });
      };

      request.onerror = () => reject(request.error);
    });
  }
}

export const voiceLibraryDb = new VoiceLibraryDbService();
