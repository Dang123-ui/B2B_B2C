from logging.config import fileConfig

from alembic import context

from app.core.db import Base, engine
from app.modules.identity import models  # noqa: F401 — đăng ký bảng vào Base.metadata

if context.config.config_file_name:
    fileConfig(context.config.config_file_name)


def run_migrations_online() -> None:
    with engine.connect() as connection:
        context.configure(connection=connection, target_metadata=Base.metadata)
        with context.begin_transaction():
            context.run_migrations()


run_migrations_online()
