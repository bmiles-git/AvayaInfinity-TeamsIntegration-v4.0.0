import base64
import json
import os
import urllib.request
from typing import Any

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.database import Base, engine, get_db
from app.models import AgentBook, PrivateNote, SharedContact

Base.metadata.create_all(bind=engine)

TENANT_ID = os.getenv("TENANT_ID", "").strip()
if not TENANT_ID:
    raise RuntimeError("TENANT_ID must be set in the environment")

GRAPH_ME = "https://graph.microsoft.com/v1.0/me?$select=id,userPrincipalName"

app = FastAPI(title="Avaya Infinity Directory Store", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "PUT", "OPTIONS"],
    allow_headers=["authorization", "content-type"],
)


@app.on_event("startup")
def startup() -> None:
    Base.metadata.create_all(bind=engine)


@app.get("/health")
def health() -> dict[str, bool]:
    return {"ok": True}


def tenant_of(token: str) -> str:
    try:
        part = token.split(".")[1]
        padded = part + "=" * (-len(part) % 4)
        payload = json.loads(base64.urlsafe_b64decode(padded))
        return str(payload.get("tid") or "")
    except Exception:
        return ""


def agent_from(authorization: str | None) -> tuple[str, str] | None:
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    token = authorization.split(" ", 1)[1].strip()
    if not token:
        return None
    tid = tenant_of(token)
    if tid and tid != TENANT_ID:
        return None
    request = urllib.request.Request(GRAPH_ME, headers={"Authorization": "Bearer " + token})
    try:
        with urllib.request.urlopen(request, timeout=8) as response:
            me = json.loads(response.read().decode("utf-8"))
    except Exception:
        return None
    agent_id = str(me.get("id") or "")
    if not agent_id:
        return None
    return agent_id, str(me.get("userPrincipalName") or "")


def phones_of(value: Any) -> list[str]:
    if not isinstance(value, list):
        return []
    return [str(item).strip() for item in value if str(item).strip()][:20]


def note_of(value: Any) -> str:
    return str(value or "")[:4000]


def read_store(db: Session, agent_id: str, upn: str) -> dict[str, Any]:
    shared: dict[str, dict[str, Any]] = {}
    for row in db.query(SharedContact).order_by(SharedContact.contact_id).limit(5000):
        try:
            phones = json.loads(row.phones or "[]")
        except json.JSONDecodeError:
            phones = []
        shared[row.contact_id] = {"phones": phones_of(phones), "note": row.note or ""}
    private = {
        row.contact_id: row.note or ""
        for row in db.query(PrivateNote).filter(PrivateNote.agent_id == agent_id)
    }
    book_row = db.get(AgentBook, agent_id)
    book = None
    if book_row and book_row.book:
        try:
            book = json.loads(book_row.book)
        except json.JSONDecodeError:
            book = None
    return {"agentId": agent_id, "upn": upn, "shared": shared, "privateNotes": private, "book": book}


def write_store(db: Session, agent_id: str, body: dict[str, Any]) -> JSONResponse:
    if len(json.dumps(body)) > 500000:
        return JSONResponse({"error": "That change is too large to store."}, status_code=413)
    if isinstance(body.get("book"), dict):
        row = db.get(AgentBook, agent_id)
        if row is None:
            row = AgentBook(agent_id=agent_id, book=json.dumps(body["book"]))
            db.add(row)
        else:
            row.book = json.dumps(body["book"])
    contact_id = str(body.get("contactId") or "").strip()
    if not contact_id:
        db.commit()
        return JSONResponse({"ok": True})
    if len(contact_id) > 128:
        return JSONResponse({"error": "That contact id is not valid."}, status_code=400)
    has_phones = "phones" in body
    has_public = "publicNote" in body
    has_private = "privateNote" in body
    if has_phones or has_public:
        shared = db.get(SharedContact, contact_id)
        if shared is None:
            shared = SharedContact(contact_id=contact_id, phones="[]", note="", updated_by=agent_id)
            db.add(shared)
        if has_phones:
            shared.phones = json.dumps(phones_of(body.get("phones")))
        if has_public:
            shared.note = note_of(body.get("publicNote"))
        shared.updated_by = agent_id
    if has_private:
        private = (
            db.query(PrivateNote)
            .filter(PrivateNote.agent_id == agent_id, PrivateNote.contact_id == contact_id)
            .one_or_none()
        )
        if private is None:
            private = PrivateNote(agent_id=agent_id, contact_id=contact_id, note=note_of(body.get("privateNote")))
            db.add(private)
        else:
            private.note = note_of(body.get("privateNote"))
    db.commit()
    return JSONResponse({"ok": True})


@app.api_route("/api/directory", methods=["GET", "PUT", "OPTIONS"])
async def directory(request: Request, db: Session = Depends(get_db)) -> JSONResponse:
    if request.method == "OPTIONS":
        return JSONResponse({"ok": True}, status_code=204)
    agent = agent_from(request.headers.get("authorization"))
    if agent is None:
        return JSONResponse({"error": "Sign in to the directory before using the store."}, status_code=401)
    agent_id, upn = agent
    if request.method == "GET":
        return JSONResponse(read_store(db, agent_id, upn))
    try:
        body = await request.json()
    except Exception:
        return JSONResponse({"error": "The store could not read that change."}, status_code=400)
    if not isinstance(body, dict):
        return JSONResponse({"error": "The store could not read that change."}, status_code=400)
    return write_store(db, agent_id, body)
