import { useEffect, useRef, useMemo, useState, useCallback } from 'react';
import {
  Bell,
  Zap,
  Activity,
  Users,
  MessageSquare,
  ChevronDown,
  Building2,
  User,
  FlaskConical,
  ArrowRight,
  Cpu,
  Eye,
  CheckCircle2,
  Target,
  CheckCheck,
  AlertCircle,
  Loader2,
  Info,
  X,
} from 'lucide-react';
import NotificationBell from './NotificationBell.jsx';
import { api } from './api.js';

const demoIdentities = [
  {
    label: 'Ashish — Nova Talent',
    sublabel: 'Tenant t1 · User u1',
    tenantId: 't1',
    userId: 'u1',
    Icon: User,
  },
  {
    label: 'Other User — Nova Talent',
    sublabel: 'Tenant t1 · User u2',
    tenantId: 't1',
    userId: 'u2',
    Icon: User,
  },
  {
    label: 'User — Bright Star Agency',
    sublabel: 'Tenant t2 · User u1',
    tenantId: 't2',
    userId: 'u1',
    Icon: Building2,
  },
];

const PIPELINE_STEPS = [
  { icon: Target,       label: 'Trigger' },
  { icon: Cpu,          label: 'Process' },
  { icon: Bell,         label: 'Notify' },
  { icon: Eye,          label: 'Isolate' },
  { icon: CheckCircle2, label: 'Act' },
];

function Toast({ toast, onClose }) {
  if (!toast) return null;
  const { message, variant } = toast;

  const iconMap = {
    success: <CheckCheck size={16} />,
    error:   <AlertCircle size={16} />,
    info:    <Loader2 size={16} className="spin-icon" />,
  };

  return (
    <div className="toast-zone">
      <div className={`toast ${variant}`}>
        <span className="toast-icon">{iconMap[variant] || <Info size={16} />}</span>
        <span>{message}</span>
        <button
          onClick={onClose}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'inherit', opacity: 0.6, display: 'grid', placeItems: 'center',
            marginLeft: 4, padding: 2, transition: 'opacity 0.2s',
          }}
          onMouseEnter={e => e.currentTarget.style.opacity = 1}
          onMouseLeave={e => e.currentTarget.style.opacity = 0.6}
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}

function useScrollReveal(selector = '.reveal, .reveal-scale, .reveal-left') {
  useEffect(() => {
    const els = document.querySelectorAll(selector);
    if (!els.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [selector]);
}

export default function App() {
  const [selectedIdentity, setSelectedIdentity] = useState(demoIdentities[0]);
  const [toast, setToast]                       = useState(null);
  const [refreshSignal, setRefreshSignal]       = useState(0);
  const [loadingTrigger, setLoadingTrigger]     = useState(null);

  const identity = useMemo(
    () => ({ tenantId: selectedIdentity.tenantId, userId: selectedIdentity.userId }),
    [selectedIdentity],
  );

  const showToast = useCallback((message, variant = 'info') => {
    setToast({ message, variant });
    if (variant !== 'info') {
      setTimeout(() => setToast(null), 4500);
    }
  }, []);

  async function runTrigger(name) {
    if (loadingTrigger) return;
    try {
      setLoadingTrigger(name);
      showToast('Creating notification…', 'info');

      if (name === 'member') {
        await api.inviteMember(identity, {
          memberName: 'Ananya Mehta',
          agencyName: selectedIdentity.tenantId === 't1' ? 'Nova Talent' : 'Bright Star Agency',
        });
      } else if (name === 'reply') {
        await api.creatorReplied(identity, {
          creatorName: 'Kabir Singh',
          ownerUserId: selectedIdentity.userId,
          campaignName: 'July Brand Outreach',
        });
      }

      showToast('Notification fired! Open the bell to verify.', 'success');
      setRefreshSignal(v => v + 1);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingTrigger(null);
    }
  }

  const { Icon: SelectedIcon } = selectedIdentity;

  useScrollReveal();

  return (
    <main className="page">

      <nav className="topbar">
        <div className="brand">
          <div className="brand-logo">
            <Zap size={20} strokeWidth={2.5} />
          </div>
          <div className="brand-text">
            <span className="brand-eyebrow">AI-native CRM</span>
            <h1>NotifyFlow</h1>
          </div>
        </div>

        <div className="topbar-right">
          <div className="status-pill">
            <span className="status-dot" />
            Live
          </div>
          <NotificationBell identity={identity} refreshSignal={refreshSignal} />
        </div>
      </nav>

      <section className="hero-card reveal">
        <div className="hero-copy">
          <div className="hero-badge">
            <Activity size={12} />
            Full-stack pipeline demo
          </div>

          <h2>
            Event happens →{' '}
            <span className="gradient-text">right user sees it</span>
          </h2>

          <p className="hero-desc">
            This demo uses trusted <code>X-Tenant-Id</code> and{' '}
            <code>X-User-Id</code> headers to simulate multi-tenant auth.
            Switch identities below to verify each tenant and user only ever
            sees their own notifications — full isolation guaranteed.
          </p>

          <div className="pipeline">
            {PIPELINE_STEPS.map(({ icon: StepIcon, label }, i) => (
              <span key={label} style={{ display: 'contents' }}>
                <div className="pipeline-step">
                  <div className="pipeline-step-icon">
                    <StepIcon size={16} strokeWidth={1.75} />
                  </div>
                  <span className="pipeline-step-label">{label}</span>
                </div>
                {i < PIPELINE_STEPS.length - 1 && (
                  <div className="pipeline-arrow">
                    <ArrowRight size={14} strokeWidth={1.75} />
                  </div>
                )}
              </span>
            ))}
          </div>
        </div>

        <div className="identity-card">
          <div className="identity-card-header">
            <div className="id-avatar">
              <SelectedIcon size={18} strokeWidth={1.75} />
            </div>
            <div>
              <p className="id-avatar-name">{selectedIdentity.label}</p>
              <p className="id-avatar-sub">{selectedIdentity.sublabel}</p>
            </div>
          </div>

          <label className="identity-label" htmlFor="identity-select">
            <User size={12} />
            Switch viewer
          </label>

          <div className="select-wrapper">
            <select
              id="identity-select"
              className="identity-select"
              value={`${selectedIdentity.tenantId}:${selectedIdentity.userId}`}
              onChange={e => {
                const next = demoIdentities.find(
                  item => `${item.tenantId}:${item.userId}` === e.target.value,
                );
                setSelectedIdentity(next);
                setToast(null);
              }}
            >
              {demoIdentities.map(item => (
                <option key={item.label} value={`${item.tenantId}:${item.userId}`}>
                  {item.label}
                </option>
              ))}
            </select>
            <ChevronDown size={14} className="select-caret" />
          </div>

          <div className="identity-badges">
            <div className="id-badge">
              <div className="id-badge-icon">
                <Building2 size={13} strokeWidth={1.75} />
              </div>
              <div>
                <p className="id-badge-label">Tenant</p>
                <p className="id-badge-value">{identity.tenantId}</p>
              </div>
            </div>
            <div className="id-badge">
              <div className="id-badge-icon">
                <User size={13} strokeWidth={1.75} />
              </div>
              <div>
                <p className="id-badge-label">User</p>
                <p className="id-badge-value">{identity.userId}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="section-header reveal">
        <div className="section-header-left">
          <h2>Event Triggers</h2>
          <p>
            <FlaskConical size={13} />
            Fire events to test the notification pipeline end-to-end
          </p>
        </div>
        <span className="section-tag">
          <FlaskConical size={11} />
          Demo Mode
        </span>
      </div>

      <div className="trigger-grid reveal-group">

        <article className="trigger-card reveal-scale">
          <div>
            <div className="trigger-card-icon indigo">
              <Users size={22} strokeWidth={1.75} />
            </div>
            <p className="trigger-eyebrow">
              <Users size={10} />
              Tenant-wide trigger
            </p>
            <h3>New Team Member Invited</h3>
            <p>
              Creates a notification with <code>userId: null</code>, making it
              visible to <strong style={{ color: 'var(--text-primary)', fontWeight: 700 }}>everyone</strong> inside
              the current tenant — regardless of who is viewing.
            </p>
            <div className="trigger-meta">
              <span className="meta-tag accent">
                <Building2 size={10} />
                scope: tenant
              </span>
              <span className="meta-tag">userId: null</span>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => runTrigger('member')}
            disabled={!!loadingTrigger}
          >
            {loadingTrigger === 'member' ? (
              <><Loader2 size={15} className="spin-icon" /> Firing…</>
            ) : (
              <><Users size={15} /> Run member invite</>
            )}
          </button>
        </article>

        <article className="trigger-card variant-cyan reveal-scale">
          <div>
            <div className="trigger-card-icon cyan">
              <MessageSquare size={22} strokeWidth={1.75} />
            </div>
            <p className="trigger-eyebrow">
              <User size={10} />
              User-specific trigger
            </p>
            <h3>Creator Replied</h3>
            <p>
              Creates a notification addressed{' '}
              <strong style={{ color: 'var(--text-primary)', fontWeight: 700 }}>only to the current user</strong>{' '}
              inside the current tenant. Other users in the same tenant won't see it.
            </p>
            <div className="trigger-meta">
              <span className="meta-tag cyan">
                <User size={10} />
                scope: user
              </span>
              <span className="meta-tag">isolated</span>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-cyan"
            onClick={() => runTrigger('reply')}
            disabled={!!loadingTrigger}
          >
            {loadingTrigger === 'reply' ? (
              <><Loader2 size={15} className="spin-icon" /> Firing…</>
            ) : (
              <><MessageSquare size={15} /> Run creator reply</>
            )}
          </button>
        </article>
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </main>
  );
}
