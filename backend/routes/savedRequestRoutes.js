import { Router } from 'express';
import {
  createSavedRequest,
  deleteSavedRequest,
  executeSavedRequest,
  getSavedRequestById,
  listSavedRequests,
  updateSavedRequest,
} from '../controllers/savedRequestController.js';
import { requireAuth, requireDatabase } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireDatabase, requireAuth);

router.get('/', listSavedRequests);
router.post('/', createSavedRequest);
router.get('/:id', getSavedRequestById);
router.put('/:id', updateSavedRequest);
router.patch('/:id', updateSavedRequest);
router.delete('/:id', deleteSavedRequest);
router.post('/:id/execute', executeSavedRequest);

export default router;
