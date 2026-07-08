import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

function relativeTime(isoDate) {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const seconds = Math.max(Math.floor(diffMs / 1000), 0);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

export default function NotificationBell({ identity, refreshSignal = 0 }) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    if (!identity.tenantId || !identity.userId) return;

    try {
      setLoading(true);
      setError('');
      const [listResult, countResult] = await Promise.all([
        api.listNotifications(identity),
        api.unreadCount(identity),
      ]);

      setNotifications(listResult.data);
      setUnreadCount(countResult.count);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [identity]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications, refreshSignal]);

  useEffect(() => {
    const intervalId = window.setInterval(loadNotifications, 20000);
    return () => window.clearInterval(intervalId);
  }, [loadNotifications]);

  async function handleMarkRead(notificationId) {
    await api.markRead(identity, notificationId);
    await loadNotifications();
  }

  async function handleMarkAllRead() {
    await api.markAllRead(identity);
    await loadNotifications();
  }

  return (
    <div className="notification-shell">
      <button className="bell-button" type="button" onClick={() => setOpen((value) => !value)}>
        <span className="bell-icon" aria-hidden="true">🔔</span>
        {unreadCount > 0 && <span className="badge">{unreadCount}</span>}
      </button>

      {open && (
        <section className="notification-panel" aria-label="Notifications">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Notifications</p>
              <h2>What happened while you were away</h2>
            </div>
            <button className="ghost-button" type="button" onClick={handleMarkAllRead} disabled={unreadCount === 0}>
              Mark all read
            </button>
          </div>

          {loading && <p className="muted">Loading notifications...</p>}
          {error && <p className="error">{error}</p>}

          <div className="notification-list">
            {!loading && notifications.length === 0 && (
              <p className="empty-state">No notifications for this user.</p>
            )}

            {notifications.map((notification) => (
              <article
                className={`notification-item ${notification.read ? 'read' : 'unread'}`}
                key={notification.id}
              >
                <div className="item-main">
                  <div className="item-title-row">
                    {!notification.read && <span className="unread-dot" aria-label="Unread" />}
                    <h3>{notification.title}</h3>
                    <span className="time">{relativeTime(notification.createdAt)}</span>
                  </div>
                  <p>{notification.body}</p>
                  <span className="type-pill">{notification.type}</span>
                </div>

                {!notification.read && (
                  <button
                    className="small-button"
                    type="button"
                    onClick={() => handleMarkRead(notification.id)}
                  >
                    Mark read
                  </button>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
