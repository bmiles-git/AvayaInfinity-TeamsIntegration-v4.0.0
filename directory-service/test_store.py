import json
import os
import tempfile

os.environ["DATA_DIR"] = tempfile.mkdtemp()

from fastapi.testclient import TestClient

from app import main
from app.main import app

client = TestClient(app)


def test_health_and_auth() -> None:
    assert client.get("/health").json() == {"ok": True}
    denied = client.get("/api/directory")
    assert denied.status_code == 401


def test_notes_stay_separated(monkeypatch) -> None:
    def allow(authorization):
        if authorization == "Bearer agent-1":
            return ("agent-1", "a@example.com")
        if authorization == "Bearer agent-2":
            return ("agent-2", "b@example.com")
        return None

    monkeypatch.setattr(main, "agent_from", allow)
    saved = client.put(
        "/api/directory",
        headers={"Authorization": "Bearer agent-1"},
        json={
            "contactId": "contact-1",
            "phones": ["+12547593339"],
            "publicNote": "Front desk",
            "privateNote": "Prefers the extension",
            "book": {"defaultGroupId": "g1", "groups": [{"id": "g1", "name": "Care", "people": []}]},
        },
    )
    assert saved.status_code == 200
    updated = client.put(
        "/api/directory",
        headers={"Authorization": "Bearer agent-1"},
        json={"contactId": "contact-1", "privateNote": "Updated private"},
    )
    assert updated.status_code == 200
    mine = client.get("/api/directory", headers={"Authorization": "Bearer agent-1"}).json()
    theirs = client.get("/api/directory", headers={"Authorization": "Bearer agent-2"}).json()
    assert mine["shared"]["contact-1"]["note"] == "Front desk"
    assert mine["shared"]["contact-1"]["phones"] == ["+12547593339"]
    assert mine["privateNotes"]["contact-1"] == "Updated private"
    assert mine["book"]["groups"][0]["name"] == "Care"
    assert theirs["shared"]["contact-1"]["note"] == "Front desk"
    assert "contact-1" not in theirs["privateNotes"]
    assert theirs["book"] is None
    print(json.dumps({"ok": True}))


if __name__ == "__main__":
    test_health_and_auth()

    class Patch:
        def setattr(self, obj, name, value):
            old = getattr(obj, name)
            setattr(obj, name, value)
            self.old = (obj, name, old)

        def undo(self):
            obj, name, old = self.old
            setattr(obj, name, old)

    patch = Patch()
    test_notes_stay_separated(patch)
    patch.undo()
