import { Router } from 'express';
import { paymentController } from '../controllers/paymentController';
import { authenticatePartner } from '../middleware/auth';

const router = Router();

router.post('/webhook', paymentController.handleWebhook);
router.get('/theatres/:theatreId/settlement-summary', authenticatePartner, paymentController.getSettlementSummary);

export default router;
