import { Router } from 'express';
import * as restaurantController from '../controllers/restaurantController.js';
import { authenticate, authorize, optionalAuthenticate } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

// Owner routes first so they don't collide with /:slug
router.get('/owner/mine', authenticate, authorize('owner', 'admin'), restaurantController.listMine);

router.get('/', restaurantController.listPublic);
router.post(
  '/',
  authenticate,
  authorize('owner', 'admin'),
  validateBody(restaurantController.createRestaurantSchema),
  restaurantController.create
);
router.patch(
  '/:id',
  authenticate,
  authorize('owner', 'admin'),
  validateBody(restaurantController.updateRestaurantSchema),
  restaurantController.update
);

router.get('/:slug', optionalAuthenticate, restaurantController.getBySlug);
router.get('/:slug/availability', optionalAuthenticate, restaurantController.getAvailability);

export default router;
