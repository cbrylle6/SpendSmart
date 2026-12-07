import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createBudget,
  deleteBudget,
  getBudget,
  listBudgets,
  updateBudget,
} from '../controllers/budgetController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);

const idRule = param('id').isInt({ min: 1 }).withMessage('Invalid budget id.').toInt();

const budgetRules = [
  // null or missing means "all spending"
  body('categoryId').optional({ values: 'null' }).isInt({ min: 1 }).withMessage('Choose a valid category.').toInt(),
  body('period').isIn(['weekly', 'monthly']).withMessage('Choose weekly or monthly.'),
  body('amountLimit')
    .isFloat({ gt: 0, max: 99999999.99 })
    .withMessage('The limit must be greater than zero.')
    .toFloat(),
  body('alertThreshold')
    .isInt({ min: 1, max: 100 })
    .withMessage('The warning level must be between 1 and 100.')
    .toInt(),
];

router.get('/', listBudgets);
router.get('/:id', [idRule], validate, getBudget);
router.post('/', budgetRules, validate, createBudget);
router.put('/:id', [idRule, ...budgetRules], validate, updateBudget);
router.delete('/:id', [idRule], validate, deleteBudget);

export default router;