import { Request, Response } from 'express';
import { paymentService } from '../services/paymentService';
import { sendSuccess, sendError } from '../utils/response';

export const paymentController = {
  async handleWebhook(req: Request, res: Response) {
    try {
      const signature = req.headers['x-webhook-signature'] as string;
      const secret = process.env.WEBHOOK_SECRET || 'cinevenue_secret_key_123';
      const rawPayload = JSON.stringify(req.body);

      const isValid = paymentService.verifyWebhookSignature(rawPayload, signature, secret);
      if (!isValid) {
        return sendError(res, 'Invalid webhook signature', 401);
      }

      const result = await paymentService.processWebhookEvent(req.body);
      return sendSuccess(res, result, 'Webhook processed successfully');
    } catch (error: any) {
      return sendError(res, error.message || 'Webhook handling failed', 500);
    }
  },

  getSettlementSummary(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      if (!user) {
        return sendError(res, 'Authentication required', 401);
      }
      const theatreId = req.params.theatreId || user.theatreId || 'th_default';
      const summary = paymentService.getSettlementSummary(theatreId, user.role);
      return sendSuccess(res, summary);
    } catch (error: any) {
      const status = error.message.includes('Forbidden') ? 403 : 500;
      return sendError(res, error.message, status);
    }
  }
};
