from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware

from .auth import RequestIdentity, get_identity
from .models import (
    CreateNotificationRequest,
    CreatorRepliedTriggerRequest,
    MarkAllReadResponse,
    MemberInvitedTriggerRequest,
    Notification,
    NotificationListResponse,
    TriggerResponse,
    UnreadCountResponse,
)
from .service import NotificationService
from .store import JsonNotificationStore, create_store


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Seed data is loaded by the store on startup.
    app.state.store = create_store()
    app.state.notification_service = NotificationService(app.state.store)
    yield


def create_app(store: JsonNotificationStore | None = None) -> FastAPI:
    app = FastAPI(
        title="Tenant-aware Notification API",
        version="1.0.0",
        description="FastAPI backend for the full-stack notification-system challenge.",
        lifespan=None if store else lifespan,
    )

    if store is not None:
        app.state.store = store
        app.state.notification_service = NotificationService(store)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    def get_notification_service() -> NotificationService:
        return app.state.notification_service

    @app.get("/health")
    async def health():
        return {"ok": True, "service": "notification-api", "framework": "fastapi"}

    @app.post("/notifications", response_model=Notification, status_code=status.HTTP_201_CREATED)
    async def create_notification(
        payload: CreateNotificationRequest,
        identity: RequestIdentity = Depends(get_identity),
        service: NotificationService = Depends(get_notification_service),
    ):
        try:
            return service.create(
                tenant_id=identity.tenant_id,
                user_id=payload.user_id,
                notification_type=payload.type,
                title=payload.title,
                body=payload.body,
            )
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    @app.get("/notifications", response_model=NotificationListResponse)
    async def list_notifications(
        page: int = Query(default=1, ge=1),
        limit: int = Query(default=20, ge=1, le=100),
        identity: RequestIdentity = Depends(get_identity),
        service: NotificationService = Depends(get_notification_service),
    ):
        return service.list_visible(
            tenant_id=identity.tenant_id,
            user_id=identity.user_id,
            page=page,
            limit=limit,
        )

    @app.get("/notifications/unread-count", response_model=UnreadCountResponse)
    async def unread_count(
        identity: RequestIdentity = Depends(get_identity),
        service: NotificationService = Depends(get_notification_service),
    ):
        return {"count": service.unread_count(tenant_id=identity.tenant_id, user_id=identity.user_id)}

    @app.patch("/notifications/read-all", response_model=MarkAllReadResponse)
    async def mark_all_read(
        identity: RequestIdentity = Depends(get_identity),
        service: NotificationService = Depends(get_notification_service),
    ):
        return service.mark_all_visible_read(tenant_id=identity.tenant_id, user_id=identity.user_id)

    @app.patch("/notifications/{notification_id}/read", response_model=Notification)
    async def mark_read(
        notification_id: str,
        identity: RequestIdentity = Depends(get_identity),
        service: NotificationService = Depends(get_notification_service),
    ):
        notification = service.mark_read(
            tenant_id=identity.tenant_id,
            user_id=identity.user_id,
            notification_id=notification_id,
        )
        if notification is None:
            # Prevent id guessing across tenants/users by returning the same response as a missing record.
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found")
        return notification

    @app.post("/demo/member-invited", response_model=TriggerResponse, status_code=status.HTTP_201_CREATED)
    async def trigger_member_invited(
        payload: MemberInvitedTriggerRequest,
        identity: RequestIdentity = Depends(get_identity),
        service: NotificationService = Depends(get_notification_service),
    ):
        notification = service.create(
            tenant_id=identity.tenant_id,
            user_id=None,
            notification_type="member_invited",
            title="New team member",
            body=f"{payload.member_name} joined {payload.agency_name}",
        )
        return {"event": "member_invited", "notification": notification}

    @app.post("/demo/creator-replied", response_model=TriggerResponse, status_code=status.HTTP_201_CREATED)
    async def trigger_creator_replied(
        payload: CreatorRepliedTriggerRequest,
        identity: RequestIdentity = Depends(get_identity),
        service: NotificationService = Depends(get_notification_service),
    ):
        owner_user_id = payload.owner_user_id or identity.user_id
        notification = service.create(
            tenant_id=identity.tenant_id,
            user_id=owner_user_id,
            notification_type="new_reply",
            title="Creator replied",
            body=f"{payload.creator_name} replied to your outreach message for {payload.campaign_name}",
        )
        return {"event": "creator_replied", "notification": notification}

    return app


app = create_app()
