/**
 * Binds tickets to this browser (P0).
 *
 * On first visit we create an Ed25519 key pair with WebCrypto as NON-EXTRACTABLE and keep it in
 * IndexedDB. The private key can sign, but no script (ours included) can read it out, so a ticket
 * cannot be copied to another phone. Browsers without WebCrypto Ed25519 fall back to a software key.
 * Moving to a new phone = "move tickets to this device", confirmed with a fresh OTP.
 */
import { toBase64 } from '@fairseat/ticket-token';

const DB_NAME = 'fairseat-device';
const STORE = 'keys';
const KEY_ID = 'device-v1';
export const DEVICE_PUB_STORAGE = 'fs.devicePub';

type Stored =
  | { kind: 'webcrypto'; privateKey: CryptoKey; publicKeyB64: string }
  | { kind: 'software'; secret: Uint8Array; publicKeyB64: string };

export interface DeviceKey {
  kind: Stored['kind'];
  publicKeyB64: string;
  sign(message: Uint8Array): Promise<string>;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idb<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error);
  });
}

async function create(): Promise<Stored> {
  try {
    const pair = (await crypto.subtle.generateKey({ name: 'Ed25519' }, false, ['sign', 'verify'])) as CryptoKeyPair;
    const raw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
    return { kind: 'webcrypto', privateKey: pair.privateKey, publicKeyB64: toBase64(raw) };
  } catch {
    const { ed25519 } = await import('@noble/curves/ed25519');
    const secret = ed25519.utils.randomPrivateKey();
    return { kind: 'software', secret, publicKeyB64: toBase64(ed25519.getPublicKey(secret)) };
  }
}

function wrap(s: Stored): DeviceKey {
  return {
    kind: s.kind,
    publicKeyB64: s.publicKeyB64,
    async sign(message) {
      if (s.kind === 'webcrypto') {
        return toBase64(new Uint8Array(await crypto.subtle.sign({ name: 'Ed25519' }, s.privateKey, message as BufferSource)));
      }
      const { ed25519 } = await import('@noble/curves/ed25519');
      return toBase64(ed25519.sign(message, s.secret));
    },
  };
}

let pending: Promise<DeviceKey> | null = null;

export function getDeviceKey(): Promise<DeviceKey> {
  pending ??= (async () => {
    let stored = await idb<Stored | undefined>('readonly', (st) => st.get(KEY_ID));
    if (!stored) {
      stored = await create();
      await idb('readwrite', (st) => st.put(stored, KEY_ID));
    }
    localStorage.setItem(DEVICE_PUB_STORAGE, stored.publicKeyB64);
    return wrap(stored);
  })();
  return pending;
}

/** Short, human-readable fingerprint of this browser's key (shown on the account page). */
export const fingerprint = (pub: string) => pub.replace(/[^A-Za-z0-9]/g, '').slice(0, 12).replace(/(.{4})/g, '$1 ').trim();
