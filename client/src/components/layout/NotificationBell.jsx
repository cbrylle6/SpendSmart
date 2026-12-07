import { useEffect, useRef, useState } from 'react';
import Icon from '../common/Icon';
import { fetchNotifications, markAllNotificationsRead } from '../../services/notificationService';

function formatTime(value) {
  return new Date(value).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

// refreshKey changes on every page change, which reloads the list.
export default function NotificationBell({ refreshKey }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const wrapperRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    fetchNotifications()
      .then((data) => {
        if (!cancelled) {
          setItems(data.notifications);
          setUnread(data.unreadCount);
        }
      })
      .catch(() => {
        // Notifications are not critical, so a failed load is ignored.
      });

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  // Close the panel when clicking outside it or pressing Escape.
  useEffect(() => {
    if (!open) return undefined;

    function handleClick(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) setOpen(false);
    }
    function handleKey(event) {
      if (event.key === 'Escape') setOpen(false);
    }

    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  async function handleMarkAll() {
    try {
      await markAllNotificationsRead();
      setItems((current) => current.map((n) => ({ ...n, isRead: true })));
      setUnread(0);
    } catch {
      // Leave the list as it is if the request fails.
    }
  }

  return (
    <div className="bell-wrapper" ref={wrapperRef}>
      <button
        type="button"
        className="icon-button"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <Icon name="bell" />
        {unread > 0 && <span className="badge">{unread}</span>}
      </button>

      {open && (
        <div className="bell-panel" role="dialog" aria-label="Notifications">
          <div className="bell-panel-head">
            <strong>Notifications</strong>
            {unread > 0 && (
              <button type="button" className="link-button" onClick={handleMarkAll}>
                Mark all as read
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <p className="bell-empty">No notifications yet.</p>
          ) : (
            <ul>
              {items.map((item) => (
                <li
                  key={item.id}
                  className={`bell-item type-${item.type} ${item.isRead ? '' : 'is-unread'}`}
                >
                  <p>{item.message}</p>
                  <span>{formatTime(item.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}