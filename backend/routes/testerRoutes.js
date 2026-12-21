import { Router } from 'express';
import { executeTesterRequest } from '../controllers/testerController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/execute', optionalAuth, executeTesterRequest);

export default router;
