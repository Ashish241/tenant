from fastapi.testclient import TestClient

from backend.app.main import create_app
from backend.app.store import JsonNotificationStore


def make_client() -> TestClient:
    return TestClient(create_app(store=JsonNotificationStore(":memory:")))


def headers(tenant_id="t1", user_id="u1"):
    return {"X-Tenant-Id": tenant_id, "X-User-Id": user_id}


def ids(response_json):
    return [item["id"] for item in response_json["data"]]


def test_t1_u1_sees_only_own_tenant_and_visible_user_notifications():
    client = make_client()

    response = client.get("/notifications", headers=headers("t1", "u1"))

    assert response.status_code == 200
    assert ids(response.json()) == ["n2", "n1", "n3"]
    assert "n4" not in ids(response.json())


def test_unread_count_is_tenant_and_user_scoped():
    client = make_client()

    t1_u1 = client.get("/notifications/unread-count", headers=headers("t1", "u1"))
    t1_u2 = client.get("/notifications/unread-count", headers=headers("t1", "u2"))
    t2_u1 = client.get("/notifications/unread-count", headers=headers("t2", "u1"))

    assert t1_u1.json() == {"count": 2}
    assert t1_u2.json() == {"count": 1}
    assert t2_u1.json() == {"count": 1}


def test_t1_cannot_mark_t2_notification_read_even_by_guessing_id():
    client = make_client()

    response = client.patch("/notifications/n4/read", headers=headers("t1", "u1"))

    assert response.status_code == 404
    assert response.json()["detail"] == "Notification not found"

    t2_response = client.get("/notifications", headers=headers("t2", "u1"))
    t2_n4 = next(item for item in t2_response.json()["data"] if item["id"] == "n4")
    assert t2_n4["read"] is False
    assert t2_n4["readAt"] is None


def test_same_tenant_user_cannot_see_other_user_specific_notification():
    client = make_client()

    response = client.get("/notifications", headers=headers("t1", "u2"))

    assert response.status_code == 200
    assert ids(response.json()) == ["n1"]


def test_read_all_updates_only_visible_notifications():
    client = make_client()

    response = client.patch("/notifications/read-all", headers=headers("t1", "u2"))

    assert response.status_code == 200
    assert response.json() == {"updated": 1}

    t1_u1_response = client.get("/notifications", headers=headers("t1", "u1"))
    t1_u1_by_id = {item["id"]: item for item in t1_u1_response.json()["data"]}
    assert t1_u1_by_id["n1"]["read"] is True
    assert t1_u1_by_id["n2"]["read"] is False

    t2_response = client.get("/notifications", headers=headers("t2", "u1"))
    t2_n4 = t2_response.json()["data"][0]
    assert t2_n4["id"] == "n4"
    assert t2_n4["read"] is False


def test_demo_triggers_create_reusable_notifications():
    client = make_client()

    member_response = client.post(
        "/demo/member-invited",
        headers=headers("t1", "u1"),
        json={"memberName": "Ananya Mehta", "agencyName": "Nova Talent"},
    )
    reply_response = client.post(
        "/demo/creator-replied",
        headers=headers("t1", "u1"),
        json={"creatorName": "Kabir Singh", "ownerUserId": "u1", "campaignName": "July Brand Outreach"},
    )

    assert member_response.status_code == 201
    assert member_response.json()["notification"]["userId"] is None
    assert reply_response.status_code == 201
    assert reply_response.json()["notification"]["userId"] == "u1"

    list_response = client.get("/notifications", headers=headers("t1", "u1"))
    returned_types = [item["type"] for item in list_response.json()["data"]]
    assert returned_types.count("member_invited") >= 2
    assert returned_types.count("new_reply") >= 2
