import { Router } from 'express';
import { body, param, query } from 'express-validator';
import {
  createExpense,
  deleteExpense,
  getExpense,
  listExpenses,
  updateExpense,
} from '../controllers/expenseController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

// Every expense route needs a logged-in user.
router.use(requireAuth);

const dateOptions = { format: 'YYYY-MM-DD', strictMode: true };
const idRule = param('id').isInt({ min: 1 }).withMessage('Invalid expense id.').toInt();

const expenseRules = [
  body('description')
    .trim()
    .isLength({ min: 2, max: 255 })
    .withMessage('Description must be 2 to 255 characters.'),
  body('amount')
    .isFloat({ gt: 0, max: 99999999.99 })
    .withMessage('Amount must be greater than zero.')
    .toFloat(),
  body('categoryId').isInt({ min: 1 }).withMessage('Choose a category.').toInt(),
  body('expenseDate').isDate(dateOptions).withMessage('Enter a valid date.'),
];

router.get(
  '/',
  [
    query('categoryId').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('Invalid category.'),
    query('from').optional({ values: 'falsy' }).isDate(dateOptions).withMessage('Invalid "from" date.'),
    query('to').optional({ values: 'falsy' }).isDate(dateOptions).withMessage('Invalid "to" date.'),
  ],
  validate,
  listExpenses
);

router.get('/:id', [idRule], validate, getExpense);

router.post(
  '/',
  [
    ...expenseRules,
    // Optional: sent by the AI feature (built in a later step).
    body('aiPredictedCategoryId').optional({ values: 'null' }).isInt({ min: 1 }).toInt(),
    body('aiConfidence').optional({ values: 'null' }).isFloat({ min: 0, max: 1 }).toFloat(),
  ],
  validate,
  createExpense
);

router.put('/:id', [idRule, ...expenseRules], validate, updateExpense);

router.delete('/:id', [idRule], validate, deleteExpense);

export default router;