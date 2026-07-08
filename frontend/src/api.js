const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

function identityHeaders(identity) {
  return {
    'Content-Type': 'application/json',
    'X-Tenant-Id': identity.tenantId,
    'X-User-Id': identity.userId,
  };
}

async function request(path, { method = 'GET', identity, body } = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: identityHeaders(identity),
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.error || `Request failed with ${response.status}`);
  }

  return data;
}

export const api = {
  listNotifications(identity) {
    return request('/notifications?limit=10', { identity });
  },

  unreadCount(identity) {
    return request('/notifications/unread-count', { identity });
  },

  markRead(identity, notificationId) {
    return request(`/notifications/${notificationId}/read`, {
      method: 'PATCH',
      identity,
    });
  },

  markAllRead(identity) {
    return request('/notifications/read-all', {
      method: 'PATCH',
      identity,
    });
  },

  inviteMember(identity, payload) {
    return request('/demo/member-invited', {
      method: 'POST',
      identity,
      body: payload,
    });
  },

  creatorReplied(identity, payload) {
    return request('/demo/creator-replied', {
      method: 'POST',
      identity,
      body: payload,
    });
  },
};
