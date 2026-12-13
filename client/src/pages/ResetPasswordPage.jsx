import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthLayout from '../components/auth/AuthLayout';
import FormField from '../components/auth/FormField';
import { resetPasswordRequest } from '../services/authService';
import { validatePassword } from '../utils/validators';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    const nextErrors = {
      password: validatePassword(password),
      confirmPassword: confirmPassword === password ? '' : 'Passwords do not match.',
    };
    setErrors(nextErrors);
    if (nextErrors.password || nextErrors.confirmPassword) return;

    setServerError('');
    setSubmitting(true);
    try {
      const data = await resetPasswordRequest(token, password);
      navigate('/login', { replace: true, state: { notice: data.message } });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Pick a password you have not used before."
      footer={
        <>
          <Link to="/login">Back to log in</Link>
        </>
      }
    >
      {!token ? (
        <div className="alert alert-error" role="alert">
          This reset link is not valid. <Link to="/forgot-password">Request a new one</Link>.
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          {serverError && (
            <div className="alert alert-error" role="alert">
              {serverError} <Link to="/forgot-password">Request a new link</Link>
            </div>
          )}

          <FormField
            id="password"
            label="New password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            hint="At least 8 characters, with a letter and a number."
            autoComplete="new-password"
          />
          <FormField
            id="confirmPassword"
            label="Confirm new password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={errors.confirmPassword}
            autoComplete="new-password"
          />

          <button type="submit" className="button-primary" disabled={submitting}>
            {submitting ? 'Saving...' : 'Reset password'}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}