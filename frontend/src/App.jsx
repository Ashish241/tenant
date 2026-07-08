import { useMemo, useState } from 'react';
import NotificationBell from './NotificationBell.jsx';
import { api } from './api.js';

const demoIdentities = [
  { label: 'Nova Talent / Ashish (t1/u1)', tenantId: 't1', userId: 'u1' },
  { label: 'Nova Talent / Other User (t1/u2)', tenantId: 't1', userId: 'u2' },
  { label: 'Bright Star Agency / User (t2/u1)', tenantId: 't2', userId: 'u1' },
];

export default function App() {
  const [selectedIdentity, setSelectedIdentity] = useState(demoIdentities[0]);
  const [toast, setToast] = useState('');
  const [refreshSignal, setRefreshSignal] = useState(0);

  const identity = useMemo(
    () => ({ tenantId: selectedIdentity.tenantId, userId: selectedIdentity.userId }),
    [selectedIdentity],
  );

  async function runTrigger(triggerName) {
    try {
      setToast('Creating demo notification...');

      if (triggerName === 'member') {
        await api.inviteMember(identity, {
          memberName: 'Ananya Mehta',
          agencyName: selectedIdentity.tenantId === 't1' ? 'Nova Talent' : 'Bright Star Agency',
        });
      }

      if (triggerName === 'reply') {
        await api.creatorReplied(identity, {
          creatorName: 'Kabir Singh',
          ownerUserId: selectedIdentity.userId,
          campaignName: 'July Brand Outreach',
        });
      }

      setToast('Notification created. Open the bell to verify the pipeline.');
      setRefreshSignal((value) => value + 1);
    } catch (error) {
      setToast(error.message);
    }
  }

  return (
    <main className="page">
      <nav className="topbar">
        <div>
          <p className="eyebrow">AI-native CRM</p>
          <h1>Tenant-aware notification center</h1>
        </div>
        <NotificationBell identity={identity} refreshSignal={refreshSignal} />
      </nav>

      <section className="hero-card">
        <div className="hero-copy">
          <p className="eyebrow">Full-stack challenge demo</p>
          <h2>Something happens → notification is created → right user sees it → user acts on it.</h2>
          <p>
            This demo uses trusted <code>X-Tenant-Id</code> and <code>X-User-Id</code> headers to simulate auth.
            Switch users below to verify tenant isolation from the frontend.
          </p>
        </div>

        <div className="identity-card">
          <label htmlFor="identity">Current viewer</label>
          <select
            id="identity"
            value={`${selectedIdentity.tenantId}:${selectedIdentity.userId}`}
            onChange={(event) => {
              const nextIdentity = demoIdentities.find(
                (item) => `${item.tenantId}:${item.userId}` === event.target.value,
              );
              setSelectedIdentity(nextIdentity);
              setToast('');
            }}
          >
            {demoIdentities.map((item) => (
              <option key={item.label} value={`${item.tenantId}:${item.userId}`}>
                {item.label}
              </option>
            ))}
          </select>
          <div className="identity-grid">
            <span>Tenant</span>
            <strong>{identity.tenantId}</strong>
            <span>User</span>
            <strong>{identity.userId}</strong>
          </div>
        </div>
      </section>

      <section className="trigger-grid">
        <article className="trigger-card">
          <div>
            <p className="eyebrow">Tenant-wide trigger</p>
            <h3>New team member invited</h3>
            <p>Creates a notification with <code>userId: null</code>, visible to everyone inside the current tenant.</p>
          </div>
          <button type="button" onClick={() => runTrigger('member')}>Run member invite trigger</button>
        </article>

        <article className="trigger-card">
          <div>
            <p className="eyebrow">User-specific trigger</p>
            <h3>Creator replied</h3>
            <p>Creates a notification addressed only to the current user inside the current tenant.</p>
          </div>
          <button type="button" onClick={() => runTrigger('reply')}>Run creator reply trigger</button>
        </article>
      </section>

      {toast && <p className="toast">{toast}</p>}
    </main>
  );
}
