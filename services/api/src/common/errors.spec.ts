import { describe, expect, it } from 'vitest';
import { DomainError, Errors } from './errors';

describe('DomainError and Errors', () => {
  it('constructs a DomainError with custom code, message, and HTTP status', () => {
    const err = new DomainError('CUSTOM_ERR', 'Something failed', 422);
    expect(err).toBeInstanceOf(Error);
    expect(err.code).toBe('CUSTOM_ERR');
    expect(err.message).toBe('Something failed');
    expect(err.status).toBe(422);
  });

  it('builds standardized HTTP errors for booking and auth rules', () => {
    expect(Errors.unauthorized()).toMatchObject({ code: 'UNAUTHORIZED', status: 401 });
    expect(Errors.forbidden()).toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(Errors.notFound('Show')).toMatchObject({ code: 'NOT_FOUND', status: 404, message: 'Show not found' });
    expect(Errors.rateLimited()).toMatchObject({ code: 'RATE_LIMITED', status: 429 });
    expect(Errors.seatUnavailable()).toMatchObject({ code: 'SEAT_UNAVAILABLE', status: 409 });
    expect(Errors.holdExpired()).toMatchObject({ code: 'HOLD_EXPIRED', status: 410 });
    expect(Errors.limitExceeded(4)).toMatchObject({ code: 'LIMIT_EXCEEDED', status: 409, message: 'This show allows 4 tickets per person' });
    expect(Errors.needsAdmission()).toMatchObject({ code: 'NEEDS_ADMISSION', status: 403 });
    expect(Errors.tiersNotPublished()).toMatchObject({ code: 'TIERS_NOT_PUBLISHED', status: 409 });
  });
});
