import crypto from 'crypto';
import { cache } from '../../../infrastructure/redis/redisClient';

export interface PaymentWebhookPayload {
  eventId: string;
  eventType: 'payment.captured' | 'payment.failed' | 'settlement.processed';
  bookingId: string;
  theatreId: string;
  amount: number;
  currency: string;
  timestamp: string;
}

export class PaymentService {
  verifyWebhookSignature(payloadString: string, signature: string, secretKey: string): boolean {
    if (!signature || !secretKey) return false;
    const computedHmac = crypto
      .createHmac('sha256', secretKey)
      .update(payloadString)
      .digest('hex');
    const computedBuf = Buffer.from(computedHmac);
    const sigBuf = Buffer.from(signature);
    if (computedBuf.length !== sigBuf.length) {
      return false;
    }
    return crypto.timingSafeEqual(computedBuf, sigBuf);
  }

  async processWebhookEvent(payload: PaymentWebhookPayload): Promise<{ processed: boolean; status: string }> {
    const idempotencyKey = `webhook_event:${payload.eventId}`;
    const alreadyProcessed = await cache.get<boolean>(idempotencyKey);
    if (alreadyProcessed) {
      return { processed: true, status: 'IDEMPOTENT_SKIPPED' };
    }

    await cache.set(idempotencyKey, true, 86400); // 24hr deduplication window
    return { processed: true, status: 'PROCESSED_SUCCESS' };
  }

  getSettlementSummary(theatreId: string, userRole: string): { gross: number; platformCommission: number; netPayable: number } {
    if (userRole === 'CASHIER' || userRole === 'TICKET_CHECKER') {
      throw new Error('Forbidden: Cashier and Ticket Checker cannot access settlement data');
    }

    return {
      gross: 1250000,
      platformCommission: 62500,
      netPayable: 1187500
    };
  }
}

export const paymentService = new PaymentService();
