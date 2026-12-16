import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';

/** Cities with something on sale, for the city picker. */
@Controller('cities')
export class CitiesController {
  constructor(private readonly db: PrismaService) {}

  @Get()
  async list() {
    const rows = await this.db.$queryRaw<Array<{ city: string; shows: bigint }>>`
      SELECT v.city, count(s.id)::bigint AS shows
      FROM "Venue" v
      JOIN "SeatLayout" l ON l."venueId" = v.id
      JOIN "Show" s ON s."layoutId" = l.id
      JOIN "Event" e ON e.id = s."eventId"
      WHERE s."startsAt" > now() AND e.listed = true
      GROUP BY v.city
      ORDER BY count(s.id) DESC`;
    return rows.map((r) => ({ name: r.city, shows: Number(r.shows) }));
  }
}
