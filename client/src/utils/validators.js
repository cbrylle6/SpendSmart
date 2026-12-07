// Each function returns an error message, or '' when the value is fine.
// These rules match the ones in server/src/routes/authRoutes.js.

export function validateFullName(value) {
  const name = value.trim();
  if (name.length < 2) return 'Full name must be at least 2 characters.';
  if (name.length > 100) return 'Full name must be 100 characters or fewer.';
  return '';
}

export function validateEmail(value) {
  const email = value.trim();
  if (!email) return 'Enter your email address.';
  if (!/^\S+@\S+\.\S+$/.test(email)) return 'Enter a valid email address.';
  return '';
}

export function validatePassword(value) {
  if (value.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Za-z]/.test(value)) return 'Password must include at least one letter.';
  if (!/\d/.test(value)) return 'Password must include at least one number.';
  return '';
}