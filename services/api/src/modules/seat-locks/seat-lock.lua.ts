/**
 * Atomically hold several seats: either ALL seats are locked or NONE are.
 * KEYS = seat keys, ARGV[1] = holdId, ARGV[2] = ttl seconds. Returns 1 on success, 0 if any seat is taken.
 */
export const HOLD_SEATS_LUA = `
for i, key in ipairs(KEYS) do
  local v = redis.call('GET', key)
  if v and v ~= ARGV[1] then return 0 end
end
for i, key in ipairs(KEYS) do
  redis.call('SET', key, ARGV[1], 'EX', ARGV[2])
end
return 1
`;

/** Release only the seats still held by this hold (never someone else's). */
export const RELEASE_SEATS_LUA = `
local n = 0
for i, key in ipairs(KEYS) do
  if redis.call('GET', key) == ARGV[1] then redis.call('DEL', key); n = n + 1 end
end
return n
`;

export const seatKey = (showId: string, seatId: string) => `seat:${showId}:${seatId}`;
export const holdKey = (holdId: string) => `hold:${holdId}`;
export const userHoldKey = (userId: string, showId: string) => `userhold:${userId}:${showId}`;
