from datetime import datetime, timezone

from sqlalchemy import String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


def now() -> datetime:
    return datetime.now(timezone.utc)


class SharedContact(Base):
    __tablename__ = "directory_shared"

    contact_id: Mapped[str] = mapped_column(String(128), primary_key=True)
    phones: Mapped[str] = mapped_column(Text, default="[]")
    note: Mapped[str] = mapped_column(Text, default="")
    updated_by: Mapped[str] = mapped_column(String(128), default="")
    updated_at: Mapped[datetime] = mapped_column(default=now, onupdate=now)


class PrivateNote(Base):
    __tablename__ = "directory_private"
    __table_args__ = (UniqueConstraint("agent_id", "contact_id"),)

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    agent_id: Mapped[str] = mapped_column(String(128), index=True)
    contact_id: Mapped[str] = mapped_column(String(128))
    note: Mapped[str] = mapped_column(Text, default="")
    updated_at: Mapped[datetime] = mapped_column(default=now, onupdate=now)


class AgentBook(Base):
    __tablename__ = "directory_agent"

    agent_id: Mapped[str] = mapped_column(String(128), primary_key=True)
    book: Mapped[str] = mapped_column(Text, default="")
    updated_at: Mapped[datetime] = mapped_column(default=now, onupdate=now)
