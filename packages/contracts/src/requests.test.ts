import { describe, expect, it } from 'vitest';
import { CreateBooking, CreateEvent, CreateShow, HoldSeats, RequestOtp, TransferTicket, VerifyOtp } from './requests';

describe('@fairseat/contracts request schemas', () => {
  it('validates 10-digit Indian mobile numbers starting with 6-9', () => {
    expect(RequestOtp.safeParse({ phone: '9876543210' }).success).toBe(true);
    expect(RequestOtp.safeParse({ phone: '5876543210' }).success).toBe(false);
    expect(RequestOtp.safeParse({ phone: '98765' }).success).toBe(false);
    expect(VerifyOtp.safeParse({ phone: '8123456789', code: '123456', name: '  Asha  ' }).data?.name).toBe('Asha');
  });

  it('enforces seat-hold limits between 1 and 10 seats', () => {
    expect(HoldSeats.safeParse({ showId: 's1', seatIds: [] }).success).toBe(false);
    expect(HoldSeats.safeParse({ showId: 's1', seatIds: ['A1', 'A2'] }).success).toBe(true);
    expect(HoldSeats.safeParse({ showId: 's1', seatIds: Array.from({ length: 11 }, (_, i) => `A${i}`) }).success).toBe(false);
  });

  it('requires a UUID idempotency key and full attendee names for bookings', () => {
    const valid = CreateBooking.safeParse({
      holdId: 'hold-1',
      idempotencyKey: '550e8400-e29b-41d4-a716-446655440000',
      attendeeNames: ['Asha Rao'],
    });
    expect(valid.success).toBe(true);

    expect(
      CreateBooking.safeParse({
        holdId: 'hold-1',
        idempotencyKey: 'not-a-uuid',
        attendeeNames: ['Asha Rao'],
      }).success,
    ).toBe(false);

    expect(
      CreateBooking.safeParse({
        holdId: 'hold-1',
        idempotencyKey: '550e8400-e29b-41d4-a716-446655440000',
        attendeeNames: ['A'],
      }).success,
    ).toBe(false);
  });

  it('validates transfers, events, and show defaults', () => {
    expect(TransferTicket.safeParse({ recipientPhone: '7000000001', recipientName: 'Vikram' }).success).toBe(true);
    expect(
      CreateEvent.safeParse({
        organizerId: 'org-1',
        title: 'Indie Night',
        category: 'CONCERT',
        description: 'Live acoustic concert in Mumbai',
      }).success,
    ).toBe(true);

    const show = CreateShow.parse({
      layoutId: 'lay-1',
      startsAt: '2027-01-10T14:00:00Z',
      onSaleAt: '2027-01-01T06:00:00Z',
      usesWaitingRoom: true,
      maxPerUser: 4,
      tiers: [{ name: 'Gold', basePaise: 500_00, sections: ['A'] }],
    });
    expect(show.admitPerSecond).toBe(50);
  });
});
