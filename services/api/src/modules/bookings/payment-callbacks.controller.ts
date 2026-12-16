import { Body, Controller, Headers, HttpCode, Param, Post, Req, UseGuards } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { AuthGuard, type AuthUser, CurrentUser } from '../../common/auth';
import { DomainError, Errors } from '../../common/errors';
import { validate } from '../../common/validate';
import { PrismaService } from '../../infra/prisma.service';
import { PaymentsService } from '../payments/payments.service';
import { FulfilmentService } from './fulfilment.service';

/**
 * Payment results coming back from the gateway.
 *  - Razorpay webhook (production): signature-verified, idempotent.
 *  - Mock "UPI app" (development): the fan website's simulated payment screen.
 */
@Controller('payments')
export class PaymentCallbacksController {
  constructor(
    private readonly db: PrismaService,
    private readonly payments: PaymentsService,
    private readonly fulfilment: FulfilmentService,
  ) {}

  @Post('mock/:orderId/pay')
  @UseGuards(AuthGuard)
  async mockPay(@Param('orderId') orderId: string, @CurrentUser() user: AuthUser, @Body() body: unknown) {
    if (this.payments.provider.name !== 'mock') throw Errors.forbidden();
    const { outcome } = validate(z.object({ outcome: z.enum(['success', 'failure']) }), body);
    const p = await this.db.payment.findUnique({ where: { providerOrderId: orderId }, include: { booking: true } });
    if (!p || p.booking.userId !== user.id) throw Errors.notFound('Payment');
    if (outcome === 'failure') {
      await this.db.payment.updateMany({ where: { id: p.id, status: 'CREATED' }, data: { status: 'FAILED' } });
      return { result: 'FAILED', bookingId: p.bookingId };
    }
    return this.fulfilment.onCaptured(orderId, `mock_pay_${p.id}`);
  }

  @Post('razorpay/webhook')
  @HttpCode(200)
  async razorpayWebhook(@Req() req: FastifyRequest & { rawBody?: Buffer }, @Headers('x-razorpay-signature') sig?: string) {
    const rzp = this.payments.razorpay;
    if (!rzp) throw Errors.notFound('Webhook');
    const raw = req.rawBody?.toString('utf8') ?? '';
    if (!rzp.verifyWebhook(raw, sig)) throw new DomainError('BAD_SIGNATURE', 'Invalid webhook signature', 400);
    const evt = JSON.parse(raw) as { event: string; payload?: { payment?: { entity?: { id: string; order_id: string } } } };
    const entity = evt.payload?.payment?.entity;
    if (evt.event === 'payment.captured' && entity) await this.fulfilment.onCaptured(entity.order_id, entity.id);
    return { ok: true };
  }
}
