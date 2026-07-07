from __future__ import annotations

import copy
import json
import os
from pathlib import Path
from threading import RLock
from typing import Any

from .seed import SEED_NOTIFICATIONS


class JsonNotificationStore:
    def __init__(self, file_path: str | Path = ":memory:"):
        self.file_path = Path(file_path) if file_path != ":memory:" else None
        self._lock = RLock()
        self.notifications: list[dict[str, Any]] = []
        self.load()

    def load(self) -> None:
        with self._lock:
            if self.file_path is None:
                self.notifications = copy.deepcopy(SEED_NOTIFICATIONS)
                return

            self.file_path.parent.mkdir(parents=True, exist_ok=True)

            if not self.file_path.exists():
                self.notifications = copy.deepcopy(SEED_NOTIFICATIONS)
                self.persist()
                return

            raw = self.file_path.read_text(encoding="utf-8").strip()
            self.notifications = json.loads(raw) if raw else copy.deepcopy(SEED_NOTIFICATIONS)

            existing_ids = {item["id"] for item in self.notifications}
            changed = False
            for notification in SEED_NOTIFICATIONS:
                if notification["id"] not in existing_ids:
                    self.notifications.append(copy.deepcopy(notification))
                    changed = True

            if changed:
                self.persist()

    def persist(self) -> None:
        if self.file_path is None:
            return

        tmp_path = self.file_path.with_suffix(self.file_path.suffix + ".tmp")
        tmp_path.write_text(json.dumps(self.notifications, indent=2), encoding="utf-8")
        tmp_path.replace(self.file_path)

    def insert(self, notification: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            if any(item["id"] == notification["id"] for item in self.notifications):
                raise ValueError(f"Notification with id {notification['id']} already exists")

            self.notifications.append(copy.deepcopy(notification))
            self.persist()
            return copy.deepcopy(notification)

    def list_visible(self, tenant_id: str, user_id: str, page: int = 1, limit: int = 20) -> dict[str, Any]:
        normalized_page = max(int(page or 1), 1)
        normalized_limit = min(max(int(limit or 20), 1), 100)
        offset = (normalized_page - 1) * normalized_limit

        with self._lock:
            visible = [
                item
                for item in self.notifications
                if item["tenantId"] == tenant_id and (item["userId"] is None or item["userId"] == user_id)
            ]

            visible.sort(key=lambda item: (item["read"], -_iso_sort_value(item["createdAt"])))
            sliced = visible[offset : offset + normalized_limit]

            return {
                "data": copy.deepcopy(sliced),
                "page": normalized_page,
                "limit": normalized_limit,
                "total": len(visible),
                "hasMore": offset + normalized_limit < len(visible),
            }

    def unread_count(self, tenant_id: str, user_id: str) -> int:
        with self._lock:
            return sum(
                1
                for item in self.notifications
                if item["tenantId"] == tenant_id
                and (item["userId"] is None or item["userId"] == user_id)
                and item["read"] is False
            )

    def mark_read(self, tenant_id: str, user_id: str, notification_id: str, read_at: str) -> dict[str, Any] | None:
        with self._lock:
            for item in self.notifications:
                if (
                    item["id"] == notification_id
                    and item["tenantId"] == tenant_id
                    and (item["userId"] is None or item["userId"] == user_id)
                ):
                    item["read"] = True
                    item["readAt"] = item["readAt"] or read_at
                    self.persist()
                    return copy.deepcopy(item)

            return None

    def mark_all_visible_read(self, tenant_id: str, user_id: str, read_at: str) -> dict[str, int]:
        updated = 0

        with self._lock:
            for item in self.notifications:
                visible = item["tenantId"] == tenant_id and (item["userId"] is None or item["userId"] == user_id)

                if visible and item["read"] is False:
                    item["read"] = True
                    item["readAt"] = item["readAt"] or read_at
                    updated += 1

            self.persist()
            return {"updated": updated}


def create_store() -> JsonNotificationStore:
    default_path = Path(__file__).resolve().parents[1] / "data" / "notifications.json"
    return JsonNotificationStore(os.getenv("NOTIFICATION_DB_PATH", str(default_path)))


def _iso_sort_value(value: str) -> float:
    # ISO strings in this challenge use UTC Z; lexical sorting would also work.
    # This numeric conversion keeps intent obvious and safe for minor ISO variations.
    from datetime import datetime

    return datetime.fromisoformat(value.replace("Z", "+00:00")).timestamp()
