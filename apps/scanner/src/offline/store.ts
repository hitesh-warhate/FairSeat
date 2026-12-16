/**
 * On-device storage for the gate (IndexedDB). Works with no network:
 *  - sync:  per show — server public key, each ticket's current revision, tickets already used
 *  - scans: every scan made at this gate, uploaded when the phone is back online
 */
import { openDB, type DBSchema } from 'idb';

export interface SyncData {
  show: { id: string; eventTitle: string; startsAt: string };
  serverPublicKey: string;
  revisions: Record<string, number>;
  used: string[];
  syncedAt: string;
}

export interface ScanRecord {
  id?: number;
  showId: string;
  ticketId: string;
  result: string; // OK | REJECTED:<reason>
  scannedAt: string;
  gate: string;
  holderName?: string;
  seatLabel?: string | null;
  uploaded: 0 | 1;
}

interface GateDB extends DBSchema {
  sync: { key: string; value: SyncData };
  scans: { key: number; value: ScanRecord; indexes: { byShow: string } };
}

const db = openDB<GateDB>('fairseat-gate', 1, {
  upgrade(d) {
    d.createObjectStore('sync');
    d.createObjectStore('scans', { keyPath: 'id', autoIncrement: true }).createIndex('byShow', 'showId');
  },
});

export const gateStore = {
  async saveSync(s: SyncData) {
    await (await db).put('sync', s, s.show.id);
  },
  async getSync(showId: string) {
    return (await db).get('sync', showId);
  },
  async addScan(s: ScanRecord) {
    return (await db).add('scans', s);
  },
  async scans(showId: string) {
    return (await (await db).getAllFromIndex('scans', 'byShow', showId)).sort((a, b) => (b.id ?? 0) - (a.id ?? 0));
  },
  async markUploaded(ids: number[]) {
    const tx = (await db).transaction('scans', 'readwrite');
    for (const id of ids) {
      const s = await tx.store.get(id);
      if (s) await tx.store.put({ ...s, uploaded: 1 });
    }
    await tx.done;
  },
};
