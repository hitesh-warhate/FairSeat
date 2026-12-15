/** Response shapes returned by the API. Money is always integer paise and always all-in. */

export type Category = 'MOVIE' | 'CONCERT' | 'SPORTS' | 'COMEDY' | 'THEATRE' | 'WORKSHOP' | 'OTHER';

export interface Me {
  id: string;
  phone: string;
  name: string | null;
  role: 'FAN' | 'ADMIN';
  organizers: Array<{ id: string; name: string; role: string }>;
}

export interface SessionView {
  token: string;
  user: Me;
}

export interface TierView {
  id: string;
  name: string;
  basePaise: number;
  allInPaise: number;
  sections: string[];
  seatCount: number;
  available: number;
}

export interface ShowView {
  id: string;
  startsAt: string;
  onSaleAt: string;
  tiersPublishedAt: string | null;
  usesWaitingRoom: boolean;
  maxPerUser: number;
  venue: { name: string; city: string };
  layoutName: string;
  fromAllInPaise: number;
  tiers: TierView[];
  saleState: 'NOT_PUBLISHED' | 'UPCOMING' | 'ON_SALE' | 'SOLD_OUT' | 'ENDED';
}

export interface EventSummary {
  id: string;
  slug: string;
  title: string;
  category: Category;
  language: string | null;
  durationMin: number | null;
  certificate: string | null;
  posterHue: number;
  /** Real artwork for live-catalogue movies (TMDB); null → generated poster. */
  posterUrl: string | null;
  backdropUrl: string | null;
  rating: number | null;
  genres: string[];
  source: string;
  city: string;
  venueName: string;
  nextShowAt: string | null;
  fromAllInPaise: number | null;
  usesWaitingRoom: boolean;
}

export interface EventDetail extends EventSummary {
  description: string;
  castNames: string[];
  releaseDate: string | null;
  organizerName: string;
  shows: ShowView[];
}

export type SeatState = 'AVAILABLE' | 'HELD' | 'SOLD' | 'MINE';

export interface SeatView {
  id: string;
  label: string;
  row: string;
  number: number;
  section: string;
  x: number;
  y: number;
  isAccessible: boolean;
  tierId: string | null;
  state: SeatState;
}

export interface SeatMapView {
  show: ShowView & { eventTitle: string; eventSlug: string };
  seats: SeatView[];
  yourHold: HoldView | null;
  ticketsYouOwn: number;
}

export interface HoldView {
  holdId: string;
  showId: string;
  expiresAt: string;
  seats: Array<{ id: string; label: string; tierName: string; allInPaise: number }>;
  totalAllInPaise: number;
  breakdown: { basePaise: number; ticketTaxPaise: number; feePaise: number; feeTaxPaise: number };
}

export interface QueueStatusView {
  state: 'WAITING_FOR_START' | 'IN_QUEUE' | 'ADMITTED' | 'NOT_REQUIRED';
  position: number | null;
  aheadOfYou: number | null;
  totalInQueue: number;
  estimatedWaitSeconds: number | null;
  onSaleAt: string;
  admissionToken: string | null;
  admitPerSecond: number;
}

export interface PaymentIntentView {
  provider: 'mock' | 'razorpay';
  orderId: string;
  amountPaise: number;
  razorpayKeyId?: string;
}

export interface BookingView {
  id: string;
  kind: 'PRIMARY' | 'RESALE';
  status: 'PENDING_PAYMENT' | 'CONFIRMED' | 'EXPIRED' | 'REFUNDED' | 'CANCELLED';
  showId: string;
  eventTitle: string;
  startsAt: string;
  venueName: string;
  allInPaise: number;
  expiresAt: string;
  items: Array<{ seatLabel: string; tierName: string; attendeeName: string; allInPaise: number }>;
  payment: PaymentIntentView | null;
  ticketIds: string[];
}

export interface TicketView {
  id: string;
  status: 'ACTIVE' | 'LISTED' | 'TRANSFERRED' | 'RESOLD' | 'USED' | 'REVOKED';
  showId: string;
  eventTitle: string;
  eventSlug: string;
  posterHue: number;
  posterUrl: string | null;
  startsAt: string;
  venueName: string;
  seatLabel: string;
  tierName: string;
  holderName: string;
  facePaise: number;
  revision: number;
  boundToThisDevice: boolean | null; // null = not bound yet
  credential: import('@fairseat/ticket-token').SignedCredential | null;
  resale: { listingId: string; status: string; sellerFeePaise: number } | null;
}

export interface WaitlistView {
  id: string;
  showId: string;
  eventTitle: string;
  eventSlug: string;
  startsAt: string;
  tierId: string;
  tierName: string;
  facePaise: number;
  status: 'WAITING' | 'OFFERED' | 'FULFILLED' | 'CANCELLED';
  position: number;
  offer: { listingId: string; seatLabel: string; expiresAt: string } | null;
}

export interface FeesView {
  feeRatePercent: number;
  feeFixedPaise: number;
  feeTaxPercent: number;
  ticketTaxPercent: number;
  resaleFeePercent: number;
  resaleFeeCapPaise: number;
  example: { basePaise: number; ticketTaxPaise: number; feePaise: number; feeTaxPaise: number; allInPaise: number };
}

export interface VerifyView {
  valid: boolean;
  reason: string | null;
  message: string;
  ticket: { eventTitle: string; startsAt: string; seatLabel: string; holderNameMasked: string; status: string } | null;
}
