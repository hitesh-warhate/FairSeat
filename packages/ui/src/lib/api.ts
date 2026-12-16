/** Typed fetch client for the FairSeat API, shared by every web app. */

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

export interface ApiClient {
  get<T>(path: string, headers?: Record<string, string>): Promise<T>;
  post<T>(path: string, body?: unknown, headers?: Record<string, string>): Promise<T>;
  patch<T>(path: string, body?: unknown): Promise<T>;
  del<T>(path: string): Promise<T>;
  token(): string | null;
  setToken(t: string | null): void;
}

export function createApi(baseUrl: string, opts: { storageKey: string; extraHeaders?: () => Record<string, string> }): ApiClient {
  const read = () => localStorage.getItem(opts.storageKey);

  async function request<T>(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
    const token = read();
    const res = await fetch(baseUrl + path, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(opts.extraHeaders?.() ?? {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }).catch(() => {
      throw new ApiError('NETWORK', 'Cannot reach FairSeat right now. Check your connection and try again', 0);
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401) localStorage.removeItem(opts.storageKey);
      throw new ApiError(data.code ?? 'ERROR', data.message ?? `Request failed (${res.status})`, res.status);
    }
    return data as T;
  }

  return {
    get: (p, h) => request('GET', p, undefined, h),
    post: (p, b, h) => request('POST', p, b ?? {}, h),
    patch: (p, b) => request('PATCH', p, b ?? {}),
    del: (p) => request('DELETE', p),
    token: read,
    setToken: (t) => (t ? localStorage.setItem(opts.storageKey, t) : localStorage.removeItem(opts.storageKey)),
  };
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');
