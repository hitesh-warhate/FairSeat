import { createApi } from '@fairseat/ui';

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/v1';
export const api = createApi(API_URL, { storageKey: 'fs.admin.token' });
