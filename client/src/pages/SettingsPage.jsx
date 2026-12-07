import { useEffect, useState } from 'react';
import FormField from '../components/auth/FormField';
import { useAuth } from '../context/AuthContext';
import {
  changePasswordRequest,
  fetchCurrentUser,
  updateProfileRequest,
} from '../services/authService';
import { validateEmail, validateFullName, validatePassword } from '../utils/validators';

export default function SettingsPage() {
  const { updateUser } = useAuth();

  const [account, setAccount] = useState(null); // role and join date
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Profile form
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [profileErrors, setProfileErrors] = useState({});
  const [profileError, setProfileError] = useState('');
  const [profileMessage, setProfileMessage] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordError, setPasswordError] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetchCurrentUser()
      .then((data) => {
        if (cancelled) return;
        setAccount(data.user);
        setFullName(data.user.fullName);
        setEmail(data.user.email);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleProfileSubmit(event) {
    event.preventDefault();
    setProfileMessage('');
    setProfileError('');

    const nextErrors = {
      fullName: validateFullName(fullName),
      email: validateEmail(email),
    };
    setProfileErrors(nextErrors);
    if (nextErrors.fullName || nextErrors.email) return;

    setSavingProfile(true);
    try {
      const data = await updateProfileRequest(fullName.trim(), email.trim());
      updateUser({ fullName: data.user.fullName, email: data.user.email });
      setFullName(data.user.fullName);
      setEmail(data.user.email);
      setProfileMessage('Profile updated.');
    } catch (err) {
      setProfileError(err.message);
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    setPasswordMessage('');
    setPasswordError('');

    const nextErrors = {
      currentPassword: currentPassword ? '' : 'Enter your current password.',
      newPassword: validatePassword(newPassword),
      confirmPassword: confirmPassword === newPassword ? '' : 'Passwords do not match.',
    };
    setPasswordErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setSavingPassword(true);
    try {
      await changePasswordRequest(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMessage('Password changed.');
    } catch (err) {
      setPasswordError(err.message);
    } finally {
      setSavingPassword(false);
    }
  }

  if (loading) {
    return <p className="page-message">Loading settings...</p>;
  }
  if (loadError) {
    return <p className="page-message is-error">{loadError}</p>;
  }

  const joined = new Date(account.createdAt).toLocaleDateString('en-PH', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <>
      <div className="page-title">
        <h1>Settings</h1>
        <p>Manage your account details and password.</p>
      </div>

      <div className="settings-stack">
        <section className="form-card">
          <h2>Profile</h2>
          <dl className="account-meta">
            <div>
              <dt>Role</dt>
              <dd className="is-capitalized">{account.role}</dd>
            </div>
            <div>
              <dt>Member since</dt>
              <dd>{joined}</dd>
            </div>
          </dl>

          <form onSubmit={handleProfileSubmit} noValidate>
            {profileMessage && (
              <div className="alert alert-success" role="status">
                {profileMessage}
              </div>
            )}
            {profileError && (
              <div className="alert alert-error" role="alert">
                {profileError}
              </div>
            )}

            <FormField
              id="settings-fullName"
              label="Full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              error={profileErrors.fullName}
              autoComplete="name"
            />
            <FormField
              id="settings-email"
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={profileErrors.email}
              autoComplete="email"
            />

            <button type="submit" className="button-primary" disabled={savingProfile}>
              {savingProfile ? 'Saving...' : 'Save profile'}
            </button>
          </form>
        </section>

        <section className="form-card">
          <h2>Change password</h2>
          <p className="form-card-intro">Use at least 8 characters, with a letter and a number.</p>

          <form onSubmit={handlePasswordSubmit} noValidate>
            {passwordMessage && (
              <div className="alert alert-success" role="status">
                {passwordMessage}
              </div>
            )}
            {passwordError && (
              <div className="alert alert-error" role="alert">
                {passwordError}
              </div>
            )}

            <FormField
              id="currentPassword"
              label="Current password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              error={passwordErrors.currentPassword}
              autoComplete="current-password"
            />
            <FormField
              id="newPassword"
              label="New password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              error={passwordErrors.newPassword}
              autoComplete="new-password"
            />
            <FormField
              id="confirmNewPassword"
              label="Confirm new password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={passwordErrors.confirmPassword}
              autoComplete="new-password"
            />

            <button type="submit" className="button-primary" disabled={savingPassword}>
              {savingPassword ? 'Changing...' : 'Change password'}
            </button>
          </form>
        </section>
      </div>
    </>
  );
}