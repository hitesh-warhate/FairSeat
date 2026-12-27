import { describe, expect, it, vi } from 'vitest';

vi.mock('../../infra/prisma.service', () => ({
  PrismaService: class {},
}));

import { OrganizerAccessService } from './organizer-access.service';

describe('OrganizerAccessService', () => {
  it('allows members to access their organizer, events, and shows', async () => {
    const db = {
      organizerMember: { findMany: vi.fn().mockResolvedValue([{ organizerId: 'org-1' }]) },
      event: { findUnique: vi.fn().mockResolvedValue({ id: 'ev-1', organizerId: 'org-1' }) },
      show: { findUnique: vi.fn().mockResolvedValue({ id: 'sh-1', event: { organizerId: 'org-1' } }) },
    };
    const svc = new OrganizerAccessService(db as never);

    await expect(svc.assertEvent('u1', 'ev-1')).resolves.toMatchObject({ id: 'ev-1' });
    await expect(svc.assertShow('u1', 'sh-1')).resolves.toMatchObject({ id: 'sh-1' });
  });

  it('throws NOT_FOUND or FORBIDDEN when missing or unauthorized', async () => {
    const db = {
      organizerMember: { findMany: vi.fn().mockResolvedValue([{ organizerId: 'org-1' }]) },
      event: { findUnique: vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'ev-2', organizerId: 'org-2' }) },
      show: { findUnique: vi.fn().mockResolvedValueOnce(null) },
    };
    const svc = new OrganizerAccessService(db as never);

    await expect(svc.assertEvent('u1', 'missing')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(svc.assertEvent('u1', 'ev-2')).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(svc.assertShow('u1', 'missing')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
