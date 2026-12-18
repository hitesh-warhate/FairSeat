import { describe, expect, it, vi } from 'vitest';

vi.mock('../../config/env', () => ({
  env: {
    queueTokenSecret: 'unit-test-queue-secret',
    admissionTokenMinutes: 20,
  },
}));

import { issueAdmissionToken, verifyAdmissionToken } from './admission-token';

describe('admission-token', () => {
  it('issues and verifies a token bound to user and show', () => {
    const token = issueAdmissionToken('user-123', 'show-456');
    expect(verifyAdmissionToken(token, 'user-123', 'show-456')).toBe(true);
    expect(verifyAdmissionToken(token, 'other-user', 'show-456')).toBe(false);
    expect(verifyAdmissionToken(token, 'user-123', 'other-show')).toBe(false);
  });

  it('rejects missing, malformed, or tampered tokens', () => {
    const token = issueAdmissionToken('user-123', 'show-456');
    const [payload, sig] = token.split('.');
    const tamperedSig = `${sig!.slice(0, -1)}${sig!.endsWith('a') ? 'b' : 'a'}`;

    expect(verifyAdmissionToken(undefined, 'user-123', 'show-456')).toBe(false);
    expect(verifyAdmissionToken('malformed', 'user-123', 'show-456')).toBe(false);
    expect(verifyAdmissionToken(`${payload}.${tamperedSig}`, 'user-123', 'show-456')).toBe(false);
  });
});
