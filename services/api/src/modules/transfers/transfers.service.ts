import { Injectable } from '@nestjs/common';
import { DomainError, Errors } from '../../common/errors';
import { PrismaService } from '../../infra/prisma.service';
import { BotShieldService } from '../bot-shield/bot-shield.service';

/**
 * Free ticket transfer to a friend (P0). The ticket moves to the friend's account with their name,
 * the revision goes up (so any copy or screenshot held by the sender is revoked), and it binds to
 * the friend's browser the first time they open it. Transfers are free and never involve money,
 * so they can't be used as a resale channel.
 */
@Injectable()
export class TransfersService {
  constructor(
    private readonly db: PrismaService,
    private readonly shield: BotShieldService,
  ) {}

  async transfer(userId: string, ticketId: string, recipientPhone: string, recipientName: string) {
    await this.shield.limit(`transfer:${userId}`, 10, 3600, userId);
    const t = await this.db.ticket.findUnique({ where: { id: ticketId }, include: { show: true } });
    if (!t || t.holderId !== userId) throw Errors.notFound('Ticket');
    if (t.status !== 'ACTIVE') throw new DomainError('NOT_TRANSFERABLE', 'Only active tickets can be transferred. Cancel the resale listing first', 409);
    if (t.show.startsAt.getTime() < Date.now()) throw new DomainError('SHOW_STARTED', 'This show has already started', 409);

    const recipient = await this.db.user.upsert({ where: { phone: recipientPhone }, update: {}, create: { phone: recipientPhone, name: recipientName } });
    if (recipient.id === userId) throw new DomainError('SELF_TRANSFER', 'You already hold this ticket', 400);

    const recipientHolds = await this.db.ticket.count({ where: { showId: t.showId, holderId: recipient.id, status: { in: ['ACTIVE', 'LISTED', 'USED'] } } });
    if (recipientHolds >= t.show.maxPerUser) throw Errors.limitExceeded(t.show.maxPerUser);

    await this.db.$transaction([
      this.db.ticket.update({
        where: { id: t.id },
        data: { holderId: recipient.id, holderName: recipientName, deviceKey: null, revision: { increment: 1 } },
      }),
      this.db.auditLog.create({
        data: { actorId: userId, action: 'TICKET_TRANSFERRED', entity: 'Ticket', entityId: t.id, data: { to: recipient.id } },
      }),
    ]);
    return { transferred: true, recipientName, recipientPhoneMasked: `******${recipientPhone.slice(-4)}` };
  }
}
