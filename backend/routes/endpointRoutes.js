import { Router } from 'express';
import {
  checkEndpointNow,
  createEndpoint,
  deleteEndpoint,
  listEndpoints,
  toggleEndpoint,
  updateEndpoint,
} from '../controllers/endpointController.js';
import { requireAuth, requireDatabase } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireDatabase, requireAuth);

router.get('/', listEndpoints);
router.post('/', createEndpoint);
router.put('/:id', updateEndpoint);
router.patch('/:id', updateEndpoint);
router.patch('/:id/toggle', toggleEndpoint);
router.delete('/:id', deleteEndpoint);
router.post('/:id/check', checkEndpointNow);

export default router;
