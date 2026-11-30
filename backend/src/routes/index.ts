import { Router } from 'express';
import theatreRoutes from './theatreRoutes';
import authRoutes from './authRoutes';
import bookingRoutes from './bookingRoutes';
import paymentRoutes from './paymentRoutes';

const router = Router();

router.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'cinevenue-partner-backend',
    timestamp: new Date().toISOString()
  });
});

router.use('/auth', authRoutes);
router.use('/theatres', theatreRoutes);
router.use('/bookings', bookingRoutes);
router.use('/payments', paymentRoutes);

export default router;
