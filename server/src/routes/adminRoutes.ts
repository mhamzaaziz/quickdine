import { Router } from 'express';
import * as adminController from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/stats', adminController.getStats);
router.get('/restaurants', adminController.listRestaurants);
router.patch(
  '/restaurants/:id/review',
  validateBody(adminController.reviewRestaurantSchema),
  adminController.reviewRestaurant
);
router.get('/users', adminController.listUsers);
router.get('/bookings', adminController.listBookings);

export default router;
