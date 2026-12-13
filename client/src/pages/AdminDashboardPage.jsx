import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import SummaryCard from '../components/dashboard/SummaryCard';
import { useAuth } from '../context/AuthContext';
import {
  fetchAdminActivity,
  fetchAdminOverview,
  fetchAdminUsers,
  setUserStatus,
} from '../services/adminService';
import { longLabel, shortLabel } from '../utils/reportLabels';

const REFRESH_MS = 30000; // the page reloads its data every 30 seconds

const ACTION_LABELS = {
  LOGIN: 'logged in',
  REGISTER: 'registered a new account',
  EXPENSE_ADDED: 'added an expense',
  EXPENSE_UPDATED: 'edited an expense',
  EXPENSE_DELETED: 'deleted an expense',
  BUDGET_ADDED: 'created a budget',
  BUDGET_UPDATED: 'edited a budget',
  BUDGET_DELETED: 'deleted a budget',
  PROFILE_UPDATED: 'updated their profile',
  PASSWORD_CHANGED: 'changed their password',
  PASSWORD_RESET_REQUESTED: 'requested a password reset',
  PASSWORD_RESET: 'reset their password',
  USER_SUSPENDED: 'suspended an account',
  USER_REACTIVATED: 'reactivated an account',
};

function activityKind(action) {
  if (action === 'LOGIN' || action === 'REGISTER') return 'auth';
  if (action.startsWith('USER_')) return 'admin';
  if (action.startsWith('PASSWORD_') || action === 'PROFILE_UPDATED') return 'account';
  return 'data';
}

function timeAgo(value) {
  const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 45) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(value).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });
}

function formatDateTime(value) {
  if (!value) return 'Never';
  return new Date(value).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function AdminDashboardPage() {
  const { user: me } = useAuth();

  const [overview, setOverview] = useState(null);
  const [activity, setActivity] = useState([]);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState('');
  const [usersKey, setUsersKey] = useState(0); // changing this reloads the users table
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [flash, setFlash] = useState('');
  const [busyId, setBusyId] = useState(null);

  // Cards, chart and activity feed.
  const loadLive = useCallback(async () => {
    try {
      const [overviewData, activityData] = await Promise.all([
        fetchAdminOverview(),
        fetchAdminActivity(),
      ]);
      setOverview(overviewData);
      setActivity(activityData.activity);
      setUpdatedAt(new Date());
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, []);

  // First load, then every 30 seconds while the tab is visible.
  useEffect(() => {
    loadLive().finally(() => setInitialLoading(false));

    const timer = setInterval(() => {
      if (!document.hidden) {
        loadLive();
        setUsersKey((key) => key + 1);
      }
    }, REFRESH_MS);

    return () => clearInterval(timer);
  }, [loadLive]);

  // Users table: reloads when the search, the filter or usersKey changes.
  useEffect(() => {
    let cancelled = false;

    // The short delay avoids a request on every keystroke while typing.
    const timer = setTimeout(() => {
      fetchAdminUsers({ search, status: statusFilter })
        .then((data) => {
          if (!cancelled) {
            setUsers(data.users);
            setUsersError('');
          }
        })
        .catch((err) => {
          if (!cancelled) setUsersError(err.message);
        })
        .finally(() => {
          if (!cancelled) setUsersLoading(false);
        });
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, statusFilter, usersKey]);

  async function handleRefresh() {
    setRefreshing(true);
    await loadLive();
    setUsersKey((key) => key + 1);
    setRefreshing(false);
  }

  async function handleStatusChange(target) {
    const suspending = target.status === 'active';
    const confirmed = window.confirm(
      suspending
        ? `Suspend ${target.fullName}? They will not be able to log in until you reactivate the account.`
        : `Reactivate ${target.fullName}?`
    );
    if (!confirmed) return;

    setBusyId(target.id);
    try {
      const nextStatus = suspending ? 'suspended' : 'active';
      await setUserStatus(target.id, nextStatus);
      setUsers((current) =>
        current.map((u) => (u.id === target.id ? { ...u, status: nextStatus } : u))
      );
      setFlash(suspending ? `${target.fullName} was suspended.` : `${target.fullName} was reactivated.`);
      setError('');
      loadLive();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  if (initialLoading) {
    return <p className="page-message">Loading admin dashboard...</p>;
  }
  if (!overview) {
    return <p className="page-message is-error">{error || 'Could not load the admin dashboard.'}</p>;
  }

  const { stats, activityByDay } = overview;

  return (
    <>
      <div className="page-head-row">
        <div className="page-title">
          <h1>Admin dashboard</h1>
          <p>
            Accounts and system activity.
            {updatedAt &&
              ` Updated ${updatedAt.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })}, refreshes every 30 seconds.`}
          </p>
        </div>
        <button
          type="button"
          className="button-secondary"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {flash && (
        <div className="alert alert-success" role="status">
          <span>{flash}</span>
          <button type="button" onClick={() => setFlash('')} aria-label="Dismiss message">
            ×
          </button>
        </div>
      )}
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="summary-grid">
        <SummaryCard
          title="Total users"
          value={String(stats.totalUsers)}
          icon="users"
          tone="blue"
          note={`${stats.students} students · ${stats.suspended} suspended`}
        />
        <SummaryCard
          title="New this week"
          value={String(stats.newThisWeek)}
          icon="checkCircle"
          tone="green"
          note="Registered in the last 7 days"
        />
        <SummaryCard
          title="Active in 24 hours"
          value={String(stats.activeLast24h)}
          icon="activity"
          tone="amber"
          note="Users who logged in"
        />
        <SummaryCard
          title="Expenses recorded"
          value={String(stats.expensesRecorded)}
          icon="trendingDown"
          tone="red"
          note="Across all students"
        />
      </div>

      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>Activity, last 14 days</h2>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activityByDay} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e8ec" />
                <XAxis
                  dataKey="key"
                  tickFormatter={(key) => shortLabel(key, 'day')}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={16}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  width={36}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                />
                <Tooltip
                  labelFormatter={(key) => longLabel(key, 'day')}
                  formatter={(value) => [value, 'Events']}
                  cursor={{ fill: '#f1f5f9' }}
                />
                <Bar dataKey="total" fill="#16a34a" radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Recent activity</h2>
          </div>
          {activity.length === 0 ? (
            <p className="empty-state">No activity yet.</p>
          ) : (
            <ul className="activity-feed">
              {activity.map((item) => (
                <li key={item.id}>
                  <span className={`activity-dot kind-${activityKind(item.action)}`} />
                  <div>
                    <p>
                      <strong>{item.userName || 'A deleted user'}</strong>{' '}
                      {ACTION_LABELS[item.action] || item.action.toLowerCase()}
                    </p>
                    {item.details && <p className="activity-details">{item.details}</p>}
                    <span>{timeAgo(item.createdAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2>Users</h2>
        </div>

        <div className="filters">
          <div className="form-field">
            <label htmlFor="user-search">Search</label>
            <input
              id="user-search"
              type="search"
              placeholder="Name or email"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="user-status">Status</label>
            <select
              id="user-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>

        {usersError && (
          <div className="alert alert-error" role="alert">
            {usersError}
          </div>
        )}

        {usersLoading ? (
          <p className="empty-state">Loading users...</p>
        ) : users.length === 0 ? (
          <p className="empty-state">No users match your search.</p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th className="align-right">Expenses</th>
                  <th>Joined</th>
                  <th>Last login</th>
                  <th className="align-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td data-label="User">
                      <span className="cell-name">{u.fullName}</span>
                      {u.id === me.id && <span className="you-badge">You</span>}
                      <span className="cell-sub">{u.email}</span>
                    </td>
                    <td data-label="Role">
                      <span className="tag is-capitalized">{u.role}</span>
                    </td>
                    <td data-label="Status">
                      <span className={`status-pill is-${u.status}`}>
                        {u.status === 'active' ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td data-label="Expenses" className="align-right">
                      {u.expenseCount}
                    </td>
                    <td data-label="Joined">{formatDateTime(u.createdAt)}</td>
                    <td data-label="Last login">{formatDateTime(u.lastLoginAt)}</td>
                    <td data-label="Action" className="align-right">
                      {u.role === 'student' && u.id !== me.id ? (
                        <button
                          type="button"
                          className={`button-small ${u.status === 'active' ? 'button-danger' : ''}`}
                          onClick={() => handleStatusChange(u)}
                          disabled={busyId === u.id}
                        >
                          {u.status === 'active' ? 'Suspend' : 'Reactivate'}
                        </button>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}