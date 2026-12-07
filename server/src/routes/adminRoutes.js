import { Router } from 'express';
import { body, param, query } from 'express-validator';
import {
  getOverview,
  listActivity,
  listUsers,
  setUserStatus,
} from '../controllers/adminController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

// Every route here needs a logged-in administrator.
router.use(requireAuth, requireAdmin);

router.get('/overview', getOverview);

router.get(
  '/users',
  [query('status').optional({ values: 'falsy' }).isIn(['active', 'suspended']).withMessage('Invalid status.')],
  validate,
  listUsers
);

router.put(
  '/users/:id/status',
  [
    param('id').isInt({ min: 1 }).withMessage('Invalid user id.').toInt(),
    body('status').isIn(['active', 'suspended']).withMessage('Status must be active or suspended.'),
  ],
  validate,
  setUserStatus
);

router.get('/activity', listActivity);

export default router;