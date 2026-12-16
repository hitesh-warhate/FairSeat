/** Each cinema chain's ticketing system implements this interface. */
export interface CinemaAdapter {
  getSeatMap(showId: string): Promise<unknown>;
  lockSeats(showId: string, seatIds: string[]): Promise<{ partnerHoldId: string }>;
  confirm(partnerHoldId: string): Promise<{ partnerBookingId: string }>;
  release(partnerHoldId: string): Promise<void>;
}
