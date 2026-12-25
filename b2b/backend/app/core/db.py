from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_settings


class Base(DeclarativeBase):
    pass


url = get_settings().database_url
options = (
    dict(
        pool_size=5,
        max_overflow=5,
        pool_timeout=3,
        connect_args={
            "connect_timeout": 4,
            "options": "-c statement_timeout=8000 -c lock_timeout=3000",
        },
    )
    if url.startswith("postgresql")
    else {}
)
engine = create_engine(url, pool_pre_ping=True, hide_parameters=True, **options)
SessionLocal = sessionmaker(engine, expire_on_commit=False)


def get_db() -> Iterator[Session]:
    with SessionLocal() as session:
        yield session
