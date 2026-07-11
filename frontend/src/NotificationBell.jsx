import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCheck,
  Check,
  Users,
  MessageSquare,
  Clock,
  RotateCcw,
  AlertTriangle,
  Inbox,
  X,
} from 'lucide-react';
import { api } from './api';

function relativeTime(isoDate) {
  const diffMs  = Date.now() - new Date(isoDate).getTime();
  const secs    = Math.max(Math.floor(diffMs / 1000), 0);
  const mins    = Math.floor(secs  / 60);
  const hours   = Math.floor(mins  / 60);
  const days    = Math.floor(hours / 24);
  if (secs  < 60) return 'just now';
  if (mins  < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

function getNotifMeta(type) {
  if (type === 'member_invite') return { Icon: Users,          cls: 'member', chipCls: 'member', label: 'Member invite' };
  if (type === 'creator_reply') return { Icon: MessageSquare,  cls: 'reply',  chipCls: 'reply',  label: 'Creator reply' };
  return                               { Icon: Bell,            cls: 'fallback', chipCls: 'other', label: type };
}

function Skeleton() {
  return (
    <div className="skeleton-list">
      {[1, 2, 3].map(i => (
        <div className="skeleton-row" key={i}>
          <div className="skel-icon skeleton-shimmer" style={{ animationDelay: `${i * 0.12}s` }} />
          <div className="skel-lines">
            <div className="skel-line w-60 skeleton-shimmer" style={{ animationDelay: `${i * 0.12 + 0.05}s` }} />
            <div className="skel-line w-80 skeleton-shimmer" style={{ animationDelay: `${i * 0.12 + 0.1}s` }} />
            <div className="skel-line w-40 skeleton-shimmer" style={{ animationDelay: `${i * 0.12 + 0.15}s` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function NotificationBell({ identity, refreshSignal = 0 }) {
  const [open,          setOpen]          = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount,   setUnreadCount]   = useState(0);
  const [loading,       setLoading]       = useState(false);
  const [error,         setError]         = useState('');
  const [marking,       setMarking]       = useState(null);

  const panelRef = useRef(null);
  const btnRef   = useRef(null);

  const load = useCallback(async () => {
    if (!identity.tenantId || !identity.userId) return;
    try {
      setLoading(true);
      setError('');
      const [list, count] = await Promise.all([
        api.listNotifications(identity),
        api.unreadCount(identity),
      ]);
      setNotifications(list.data);
      setUnreadCount(count.count);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [identity]);

  useEffect(() => { load(); }, [load, refreshSignal]);

  useEffect(() => {
    const id = window.setInterval(load, 20_000);
    return () => window.clearInterval(id);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const handler = e => {
      if (
        panelRef.current && !panelRef.current.contains(e.target) &&
        btnRef.current   && !btnRef.current.contains(e.target)
      ) setOpen(false);
    };
    document.addEventListener('pointerdown', handler);
    return () => document.removeEventListener('pointerdown', handler);
  }, [open]);

  async function markOne(id) {
    setMarking(id);
    try { await api.markRead(identity, id); await load(); }
    finally { setMarking(null); }
  }

  async function markAll() {
    setMarking('all');
    try { await api.markAllRead(identity); await load(); }
    finally { setMarking(null); }
  }

  return (
    <div className="notification-shell">

      <button
        ref={btnRef}
        type="button"
        className={`bell-btn ${open ? 'open' : ''}`}
        aria-label={`Notifications${unreadCount > 0 ? ` · ${unreadCount} unread` : ''}`}
        onClick={() => setOpen(v => !v)}
      >
        <span className="bell-icon-wrap">
          {open
            ? <BellOff size={18} strokeWidth={1.75} />
            : <Bell    size={18} strokeWidth={1.75} />
          }
        </span>
        {unreadCount > 0 && (
          <span className="notif-badge" key={unreadCount}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <section
          ref={panelRef}
          className="notif-panel"
          aria-label="Notifications"
        >

          <div className="panel-head">
            <div className="panel-head-left">
              <div className="panel-head-icon">
                <Bell size={16} strokeWidth={1.75} />
              </div>
              <div>
                <p className="panel-title">
                  Notifications
                  {unreadCount > 0 && (
                    <span className="unread-chip">{unreadCount}</span>
                  )}
                </p>
                <p className="panel-subtitle">
                  {unreadCount > 0
                    ? `${unreadCount} unread message${unreadCount > 1 ? 's' : ''}`
                    : 'All caught up!'
                  }
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              {unreadCount > 0 && (
                <button
                  className="btn btn-ghost btn-sm"
                  type="button"
                  onClick={markAll}
                  disabled={marking === 'all'}
                  title="Mark all as read"
                >
                  {marking === 'all'
                    ? <><Clock size={12} /> Marking…</>
                    : <><CheckCheck size={12} /> Mark all read</>
                  }
                </button>
              )}
              <button
                className="btn btn-ghost btn-sm"
                type="button"
                onClick={() => setOpen(false)}
                style={{ width: 30, height: 30, padding: 0 }}
                aria-label="Close"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {loading && notifications.length === 0 ? (
            <Skeleton />
          ) : error ? (
            <div className="panel-state">
              <div className="panel-state-icon">
                <AlertTriangle size={24} strokeWidth={1.5} />
              </div>
              <h3>Something went wrong</h3>
              <p>{error}</p>
              <button className="btn btn-ghost btn-sm" onClick={load}>
                <RotateCcw size={13} /> Retry
              </button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="panel-state">
              <div className="panel-state-icon">
                <Inbox size={24} strokeWidth={1.5} />
              </div>
              <h3>You're all caught up!</h3>
              <p>
                No notifications yet for this identity.
                <br />
                Fire a trigger below to test the pipeline.
              </p>
            </div>
          ) : (
            <div className="notif-list" role="list">
              {notifications.map(n => {
                const { Icon, cls, chipCls, label } = getNotifMeta(n.type);
                return (
                  <article
                    key={n.id}
                    className={`notif-item ${n.read ? 'read' : 'unread'}`}
                    role="listitem"
                  >
                    <div className={`notif-item-icon ${cls}`}>
                      <Icon size={16} strokeWidth={1.75} />
                    </div>

                    <div className="notif-item-body">
                      <div className="notif-item-title-row">
                        {!n.read && <span className="unread-dot" aria-label="Unread" />}
                        <h3 title={n.title}>{n.title}</h3>
                        <span className="notif-item-time">
                          {relativeTime(n.createdAt)}
                        </span>
                      </div>
                      <p className="notif-item-desc">{n.body}</p>
                      <div className="notif-item-footer">
                        <span className={`type-chip ${chipCls}`}>
                          <Icon size={9} />
                          {label}
                        </span>
                      </div>
                    </div>

                    {!n.read && (
                      <div className="notif-item-action">
                        <button
                          className="btn btn-ghost btn-sm"
                          type="button"
                          onClick={() => markOne(n.id)}
                          disabled={marking === n.id}
                          title="Mark as read"
                          aria-label="Mark as read"
                          style={{ width: 30, height: 30, padding: 0 }}
                        >
                          {marking === n.id
                            ? <Clock size={12} />
                            : <Check size={12} />
                          }
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
