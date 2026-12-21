import { Router } from 'express';
import {
  createProject,
  deleteProject,
  getProjectById,
  listProjects,
  updateProject,
} from '../controllers/projectController.js';
import { requireAuth, requireDatabase } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireDatabase, requireAuth);

router.get('/', listProjects);
router.post('/', createProject);
router.get('/:id', getProjectById);
router.put('/:id', updateProject);
router.patch('/:id', updateProject);
router.delete('/:id', deleteProject);

export default router;
