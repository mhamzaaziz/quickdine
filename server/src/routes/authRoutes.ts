import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.post('/register', validateBody(authController.registerSchema), authController.register);
router.post('/login', validateBody(authController.loginSchema), authController.login);
router.get('/me', authenticate, authController.getMe);

export default router;
