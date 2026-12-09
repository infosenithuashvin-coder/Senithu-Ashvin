import { SuiteItinerary, VaultDocument } from '../types';

const DB_NAME = 'HansanaItineraryOfflineDB';
const DB_VERSION = 1;
const STORE_ITINERARIES = 'offline_itineraries';
const STORE_VAULT = 'offline_vault_docs';
const STORE_PHOTOS = 'offline_photo_blobs';

function openOfflineDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_ITINERARIES)) {
        db.createObjectStore(STORE_ITINERARIES, { keyPath: 'cacheKey' });
      }
      if (!db.objectStoreNames.contains(STORE_VAULT)) {
        db.createObjectStore(STORE_VAULT, { keyPath: 'cacheKey' });
      }
      if (!db.objectStoreNames.contains(STORE_PHOTOS)) {
        db.createObjectStore(STORE_PHOTOS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function cacheItinerariesOffline(
  userId: string,
  itineraries: SuiteItinerary[]
): Promise<void> {
  try {
    const db = await openOfflineDB();
    const tx = db.transaction(STORE_ITINERARIES, 'readwrite');
    const store = tx.objectStore(STORE_ITINERARIES);
    const prefix = `${userId}::`;

    // Clear stale entries for this user before writing current snapshot
    const allKeys: IDBValidKey[] = await new Promise((res) => {
      const kReq = store.getAllKeys();
      kReq.onsuccess = () => res(kReq.result || []);
      kReq.onerror = () => res([]);
    });

    for (const k of allKeys) {
      if (typeof k === 'string' && k.startsWith(prefix)) {
        store.delete(k);
      }
    }

    for (const itin of itineraries) {
      store.put({
        cacheKey: `${prefix}${itin.id}`,
        userId,
        itinerary: itin,
        cachedAt: new Date().toISOString(),
      });
    }
  } catch (err) {
    console.warn('Offline itinerary cache skipped:', err);
  }
}

export async function loadOfflineItineraries(userId: string): Promise<SuiteItinerary[]> {
  try {
    const db = await openOfflineDB();
    const tx = db.transaction(STORE_ITINERARIES, 'readonly');
    const store = tx.objectStore(STORE_ITINERARIES);
    const records: any[] = await new Promise((res) => {
      const req = store.getAll();
      req.onsuccess = () => res(req.result || []);
      req.onerror = () => res([]);
    });
    return records
      .filter((r) => r.userId === userId && r.itinerary)
      .map((r) => r.itinerary as SuiteItinerary)
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  } catch {
    return [];
  }
}

export async function cacheVaultDocsOffline(
  userId: string,
  docs: VaultDocument[]
): Promise<void> {
  try {
    const db = await openOfflineDB();
    const tx = db.transaction(STORE_VAULT, 'readwrite');
    const store = tx.objectStore(STORE_VAULT);
    const prefix = `${userId}::`;

    const allKeys: IDBValidKey[] = await new Promise((res) => {
      const kReq = store.getAllKeys();
      kReq.onsuccess = () => res(kReq.result || []);
      kReq.onerror = () => res([]);
    });

    for (const k of allKeys) {
      if (typeof k === 'string' && k.startsWith(prefix)) {
        store.delete(k);
      }
    }

    for (const doc of docs) {
      store.put({
        cacheKey: `${prefix}${doc.id}`,
        userId,
        doc,
        cachedAt: new Date().toISOString(),
      });
    }
  } catch (err) {
    console.warn('Offline vault cache skipped:', err);
  }
}

export async function loadOfflineVaultDocs(userId: string): Promise<VaultDocument[]> {
  try {
    const db = await openOfflineDB();
    const tx = db.transaction(STORE_VAULT, 'readonly');
    const store = tx.objectStore(STORE_VAULT);
    const records: any[] = await new Promise((res) => {
      const req = store.getAll();
      req.onsuccess = () => res(req.result || []);
      req.onerror = () => res([]);
    });
    return records
      .filter((r) => r.userId === userId && r.doc)
      .map((r) => r.doc as VaultDocument);
  } catch {
    return [];
  }
}

export async function cachePhotoDataUrlOffline(id: string, imageUrl: string): Promise<void> {
  try {
    if (!imageUrl) return;
    let dataUrl = imageUrl;
    if (!imageUrl.startsWith('data:')) {
      const res = await fetch(imageUrl);
      const blob = await res.blob();
      dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
    }
    const db = await openOfflineDB();
    const tx = db.transaction(STORE_PHOTOS, 'readwrite');
    tx.objectStore(STORE_PHOTOS).put({ id, dataUrl, cachedAt: new Date().toISOString() });
  } catch {
    // Non-critical if offline already
  }
}

export async function getOfflineCacheStats(userId: string): Promise<{
  itinerariesCount: number;
  pinnedDocsCount: number;
  totalDocsCount: number;
}> {
  const [itins, docs] = await Promise.all([
    loadOfflineItineraries(userId),
    loadOfflineVaultDocs(userId),
  ]);
  return {
    itinerariesCount: itins.length,
    pinnedDocsCount: docs.filter((d) => d.pinnedOffline).length,
    totalDocsCount: docs.length,
  };
}
