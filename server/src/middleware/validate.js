import { validationResult } from 'express-validator';

// Runs after the validation rules in a route and stops the request if any failed.
export function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const list = errors.array();
    return res.status(400).json({
      message: list[0].msg, // first problem, ready to show to the user
      errors: list.map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
}