import { Router } from 'express';
import { getMe, login, register } from '../controllers/authController.js';
import { requireAuth, requireDatabase } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireDatabase);

router.post('/register', register);
router.post('/login', login);
router.get('/me', requireAuth, getMe);

export default router;
