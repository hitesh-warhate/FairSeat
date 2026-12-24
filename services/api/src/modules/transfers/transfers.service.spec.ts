import { describe, expect, it, vi } from 'vitest';

vi.mock('../../infra/prisma.service', () => ({
  PrismaService: class {},
}));
vi.mock('../bot-shield/bot-shield.service', () => ({
  BotShieldService: class {},
}));

import { TransfersService } from './transfers.service';

describe('TransfersService', () => {
  const shield = { limit: vi.fn().mockResolvedValue(undefined) };
  const futureShow = { startsAt: new Date(Date.now() + 86_400_000), maxPerUser: 4 };

  it('transfers an active ticket, increments revision, clears device binding, and logs audit entry', async () => {
    const db = {
      ticket: {
        findUnique: vi.fn().mockResolvedValue({ id: 't1', holderId: 'u1', showId: 's1', status: 'ACTIVE', show: futureShow }),
        count: vi.fn().mockResolvedValue(1),
        update: vi.fn((args) => args),
      },
      user: {
        upsert: vi.fn().mockResolvedValue({ id: 'u2', phone: '9876543210' }),
      },
      auditLog: {
        create: vi.fn((args) => args),
      },
      $transaction: vi.fn().mockResolvedValue([]),
    };

    const svc = new TransfersService(db as never, shield as never);
    const res = await svc.transfer('u1', 't1', '9876543210', 'Meera');

    expect(res).toEqual({ transferred: true, recipientName: 'Meera', recipientPhoneMasked: '******3210' });
    expect(db.ticket.update).toHaveBeenCalledWith({
      where: { id: 't1' },
      data: { holderId: 'u2', holderName: 'Meera', deviceKey: null, revision: { increment: 1 } },
    });
    expect(db.$transaction).toHaveBeenCalledTimes(1);
  });

  it('rejects self-transfers, listed tickets, and transfers exceeding recipient ticket limit', async () => {
    const db = {
      ticket: {
        findUnique: vi
          .fn()
          .mockResolvedValueOnce({ id: 't1', holderId: 'u1', showId: 's1', status: 'LISTED', show: futureShow })
          .mockResolvedValueOnce({ id: 't1', holderId: 'u1', showId: 's1', status: 'ACTIVE', show: futureShow })
          .mockResolvedValueOnce({ id: 't1', holderId: 'u1', showId: 's1', status: 'ACTIVE', show: futureShow }),
        count: vi.fn().mockResolvedValue(4),
      },
      user: {
        upsert: vi
          .fn()
          .mockResolvedValueOnce({ id: 'u1' })
          .mockResolvedValueOnce({ id: 'u2' }),
      },
    };

    const svc = new TransfersService(db as never, shield as never);

    await expect(svc.transfer('u1', 't1', '9876543210', 'Meera')).rejects.toMatchObject({ code: 'NOT_TRANSFERABLE' });
    await expect(svc.transfer('u1', 't1', '9876543210', 'Self')).rejects.toMatchObject({ code: 'SELF_TRANSFER' });
    await expect(svc.transfer('u1', 't1', '9876543210', 'Maxed')).rejects.toMatchObject({ status: 409 });
  });
});
