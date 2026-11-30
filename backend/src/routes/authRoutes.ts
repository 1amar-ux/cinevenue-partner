import { Router } from 'express';
import { authController } from '../controllers/authController';

const router = Router();

router.post('/forgot-password', authController.forgotPassword);
router.post('/verify-token', authController.verifyToken);
router.post('/reset-password', authController.resetPassword);

export default router;
