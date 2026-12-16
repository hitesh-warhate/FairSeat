import { Injectable } from '@nestjs/common';
import type { FeesView, ShowView, TierView } from '@fairseat/contracts';
import {
  allInPrice,
  DEFAULT_FEE_POLICY,
  RESALE_FEE_BPS,
  RESALE_FEE_CAP_PAISE,
  type PriceBreakdown,
} from '@fairseat/pricing';
import { Prisma } from '@fairseat/db';
import { PrismaService } from '../../infra/prisma.service';

const DAY_MS = 24 * 3600 * 1000;

type ShowRow = Prisma.ShowGetPayload<{ include: { tiers: true; layout: { include: { venue: true } } } }>;

/**
 * Every price shown anywhere comes from here, which calls the ONE function in @fairseat/pricing.
 * Rules: all-in price from the first screen; fixed tiers published ≥ 24 h before sale; no surge pricing.
 */
@Injectable()
export class PricingService {
  /** layoutId → section → seat count. Layouts are static, so cache them. */
  private sectionCounts = new Map<string, Map<string, number>>();

  constructor(private readonly db: PrismaService) {}

  price(basePaise: number): PriceBreakdown {
    return allInPrice(basePaise, DEFAULT_FEE_POLICY);
  }

  /** True when tiers were published at least 24 hours before the on-sale time. */
  tiersPublishedInTime(show: { tiersPublishedAt: Date | null; onSaleAt: Date }) {
    return !!show.tiersPublishedAt && show.onSaleAt.getTime() - show.tiersPublishedAt.getTime() >= DAY_MS;
  }

  fees(): FeesView {
    const p = DEFAULT_FEE_POLICY;
    const example = this.price(500_00);
    return {
      feeRatePercent: p.feeRateBps / 100,
      feeFixedPaise: p.feeFixedPaise,
      feeTaxPercent: p.feeTaxBps / 100,
      ticketTaxPercent: p.ticketTaxBps / 100,
      resaleFeePercent: RESALE_FEE_BPS / 100,
      resaleFeeCapPaise: RESALE_FEE_CAP_PAISE,
      example,
    };
  }

  private async layoutSections(layoutId: string) {
    let m = this.sectionCounts.get(layoutId);
    if (!m) {
      const rows = await this.db.seat.groupBy({ by: ['section'], where: { layoutId }, _count: { _all: true } });
      m = new Map(rows.map((r) => [r.section, r._count._all]));
      this.sectionCounts.set(layoutId, m);
    }
    return m;
  }

  /** Sold seats per show per section. */
  async soldBySection(showIds: string[]): Promise<Map<string, Map<string, number>>> {
    const out = new Map<string, Map<string, number>>();
    if (!showIds.length) return out;
    const rows = await this.db.$queryRaw<Array<{ showId: string; section: string; n: bigint }>>`
      SELECT ss."showId", s.section, count(*)::bigint AS n
      FROM "SeatSale" ss JOIN "Seat" s ON s.id = ss."seatId"
      WHERE ss."showId" = ANY(${showIds})
      GROUP BY ss."showId", s.section`;
    for (const r of rows) {
      if (!out.has(r.showId)) out.set(r.showId, new Map());
      out.get(r.showId)!.set(r.section, Number(r.n));
    }
    return out;
  }

  async showView(show: ShowRow, sold?: Map<string, number>): Promise<ShowView> {
    const sections = await this.layoutSections(show.layoutId);
    const soldMap = sold ?? (await this.soldBySection([show.id])).get(show.id) ?? new Map<string, number>();
    const tiers: TierView[] = [...show.tiers]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((t) => {
        const seatCount = t.sections.reduce((s, sec) => s + (sections.get(sec) ?? 0), 0);
        const soldCount = t.sections.reduce((s, sec) => s + (soldMap.get(sec) ?? 0), 0);
        return {
          id: t.id,
          name: t.name,
          basePaise: t.basePaise,
          allInPaise: this.price(t.basePaise).allInPaise,
          sections: t.sections,
          seatCount,
          available: Math.max(0, seatCount - soldCount),
        };
      });

    const now = Date.now();
    let saleState: ShowView['saleState'] = 'ON_SALE';
    if (!this.tiersPublishedInTime(show)) saleState = 'NOT_PUBLISHED';
    else if (now > show.startsAt.getTime()) saleState = 'ENDED';
    else if (now < show.onSaleAt.getTime()) saleState = 'UPCOMING';
    else if (tiers.every((t) => t.available === 0)) saleState = 'SOLD_OUT';

    return {
      id: show.id,
      startsAt: show.startsAt.toISOString(),
      onSaleAt: show.onSaleAt.toISOString(),
      tiersPublishedAt: show.tiersPublishedAt?.toISOString() ?? null,
      usesWaitingRoom: show.usesWaitingRoom,
      maxPerUser: show.maxPerUser,
      venue: { name: show.layout.venue.name, city: show.layout.venue.city },
      layoutName: show.layout.name,
      fromAllInPaise: tiers.length ? Math.min(...tiers.map((t) => t.allInPaise)) : 0,
      tiers,
      saleState,
    };
  }
}
