import { Injectable } from '@nestjs/common';
import { Errors } from '../../common/errors';
import { PrismaService } from '../../infra/prisma.service';
import { ComplianceService } from '../compliance/compliance.service';

/** Trust & safety console data: platform health, fraud signals, refunds, brand abuse, compliance. */
@Injectable()
export class AdminService {
  constructor(
    private readonly db: PrismaService,
    private readonly complianceSvc: ComplianceService,
  ) {}

  async overview() {
    const [users, confirmed, gross, tickets, refunds, listings, waiting, openReports, risky, pending] = await Promise.all([
      this.db.user.count(),
      this.db.booking.count({ where: { status: 'CONFIRMED' } }),
      this.db.booking.aggregate({ where: { status: 'CONFIRMED', kind: 'PRIMARY' }, _sum: { allInPaise: true, feePaise: true } }),
      this.db.ticket.count({ where: { status: { in: ['ACTIVE', 'LISTED', 'USED'] } } }),
      this.db.payment.aggregate({ where: { refundedPaise: { gt: 0 } }, _sum: { refundedPaise: true }, _count: { _all: true } }),
      this.db.resaleListing.count({ where: { status: { in: ['OPEN', 'OFFERED'] } } }),
      this.db.waitlistEntry.count({ where: { status: { in: ['WAITING', 'OFFERED'] } } }),
      this.db.brandAbuseReport.count({ where: { status: { in: ['OPEN', 'TAKEDOWN_REQUESTED'] } } }),
      this.db.user.count({ where: { riskScore: { gte: 10 } } }),
      this.db.booking.count({ where: { status: 'PENDING_PAYMENT' } }),
    ]);
    const checks = await this.complianceSvc.audit();
    return {
      users, confirmedBookings: confirmed, tickets, pendingBookings: pending,
      grossPaise: gross._sum.allInPaise ?? 0, platformFeesPaise: gross._sum.feePaise ?? 0,
      refunds: { count: refunds._count._all, paise: refunds._sum.refundedPaise ?? 0 },
      resaleListings: listings, waitlist: waiting, openBrandReports: openReports, riskyAccounts: risky,
      compliance: { pass: checks.filter((c) => c.status === 'PASS').length, fail: checks.filter((c) => c.status === 'FAIL').length, manual: checks.filter((c) => c.status === 'MANUAL').length },
    };
  }

  async fraud() {
    const users = await this.db.user.findMany({ where: { riskScore: { gt: 0 } }, orderBy: { riskScore: 'desc' }, take: 50 });
    const audit = await this.db.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 40 });
    return {
      accounts: await Promise.all(
        users.map(async (u) => ({
          id: u.id, name: u.name, phoneMasked: `******${u.phone.slice(-4)}`, riskScore: u.riskScore,
          tickets: await this.db.ticket.count({ where: { holderId: u.id } }),
          devices: await this.db.device.count({ where: { userId: u.id } }),
          createdAt: u.createdAt.toISOString(),
        })),
      ),
      activity: audit.map((a) => ({ id: a.id, action: a.action, entity: a.entity, entityId: a.entityId, createdAt: a.createdAt.toISOString() })),
    };
  }

  async payments() {
    const rows = await this.db.payment.findMany({ include: { booking: { include: { show: { include: { event: true } } } } }, orderBy: { createdAt: 'desc' }, take: 100 });
    return rows.map((p) => ({
      id: p.id, orderId: p.providerOrderId, provider: p.provider, status: p.status, amountPaise: p.amountPaise,
      refundedPaise: p.refundedPaise, refundReason: p.refundReason, bookingStatus: p.booking.status, bookingKind: p.booking.kind,
      eventTitle: p.booking.show.event.title, createdAt: p.createdAt.toISOString(),
    }));
  }

  brandAbuse() {
    return this.db.brandAbuseReport.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async updateBrandAbuse(id: string, status: string) {
    const r = await this.db.brandAbuseReport.findUnique({ where: { id } });
    if (!r) throw Errors.notFound('Report');
    return this.db.brandAbuseReport.update({ where: { id }, data: { status } });
  }

  async organizers() {
    const orgs = await this.db.organizer.findMany({ include: { events: { include: { shows: true } }, members: { include: { user: true } } } });
    return Promise.all(
      orgs.map(async (o) => ({
        id: o.id, name: o.name, gstin: o.gstin, createdAt: o.createdAt.toISOString(),
        events: o.events.length, shows: o.events.reduce((t, e) => t + e.shows.length, 0),
        members: o.members.map((m) => ({ name: m.user.name, role: m.role })),
        ticketsSold: await this.db.seatSale.count({ where: { show: { event: { organizerId: o.id } } } }),
      })),
    );
  }

  compliance() {
    return this.complianceSvc.audit();
  }
}
