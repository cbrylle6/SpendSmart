import { Router } from 'express';
import { body } from 'express-validator';
import { predictCategory } from '../controllers/predictionController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.post(
  '/category',
  requireAuth,
  [
    body('description')
      .trim()
      .isLength({ min: 2, max: 255 })
      .withMessage('Enter a description of 2 to 255 characters.'),
  ],
  validate,
  predictCategory
);

export default router;