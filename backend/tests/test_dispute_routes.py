from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from mongomock_motor import AsyncMongoMockClient

from app import main


NPI = "1234567890"
TOKEN = "test-audit-token"
PAYMENT_DATE = datetime(2025, 7, 24, tzinfo=UTC)


@pytest.fixture
def dispute_client(dispute_db):
    db = dispute_db

    async def test_db():
        yield db

    main.app.dependency_overrides[main.get_db] = test_db
    try:
        with TestClient(main.app) as client:
            async def seed():
                await db[main.AuditToken.Settings.name].insert_one({
                    "token": main._resolve_token_hash(TOKEN), "npi": NPI,
                    "expires_at": datetime.now(UTC) + timedelta(days=1),
                    "pipeline_state": "opened",
                })
                await db[main.CmsPayment.Settings.name].insert_many([
                    {
                        "raw_cms_record_id": record_id,
                        "payment_date": PAYMENT_DATE,
                        "recipient_npi": npi,
                        "manufacturer_id": manufacturer_id,
                        "manufacturer_name": name,
                        "payment_type": "Food and Beverage",
                        "amount_usd": amount,
                        "product_name": None,
                        "is_reviewed": reviewed,
                        "mismatch_score": None,
                    }
                    for record_id, manufacturer_id, name, amount, npi, reviewed in [
                        ("cms-a", "m-a", "Manufacturer A", 10, NPI, False),
                        ("cms-b", "m-b", "Manufacturer B", 20, NPI, False),
                        ("other-npi", "m-a", "Manufacturer A", 30, "1111111111", False),
                        ("missing-manufacturer", None, "Manufacturer A", 40, NPI, False),
                        ("reviewed", "m-a", "Manufacturer A", 50, NPI, True),
                    ]
                ])

            client.portal.call(seed)
            yield client
    finally:
        del main.app.dependency_overrides[main.get_db]


@pytest.fixture
def dispute_db():
    return AsyncMongoMockClient(tz_aware=True).disputes


def draft_request(*record_ids):
    return {
        "audit_token": TOKEN,
        "npi": NPI,
        "manufacturer_id": "m-a",
        "payment_records": [
            {"raw_cms_record_id": record_id, "payment_date": PAYMENT_DATE.date().isoformat()}
            for record_id in record_ids
        ],
    }


def post_draft(client, *record_ids):
    return client.post("/api/dispute/generate", json=draft_request(*record_ids))


def test_dispute_draft_contains_only_selected_respondent(dispute_client):
    response = post_draft(dispute_client, "cms-a")

    assert response.status_code == 201
    notice = response.json()
    assert notice["manufacturer_id"] == "m-a"
    assert notice["manufacturer_name"] == "Manufacturer A"
    assert [payment["id"] for payment in notice["disputed_payments"]] == ["cms-a"]
    assert notice["total_disputed_amount"] == 10


@pytest.mark.parametrize("record_id", ["cms-b", "other-npi", "missing-manufacturer", "reviewed", "unknown"])
def test_dispute_draft_rejects_ineligible_records(dispute_client, record_id):
    response = post_draft(dispute_client, "cms-a", record_id)

    assert response.status_code == 422
    assert response.json()["detail"] == (
        "Every selected payment must be unreviewed and belong to the requested respondent and NPI."
    )


def test_dispute_draft_requires_respondent_and_records(dispute_client):
    assert post_draft(dispute_client).status_code == 422
    payload = draft_request("cms-a")
    del payload["manufacturer_id"]
    assert dispute_client.post("/api/dispute/generate", json=payload).status_code == 422
    payload["manufacturer_id"] = " "
    assert dispute_client.post("/api/dispute/generate", json=payload).status_code == 422


def test_dispute_draft_matches_cms_record_date(dispute_client):
    payload = draft_request("cms-a")
    payload["payment_records"][0]["payment_date"] = "2025-07-23"
    assert dispute_client.post("/api/dispute/generate", json=payload).status_code == 422


def test_dispute_draft_checks_token_npi(dispute_client):
    payload = draft_request("other-npi") | {"npi": "1111111111"}
    assert dispute_client.post("/api/dispute/generate", json=payload).status_code == 403


def test_audit_card_exposes_manufacturer_ids_without_guessing_missing_ids(dispute_client):
    response = dispute_client.get(f"/api/audit/{TOKEN}")

    assert response.status_code == 200
    by_id = {payment["id"]: payment["manufacturer_id"] for payment in response.json()["physician"]["payments"]}
    assert by_id == {"cms-a": "m-a", "cms-b": "m-b", "missing-manufacturer": None, "reviewed": "m-a"}
