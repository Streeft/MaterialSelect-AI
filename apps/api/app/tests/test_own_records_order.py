"""Own records come newest first in "Meus registros" (D-299)."""

from __future__ import annotations

from fastapi.testclient import TestClient


def test_own_records_come_newest_first(client: TestClient) -> None:
    class_id = client.get("/api/classes").json()[0]["id"]
    for name in ("Aço fictício da ordem", "Zinco fictício da ordem"):
        made = client.post(
            "/api/materials", json={"name": name, "class_id": class_id, "is_own_record": True}
        )
        assert made.status_code == 201, made.text
    own = client.get("/api/my-records").json()["own_records"]
    names = [record["name"] for record in own if record["name"].endswith("fictício da ordem")]
    assert names == ["Zinco fictício da ordem", "Aço fictício da ordem"]
