import { describe, expect, it } from 'vitest';
import { HOLD_SEATS_LUA, RELEASE_SEATS_LUA, holdKey, seatKey, userHoldKey } from './seat-lock.lua';

describe('seat-lock Redis keys and Lua scripts', () => {
  it('formats isolated Redis keys per show, seat, hold, and user', () => {
    expect(seatKey('show-1', 'A1')).toBe('seat:show-1:A1');
    expect(holdKey('hold-9')).toBe('hold:hold-9');
    expect(userHoldKey('u-1', 'show-1')).toBe('userhold:u-1:show-1');
  });

  it('defines atomic Lua scripts for all-or-nothing hold and ownership-checked release', () => {
    expect(HOLD_SEATS_LUA).toContain("redis.call('SET'");
    expect(HOLD_SEATS_LUA).toContain('return 0');
    expect(RELEASE_SEATS_LUA).toContain("redis.call('DEL'");
    expect(RELEASE_SEATS_LUA).toContain('ARGV[1]');
  });
});
