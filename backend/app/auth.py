from dataclasses import dataclass

from fastapi import Header, HTTPException, status


@dataclass(frozen=True)
class RequestIdentity:
    tenant_id: str
    user_id: str


async def get_identity(
    x_tenant_id: str | None = Header(default=None, alias="X-Tenant-Id"),
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
) -> RequestIdentity:
    """Challenge auth convention.

    The exercise asks us to trust X-Tenant-Id and X-User-Id headers. In a real CRM,
    this dependency would validate a JWT/session and derive tenant_id/user_id from
    trusted claims instead of accepting browser-controlled headers.
    """
    if not x_tenant_id or not x_user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="X-Tenant-Id and X-User-Id headers are required",
        )

    return RequestIdentity(tenant_id=x_tenant_id, user_id=x_user_id)
