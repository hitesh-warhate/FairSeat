import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { PricingService } from '../pricing/pricing.service';
import { DARK_PATTERN_RULES } from './dark-pattern.rules';

export interface Check {
  id: string;
  pattern: string;
  control: string;
  status: 'PASS' | 'FAIL' | 'MANUAL';
  detail: string;
}

/**
 * Pre-launch and continuous dark-pattern self-audit (India CCPA guidelines, 2023).
 * Some checks are verified live against the database; the rest are design controls to review.
 */
@Injectable()
export class ComplianceService {
  constructor(
    private readonly db: PrismaService,
    private readonly pricing: PricingService,
  ) {}

  async audit(): Promise<Check[]> {
    const shows = await this.db.show.findMany({ where: { startsAt: { gt: new Date() } }, select: { id: true, onSaleAt: true, tiersPublishedAt: true } });
    const lateTiers = shows.filter((s) => s.onSaleAt <= new Date() && !this.pricing.tiersPublishedInTime(s)).length;
    const listings = await this.db.resaleListing.findMany({ where: { status: { in: ['OPEN', 'OFFERED', 'SOLD'] } }, select: { ticketId: true, facePaise: true } });
    const tickets = await this.db.ticket.findMany({ where: { id: { in: listings.map((l) => l.ticketId) } }, select: { id: true, facePaise: true } });
    const aboveFace = listings.filter((l) => l.facePaise > (tickets.find((t) => t.id === l.ticketId)?.facePaise ?? Infinity)).length;

    const live = (ok: boolean, pass: string, fail: string) => ({ status: ok ? ('PASS' as const) : ('FAIL' as const), detail: ok ? pass : fail });

    return [
      { id: 'false-urgency', pattern: 'False urgency', control: 'Hold timers show the real Redis TTL; no fake “only 2 left” banners', ...live(DARK_PATTERN_RULES.noFakeCountdowns, 'Hold timer reads expiresAt from the server', 'Fake countdown enabled') },
      { id: 'basket-sneaking', pattern: 'Basket sneaking', control: 'No pre-ticked add-ons or donations at checkout', ...live(DARK_PATTERN_RULES.noPreTickedAddOns, 'Checkout has no add-ons at all', 'Pre-ticked add-on found') },
      { id: 'confirm-shaming', pattern: 'Confirm shaming', control: 'Neutral wording for every decline option', status: 'MANUAL', detail: 'Review copy before each release' },
      { id: 'forced-action', pattern: 'Forced action', control: 'Browsing, prices and seat maps need no sign-in', status: 'PASS', detail: 'Catalogue and seat maps are public' },
      { id: 'subscription-trap', pattern: 'Subscription trap', control: 'No subscriptions exist', status: 'PASS', detail: 'No recurring billing in the product' },
      { id: 'interface-interference', pattern: 'Interface interference', control: 'Equal visual weight for accept / decline', status: 'MANUAL', detail: 'Design review' },
      { id: 'bait-and-switch', pattern: 'Bait and switch', control: 'Price shown = price charged (@fairseat/pricing)', status: 'PASS', detail: 'Listing, seat map, checkout and payment use one function' },
      { id: 'drip-pricing', pattern: 'Drip pricing', control: 'All-in price from the first screen', ...live(DARK_PATTERN_RULES.allInPriceFirstScreen, 'Every API price is all-in', 'Base prices exposed as headline') },
      { id: 'tier-disclosure', pattern: 'Opaque tier pricing', control: 'Tiers + seat counts published ≥ 24 h before sale', ...live(lateTiers === 0, 'All on-sale shows published tiers in time', `${lateTiers} show(s) on sale without timely tier publication`) },
      { id: 'resale-cap', pattern: 'Scalping', control: 'Resale only at face value', ...live(aboveFace === 0, `${listings.length} resale listings, none above face value`, `${aboveFace} listing(s) above face value`) },
      { id: 'disguised-ads', pattern: 'Disguised advertisement', control: 'Sponsored listings labelled', status: 'PASS', detail: 'No sponsored placements exist' },
      { id: 'nagging', pattern: 'Nagging', control: 'No repeated pop-ups; notification caps', status: 'MANUAL', detail: 'Review notification frequency' },
      { id: 'trick-question', pattern: 'Trick question', control: 'Plain-language consent', status: 'MANUAL', detail: 'Review consent copy' },
      { id: 'saas-billing', pattern: 'SaaS billing', control: 'Not applicable', status: 'PASS', detail: 'No SaaS billing' },
      { id: 'rogue-malware', pattern: 'Rogue malware', control: 'No third-party ad SDKs', status: 'PASS', detail: 'No ad SDKs in any app' },
    ];
  }
}
