import Icon from '../common/Icon';
import NotificationBell from './NotificationBell';

export default function Topbar({
  user,
  refreshKey,
  searchTerm,
  onSearchChange,
  onMenuClick,
  onLogout,
}) {
  const initials = user
    ? user.fullName
        .split(' ')
        .map((part) => part[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : '';
//
  return (
    <header className="topbar">
      <button
        type="button"
        className="icon-button menu-button"
        onClick={onMenuClick}
        aria-label="Open menu"
      >
        <Icon name="menu" />
      </button>

      <div className="brand">
        <img
        className="brand-mark"
        src="/spendsmart-icon.png"
        alt="SpendSmart"
        />
        <span className="brand-name">SpendSmart</span>
      </div>

      <label className="search">
        <Icon name="search" size={18} />
        <input
          type="search"
          placeholder="Search transactions"
          value={searchTerm}
          onChange={(event) => onSearchChange(event.target.value)}
          aria-label="Search transactions"
        />
      </label>

      <div className="topbar-actions">
        <NotificationBell refreshKey={refreshKey} />

        {user && (
          <div className="profile">
            <span className="avatar">{initials}</span>
            <span className="profile-text">
              <span className="profile-name">{user.fullName}</span>
              <span className="profile-role is-capitalized">{user.role}</span>
            </span>
          </div>
        )}

        <button type="button" className="logout-button" onClick={onLogout}>
          Log out
        </button>
      </div>
    </header>
  );
}