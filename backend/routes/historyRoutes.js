import { Router } from 'express';
import {
  clearHistory,
  deleteHistoryItem,
  listHistory,
} from '../controllers/historyController.js';
import { requireAuth, requireDatabase } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireDatabase, requireAuth);

router.get('/', listHistory);
router.delete('/', clearHistory);
router.delete('/:id', deleteHistoryItem);

export default router;
