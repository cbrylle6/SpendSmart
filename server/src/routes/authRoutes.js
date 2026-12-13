import { Router } from 'express';
import { body } from 'express-validator';
import {
  forgotPassword,
  login,
  me,
  register,
  resetPassword,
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

// Used for register and for the new password in "reset password".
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

router.post('/forgot-password', [emailRule()], validate, forgotPassword);

router.post(
  '/reset-password',
  [body('token').isLength({ min: 20 }).withMessage('This reset link is not valid.'), strongPasswordRule('password')],
  validate,
  resetPassword
);

export default router;