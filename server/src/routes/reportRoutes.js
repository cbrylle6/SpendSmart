import { Router } from 'express';
import { query } from 'express-validator';
import { getReport } from '../controllers/reportController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const dateOptions = { format: 'YYYY-MM-DD', strictMode: true };

router.get(
  '/',
  requireAuth,
  [
    query('from').isDate(dateOptions).withMessage('Enter a valid start date.'),
    query('to').isDate(dateOptions).withMessage('Enter a valid end date.'),
    query('group').isIn(['day', 'week', 'month']).withMessage('Choose daily, weekly or monthly.'),
  ],
  validate,
  getReport
);

export default router;