import { Router } from 'express';
import {
  getMonitoringStatus,
  listMonitorLogs,
} from '../controllers/monitoringController.js';
import { requireAuth, requireDatabase } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireDatabase, requireAuth);

router.get('/logs', listMonitorLogs);
router.get('/status', getMonitoringStatus);

export default router;
