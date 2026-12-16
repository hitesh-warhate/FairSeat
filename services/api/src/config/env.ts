import { config } from 'dotenv';
import { resolve } from 'node:path';

// Load the monorepo root .env (services/api/dist/config → ../../../../.env)
config({ path: resolve(__dirname, '../../../../.env') });

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required environment variable ${name} — see .env.example`);
  return v;
}

/** Typed, validated environment. Fails fast at boot if anything required is missing. */
export const env = {
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: required('DATABASE_URL'),
  redisUrl: required('REDIS_URL'),

  seatHoldTtlSeconds: Number(process.env.SEAT_HOLD_TTL_SECONDS ?? 480),
  ticketRotationSeconds: Number(process.env.TICKET_TOKEN_ROTATION_SECONDS ?? 20),
  resaleOfferMinutes: 10,
  admissionTokenMinutes: 20,
  paymentGraceSeconds: 30,

  queueTokenSecret: required('QUEUE_TOKEN_SECRET'),
  internalJobSecret: process.env.INTERNAL_JOB_SECRET ?? required('QUEUE_TOKEN_SECRET'),

  turnstileSecret: process.env.TURNSTILE_SECRET_KEY || null,

  ticketSigningPrivateKey: required('TICKET_SIGNING_PRIVATE_KEY'),
  ticketSigningPublicKey: required('TICKET_SIGNING_PUBLIC_KEY'),

  razorpay: process.env.RAZORPAY_KEY_ID
    ? {
        keyId: process.env.RAZORPAY_KEY_ID,
        keySecret: required('RAZORPAY_KEY_SECRET'),
        webhookSecret: required('RAZORPAY_WEBHOOK_SECRET'),
      }
    : null,

  /** Live movie catalogue from TMDB. Set TMDB_READ_TOKEN (v4) or TMDB_API_KEY (v3) to enable. */
  tmdb: {
    readToken: process.env.TMDB_READ_TOKEN || null,
    apiKey: process.env.TMDB_API_KEY || null,
    baseUrl: process.env.TMDB_BASE_URL ?? 'https://api.themoviedb.org/3',
    imageBaseUrl: process.env.TMDB_IMAGE_BASE_URL ?? 'https://image.tmdb.org/t/p',
    region: process.env.TMDB_REGION ?? 'IN',
    maxMovies: Number(process.env.TMDB_MAX_MOVIES ?? 40),
    cinemaOrganizer: process.env.TMDB_CINEMA_ORGANIZER ?? 'Starline Cinemas',
  },

  corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:3000,http://localhost:3001,http://localhost:3002,http://localhost:3003').split(','),
};
