import { lookup } from 'node:dns';
import { Agent, fetch as undiciFetch } from 'undici';
import { env } from '../../config/env';

/**
 * Some Indian ISPs (e.g. Jio) reset IPv4 TLS connections to TMDB while IPv6 works. This agent
 * tries IPv6 addresses first and falls back to IPv4, for TMDB requests only.
 */
const ipv6FirstAgent = new Agent({
  connect: {
    lookup: (hostname: string, options: { all?: boolean }, cb: (...args: never[]) => void) => {
      lookup(hostname, { all: true }, (err, addresses) => {
        const done = cb as unknown as (e: NodeJS.ErrnoException | null, a?: unknown, f?: number) => void;
        if (err) return done(err);
        const sorted = [...addresses].sort((a, b) => (b.family === 6 ? 1 : 0) - (a.family === 6 ? 1 : 0));
        if (options?.all) return done(null, sorted);
        return done(null, sorted[0]!.address, sorted[0]!.family);
      });
    },
  },
});

/** The slice of TMDB's API that FairSeat uses. Docs: https://developer.themoviedb.org/reference */
export interface TmdbListMovie {
  id: number;
  title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  release_date: string;
  original_language: string;
  popularity: number;
}

export interface TmdbMovieDetails extends TmdbListMovie {
  runtime: number | null;
  genres: Array<{ id: number; name: string }>;
  release_dates?: { results: Array<{ iso_3166_1: string; release_dates: Array<{ certification: string; type: number }> }> };
  credits?: { cast: Array<{ name: string; order: number }> };
}

export class TmdbNotConfigured extends Error {
  constructor() {
    super('TMDB is not configured. Add TMDB_READ_TOKEN (or TMDB_API_KEY) to .env');
  }
}

/** Minimal TMDB client: "now playing" in a region, plus per-movie details. Read-only. */
export class TmdbClient {
  static configured() {
    return !!(env.tmdb.readToken || env.tmdb.apiKey);
  }

  /** GET with retries: TMDB rate-limits bursts (HTTP 429) and some Indian networks drop connections. */
  private async get<T>(path: string, params: Record<string, string> = {}, attempt = 1): Promise<T> {
    try {
      return await this.getOnce<T>(path, params);
    } catch (e) {
      const fatal = e instanceof TmdbNotConfigured || (e instanceof Error && e.message.includes('401'));
      if (fatal || attempt >= 4) throw e;
      await new Promise((r) => setTimeout(r, 600 * 2 ** (attempt - 1)));
      return this.get<T>(path, params, attempt + 1);
    }
  }

  private async getOnce<T>(path: string, params: Record<string, string>): Promise<T> {
    if (!TmdbClient.configured()) throw new TmdbNotConfigured();
    const qs = new URLSearchParams({ ...params, ...(env.tmdb.readToken ? {} : { api_key: env.tmdb.apiKey! }) });
    const res = await undiciFetch(`${env.tmdb.baseUrl}${path}?${qs}`, {
      dispatcher: ipv6FirstAgent,
      headers: { Accept: 'application/json', ...(env.tmdb.readToken ? { Authorization: `Bearer ${env.tmdb.readToken}` } : {}) },
      signal: AbortSignal.timeout(15_000),
    });
    if (res.status === 401) throw new Error('TMDB rejected the API key (401). Check TMDB_READ_TOKEN / TMDB_API_KEY in .env');
    if (!res.ok) throw new Error(`TMDB ${path} failed with HTTP ${res.status}`);
    return (await res.json()) as T;
  }

  nowPlaying(page = 1) {
    return this.get<{ results: TmdbListMovie[]; total_pages: number }>('/movie/now_playing', { region: env.tmdb.region, language: 'en-IN', page: String(page) });
  }

  details(id: number) {
    return this.get<TmdbMovieDetails>(`/movie/${id}`, { language: 'en-IN', append_to_response: 'release_dates,credits' });
  }

  image(path: string | null, size: 'w500' | 'w1280') {
    return path ? `${env.tmdb.imageBaseUrl}/${size}${path}` : null;
  }
}
