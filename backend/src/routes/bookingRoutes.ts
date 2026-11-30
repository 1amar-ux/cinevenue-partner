import { Router } from 'express';
import { bookingController } from '../controllers/bookingController';

const router = Router();

router.get('/shows/:showId/seats', bookingController.getSeats);
router.post('/lock-seats', bookingController.lockSeats);
router.post('/confirm', bookingController.confirmBooking);

export default router;
