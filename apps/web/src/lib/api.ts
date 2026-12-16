import { type ApiClient, createApi } from '@fairseat/ui';
import { DEVICE_PUB_STORAGE, getDeviceKey } from '../features/security/device-key';

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/v1';

/** Every request carries this browser's ticket key so the API can hand out device-bound tickets. */
export const api = createApi(API_URL, {
  storageKey: 'fs.fan.token',
  extraHeaders: (): Record<string, string> => {
    const pub = localStorage.getItem(DEVICE_PUB_STORAGE);
    return pub ? { 'X-Device-Key': pub } : {};
  },
});

/** After sign-in: register this browser's public key with the account. */
export async function registerDevice(client: ApiClient) {
  const key = await getDeviceKey();
  await client.post('/auth/devices', { publicKey: key.publicKeyB64 });
}

// Admission tokens from the waiting room, per show (session-scoped).
export const admission = {
  get: (showId: string) => sessionStorage.getItem(`fs.admission.${showId}`),
  set: (showId: string, token: string) => sessionStorage.setItem(`fs.admission.${showId}`, token),
};
