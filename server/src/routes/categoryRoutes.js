import { Router } from 'express';
import { categorySummary, listCategories } from '../controllers/categoryController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, listCategories);
router.get('/summary', requireAuth, categorySummary);

export default router;