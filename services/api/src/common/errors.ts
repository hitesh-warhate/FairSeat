/** A business-rule failure with a stable code the web apps can show and react to. */
export class DomainError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status = 400,
  ) {
    super(message);
  }
}

export const Errors = {
  unauthorized: () => new DomainError('UNAUTHORIZED', 'Please sign in to continue', 401),
  forbidden: () => new DomainError('FORBIDDEN', 'You do not have access to this', 403),
  notFound: (what: string) => new DomainError('NOT_FOUND', `${what} not found`, 404),
  rateLimited: () => new DomainError('RATE_LIMITED', 'Too many attempts. Please wait a minute and try again', 429),
  seatUnavailable: () => new DomainError('SEAT_UNAVAILABLE', 'One or more of those seats was just taken. Please pick again', 409),
  holdExpired: () => new DomainError('HOLD_EXPIRED', 'Your seat hold has expired. Please pick your seats again', 410),
  limitExceeded: (max: number) => new DomainError('LIMIT_EXCEEDED', `This show allows ${max} tickets per person`, 409),
  saleNotOpen: () => new DomainError('SALE_NOT_OPEN', 'Tickets are not on sale yet', 409),
  needsAdmission: () => new DomainError('NEEDS_ADMISSION', 'This show uses the waiting room. Join the queue to continue', 403),
  tiersNotPublished: () =>
    new DomainError('TIERS_NOT_PUBLISHED', 'Price tiers must be published at least 24 hours before the sale opens', 409),
};
