import { Router } from 'express';
import { body } from 'express-validator';
import {
  changePassword,
  login,
  me,
  register,
  updateProfile,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const fullNameRule = () =>
  body('fullName')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be 2 to 100 characters.');

const emailRule = () =>
  body('email').trim().toLowerCase().isEmail().withMessage('Enter a valid email address.');

// Used for register and for the new password in "change password".
const strongPasswordRule = (field) =>
  body(field)
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters.')
    .matches(/[A-Za-z]/)
    .withMessage('Password must include at least one letter.')
    .matches(/\d/)
    .withMessage('Password must include at least one number.');

router.post('/register', [fullNameRule(), emailRule(), strongPasswordRule('password')], validate, register);

router.post(
  '/login',
  [emailRule(), body('password').notEmpty().withMessage('Enter your password.')],
  validate,
  login
);

router.get('/me', requireAuth, me);

router.put('/profile', requireAuth, [fullNameRule(), emailRule()], validate, updateProfile);

router.put(
  '/password',
  requireAuth,
  [
    body('currentPassword').notEmpty().withMessage('Enter your current password.'),
    strongPasswordRule('newPassword'),
  ],
  validate,
  changePassword
);

export default router;