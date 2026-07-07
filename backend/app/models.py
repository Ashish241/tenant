from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class Notification(BaseModel):
    id: str
    tenant_id: str = Field(alias="tenantId")
    user_id: Optional[str] = Field(default=None, alias="userId")
    type: str
    title: str
    body: str
    read: bool
    created_at: str = Field(alias="createdAt")
    read_at: Optional[str] = Field(default=None, alias="readAt")

    model_config = ConfigDict(populate_by_name=True)


class CreateNotificationRequest(BaseModel):
    # tenantId intentionally comes from trusted request identity headers for this challenge.
    user_id: Optional[str] = Field(default=None, alias="userId")
    type: str
    title: str
    body: str

    model_config = ConfigDict(populate_by_name=True)


class NotificationListResponse(BaseModel):
    data: list[Notification]
    page: int
    limit: int
    total: int
    has_more: bool = Field(alias="hasMore")

    model_config = ConfigDict(populate_by_name=True)


class UnreadCountResponse(BaseModel):
    count: int


class MarkAllReadResponse(BaseModel):
    updated: int


class MemberInvitedTriggerRequest(BaseModel):
    member_name: str = Field(default="Alex Morgan", alias="memberName")
    agency_name: str = Field(default="Nova Talent", alias="agencyName")

    model_config = ConfigDict(populate_by_name=True)


class CreatorRepliedTriggerRequest(BaseModel):
    creator_name: str = Field(default="Riya Kapoor", alias="creatorName")
    owner_user_id: Optional[str] = Field(default=None, alias="ownerUserId")
    campaign_name: str = Field(default="Summer Drop Campaign", alias="campaignName")

    model_config = ConfigDict(populate_by_name=True)


class TriggerResponse(BaseModel):
    event: str
    notification: Notification
