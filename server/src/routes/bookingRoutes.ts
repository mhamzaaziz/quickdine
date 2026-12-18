import { Router } from 'express';
import * as bookingController from '../controllers/bookingController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.use(authenticate);

router.post('/', validateBody(bookingController.createBookingSchema), bookingController.create);
router.get('/my', bookingController.listMine);
router.get(
  '/restaurant/:restaurantId',
  authorize('owner', 'admin'),
  bookingController.listForRestaurant
);
router.patch(
  '/:id/status',
  validateBody(bookingController.updateBookingStatusSchema),
  bookingController.updateStatus
);

export default router;
