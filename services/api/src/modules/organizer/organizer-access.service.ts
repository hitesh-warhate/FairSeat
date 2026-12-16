import { Injectable } from '@nestjs/common';
import { Errors } from '../../common/errors';
import { PrismaService } from '../../infra/prisma.service';

/** Checks that a user is a member of the organizer that owns an event or show. */
@Injectable()
export class OrganizerAccessService {
  constructor(private readonly db: PrismaService) {}

  async organizerIds(userId: string): Promise<string[]> {
    const m = await this.db.organizerMember.findMany({ where: { userId }, select: { organizerId: true } });
    return m.map((x) => x.organizerId);
  }

  async assertOrganizer(userId: string, organizerId: string) {
    if (!(await this.organizerIds(userId)).includes(organizerId)) throw Errors.forbidden();
  }

  async assertEvent(userId: string, eventId: string) {
    const e = await this.db.event.findUnique({ where: { id: eventId } });
    if (!e) throw Errors.notFound('Event');
    await this.assertOrganizer(userId, e.organizerId);
    return e;
  }

  async assertShow(userId: string, showId: string) {
    const s = await this.db.show.findUnique({ where: { id: showId }, include: { event: true } });
    if (!s) throw Errors.notFound('Show');
    await this.assertOrganizer(userId, s.event.organizerId);
    return s;
  }
}
