import { Router } from 'express';
import { theatreController } from '../controllers/theatreController';
import { authenticatePartner } from '../middleware/auth';
import { requireRoles } from '../authorization/rbac';
import { validateTheatreId } from '../validators/theatreValidators';

const router = Router();

router.use(authenticatePartner);

router.get(
  '/:id',
  validateTheatreId,
  requireRoles(['OWNER', 'ADMIN', 'MANAGER']),
  theatreController.getTheatreDetails
);

router.get(
  '/:id/screens',
  validateTheatreId,
  requireRoles(['OWNER', 'ADMIN', 'MANAGER', 'FLOOR']),
  theatreController.getScreens
);

export default router;
