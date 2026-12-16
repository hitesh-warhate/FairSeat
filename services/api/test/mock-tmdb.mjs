/**
 * Local stand-in for the TMDB API, used to test the live-catalogue sync without a real key.
 * Serves fictional movies (not real titles) and generated SVG posters.
 *
 *   node test/mock-tmdb.mjs            # listens on :4999
 *   TMDB_BASE_URL=http://localhost:4999/3 TMDB_IMAGE_BASE_URL=http://localhost:4999/t/p TMDB_API_KEY=test pnpm dev
 */
import { createServer } from 'node:http';

const movies = [
  { id: 900001, title: 'Rain Over Ratnagiri', lang: 'mr', runtime: 141, genres: ['Drama', 'Family'], cert: 'U', vote: 8.1, pop: 98, hue: 205 },
  { id: 900002, title: 'Midnight Metro', lang: 'hi', runtime: 128, genres: ['Thriller', 'Crime'], cert: 'UA 13+', vote: 7.4, pop: 91, hue: 260 },
  { id: 900003, title: 'The Spice Route', lang: 'en', runtime: 117, genres: ['Adventure', 'Comedy'], cert: 'UA 7+', vote: 6.9, pop: 77, hue: 25 },
  { id: 900004, title: 'Kaveri Calling', lang: 'ta', runtime: 152, genres: ['Action', 'Drama'], cert: 'UA 16+', vote: 7.8, pop: 85, hue: 140 },
  { id: 900005, title: 'Starlight Express Lane', lang: 'te', runtime: 135, genres: ['Romance', 'Music'], cert: 'U', vote: 7.1, pop: 64, hue: 320 },
];

const list = (m) => ({
  id: m.id, title: m.title, overview: `${m.title} — a fictional film used to test FairSeat's live catalogue sync.`,
  poster_path: `/poster-${m.id}.svg`, backdrop_path: `/backdrop-${m.id}.svg`, vote_average: m.vote,
  release_date: '2026-12-05', original_language: m.lang, popularity: m.pop,
});

const svg = (m, w, h, label) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${m.hue},75%,55%)"/><stop offset="1" stop-color="hsl(${(m.hue + 60) % 360},70%,18%)"/></linearGradient></defs>
<rect width="100%" height="100%" fill="url(#g)"/><circle cx="${w * 0.75}" cy="${h * 0.25}" r="${w * 0.3}" fill="white" opacity="0.15"/>
<text x="24" y="${h - 60}" font-family="Segoe UI, sans-serif" font-size="${w / 11}" font-weight="900" fill="white">${m.title.toUpperCase()}</text>
<text x="24" y="${h - 28}" font-family="Segoe UI, sans-serif" font-size="${w / 26}" fill="white" opacity="0.8">${label}</text></svg>`;

createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const json = (o) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (!url.searchParams.get('api_key') && !req.headers.authorization && url.pathname.startsWith('/3/')) { res.writeHead(401); return res.end('{}'); }
  if (url.pathname === '/3/movie/now_playing') {
    return json({ results: url.searchParams.get('page') === '1' ? movies.map(list) : [], total_pages: 1 });
  }
  const d = url.pathname.match(/^\/3\/movie\/(\d+)$/);
  if (d) {
    const m = movies.find((x) => x.id === Number(d[1]));
    if (!m) { res.writeHead(404); return res.end('{}'); }
    return json({
      ...list(m), runtime: m.runtime, genres: m.genres.map((name, i) => ({ id: i, name })),
      release_dates: { results: [{ iso_3166_1: 'IN', release_dates: [{ certification: m.cert, type: 3 }] }] },
      credits: { cast: ['Aarav Menon', 'Ishita Rao', 'Kabir Shah', 'Meera Pillai', 'Rohan Das', 'Zoya Khan'].map((name, order) => ({ name, order })) },
    });
  }
  const img = url.pathname.match(/^\/t\/p\/w\d+\/(poster|backdrop)-(\d+)\.svg$/);
  if (img) {
    const m = movies.find((x) => x.id === Number(img[2]));
    res.writeHead(200, { 'Content-Type': 'image/svg+xml' });
    return res.end(img[1] === 'poster' ? svg(m, 500, 750, 'Mock TMDB poster') : svg(m, 1280, 720, 'Mock TMDB backdrop'));
  }
  res.writeHead(404);
  res.end('{}');
}).listen(4999, () => console.log('Mock TMDB on http://localhost:4999'));
