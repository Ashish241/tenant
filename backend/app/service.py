from __future__ import annotations

from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

from .store import JsonNotificationStore


class NotificationService:
    def __init__(self, store: JsonNotificationStore):
        self.store = store

    def create(
        self,
        *,
        tenant_id: str,
        notification_type: str,
        title: str,
        body: str,
        user_id: str | None = None,
        notification_id: str | None = None,
        created_at: str | None = None,
    ) -> dict[str, Any]:
        if not tenant_id:
            raise ValueError("tenantId is required")
        if not notification_type:
            raise ValueError("type is required")
        if not title:
            raise ValueError("title is required")
        if not body:
            raise ValueError("body is required")

        notification = {
            "id": notification_id or str(uuid4()),
            "tenantId": tenant_id,
            "userId": user_id or None,
            "type": notification_type,
            "title": title,
            "body": body,
            "read": False,
            "createdAt": created_at or utc_now_iso(),
            "readAt": None,
        }
        return self.store.insert(notification)

    def list_visible(self, *, tenant_id: str, user_id: str, page: int = 1, limit: int = 20) -> dict[str, Any]:
        return self.store.list_visible(tenant_id=tenant_id, user_id=user_id, page=page, limit=limit)

    def unread_count(self, *, tenant_id: str, user_id: str) -> int:
        return self.store.unread_count(tenant_id=tenant_id, user_id=user_id)

    def mark_read(self, *, tenant_id: str, user_id: str, notification_id: str) -> dict[str, Any] | None:
        return self.store.mark_read(
            tenant_id=tenant_id,
            user_id=user_id,
            notification_id=notification_id,
            read_at=utc_now_iso(),
        )

    def mark_all_visible_read(self, *, tenant_id: str, user_id: str) -> dict[str, int]:
        return self.store.mark_all_visible_read(
            tenant_id=tenant_id,
            user_id=user_id,
            read_at=utc_now_iso(),
        )


def utc_now_iso() -> str:
    return datetime.now(UTC).isoformat().replace("+00:00", "Z")
