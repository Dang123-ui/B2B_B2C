"""Import mọi model để đăng ký vào Base.metadata (Alembic, test)."""

from app.modules.catalog import models as catalog  # noqa: F401
from app.modules.cms import models as cms  # noqa: F401
from app.modules.content import models as content  # noqa: F401
from app.modules.content import revision_models as revisions  # noqa: F401
from app.modules.organizations import models as organizations  # noqa: F401
from app.modules.users import models as users  # noqa: F401
