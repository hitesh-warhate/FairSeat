/**
 * Request bodies. The API validates every body with these schemas; the web apps use the same
 * types, so client and server cannot drift.
 */
import { z } from 'zod';

const Phone = z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number');

export const RequestOtp = z.object({ phone: Phone, turnstileToken: z.string().optional() });
export const VerifyOtp = z.object({ phone: Phone, code: z.string().length(6), name: z.string().trim().min(1).max(60).optional() });
export const RegisterDevice = z.object({ publicKey: z.string().min(40).max(64) });

export const JoinQueue = z.object({ turnstileToken: z.string().optional() });

export const HoldSeats = z.object({ showId: z.string(), seatIds: z.array(z.string()).min(1).max(10) });

export const CreateBooking = z.object({
  holdId: z.string(),
  idempotencyKey: z.string().uuid(),
  attendeeNames: z.array(z.string().trim().min(2, 'Enter the attendee’s full name').max(60)).min(1),
});

export const TransferTicket = z.object({ recipientPhone: Phone, recipientName: z.string().trim().min(2).max(60) });

export const JoinWaitlist = z.object({ showId: z.string(), tierId: z.string() });

export const VerifyTicket = z.object({ code: z.string().min(10).max(4000) });

export const ReportFakeSite = z.object({ url: z.string().url(), note: z.string().max(500).optional() });

export const ScanUpload = z.object({
  scans: z.array(z.object({ ticketId: z.string(), result: z.string(), scannedAt: z.string(), gate: z.string() })).max(500),
});

export const CreateEvent = z.object({
  organizerId: z.string(),
  title: z.string().trim().min(3).max(80),
  category: z.enum(['MOVIE', 'CONCERT', 'SPORTS', 'COMEDY', 'THEATRE', 'WORKSHOP', 'OTHER']),
  description: z.string().trim().min(10).max(1000),
  language: z.string().max(30).optional(),
  durationMin: z.number().int().min(10).max(600).optional(),
});

export const CreateShow = z.object({
  layoutId: z.string(),
  startsAt: z.string().datetime(),
  onSaleAt: z.string().datetime(),
  usesWaitingRoom: z.boolean(),
  maxPerUser: z.number().int().min(1).max(10),
  admitPerSecond: z.number().int().min(1).max(10_000).default(50),
  tiers: z
    .array(z.object({ name: z.string().trim().min(1).max(30), basePaise: z.number().int().min(0), sections: z.array(z.string()).min(1) }))
    .min(1),
});

export type RequestOtp = z.infer<typeof RequestOtp>;
export type VerifyOtp = z.infer<typeof VerifyOtp>;
export type HoldSeats = z.infer<typeof HoldSeats>;
export type CreateBooking = z.infer<typeof CreateBooking>;
export type TransferTicket = z.infer<typeof TransferTicket>;
export type JoinWaitlist = z.infer<typeof JoinWaitlist>;
export type CreateEvent = z.infer<typeof CreateEvent>;
export type CreateShow = z.infer<typeof CreateShow>;
