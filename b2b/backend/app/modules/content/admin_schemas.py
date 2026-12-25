"""DTOs cho 12 Admin Content operations và lỗi có cấu trúc theo A0 §8.3–8.5."""

from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

KindLiteral = Literal[
    "brand", "company", "product", "category", "article", "recipe", "ecatalogue", "solution"
]
RevisionStatusLiteral = Literal["baseline", "draft", "submitted", "approved", "rejected"]
DeliveryStatusLiteral = Literal["pending", "delivered", "failed"]


class StrictInput(BaseModel):
    model_config = ConfigDict(extra="forbid")


class CreateRevisionIn(StrictInput):
    expected_version: int | None = Field(None, ge=0)
    note: str | None = Field(None, max_length=500)
    base_version: int | None = Field(default=None, ge=1, le=9007199254740991)
    data: dict[str, Any]


class UpdateRevisionIn(StrictInput):
    expected_hash: str = Field(pattern=r"^[0-9a-f]{64}$")
    data: dict[str, Any]


class SubmitRevisionIn(StrictInput):
    data_hash: str = Field(pattern=r"^[0-9a-f]{64}$")


class ReviewRevisionIn(StrictInput):
    decision: Literal["approve", "reject"]
    data_hash: str = Field(pattern=r"^[0-9a-f]{64}$")
    note: str | None = Field(default=None, max_length=1000)

    @model_validator(mode="after")
    def _reject_requires_note(self) -> "ReviewRevisionIn":
        if self.decision == "reject" and (self.note is None or not self.note.strip()):
            raise ValueError("reject decision requires a non-empty note")
        return self


class PublishContentIn(StrictInput):
    action: Literal["publish", "republish", "rollback"] = "publish"
    revision_id: UUID
    expected_version: int | None = Field(default=None, ge=0, le=9007199254740991)

    @model_validator(mode="after")
    def _republish_requires_version(self) -> "PublishContentIn":
        if self.action == "republish" and self.expected_version is None:
            raise ValueError("republish requires expected_version")
        return self


class UnpublishContentIn(StrictInput):
    expected_version: int = Field(ge=1, le=9007199254740991)
    reason: str = Field(default="Admin unpublish", min_length=1, max_length=500)

    @model_validator(mode="after")
    def _non_blank_reason(self) -> "UnpublishContentIn":
        if not self.reason.strip():
            raise ValueError("reason must not be blank")
        return self


class RestoreRevisionIn(StrictInput):
    revision_id: UUID
    expected_version: int = Field(ge=1, le=9007199254740991)


class EventStateOut(BaseModel):
    event_id: UUID
    status: DeliveryStatusLiteral
    attempts: int
    published_at: datetime | None
    last_error: str | None


class AdminSummaryOut(BaseModel):
    entity_type: KindLiteral
    entity_key: str
    slug: str | None
    published: bool
    effective_visible: bool
    version: int | None
    open_draft_count: int
    submitted_count: int
    title_or_name: str
    updated_at: datetime
    last_event_status: DeliveryStatusLiteral | None


class AdminEntryPageOut(BaseModel):
    items: list[AdminSummaryOut]
    total: int


class AdminEntryOut(AdminSummaryOut):
    live: dict[str, Any] | None
    current_revision_id: UUID | None
    last_event: EventStateOut | None


class RevisionSummaryOut(BaseModel):
    id: UUID
    entity_type: KindLiteral
    entity_key: str
    revision_no: int
    base_version: int | None
    restored_from: UUID | None
    status: RevisionStatusLiteral
    schema_version: Literal[1] = 1
    data_hash: str
    created_by: UUID | None
    updated_by: UUID | None
    created_at: datetime
    updated_at: datetime
    submitted_at: datetime | None
    reviewed_by: UUID | None
    reviewed_at: datetime | None
    review_note: str | None


class RevisionOut(RevisionSummaryOut):
    data: dict[str, Any]


class RevisionPageOut(BaseModel):
    items: list[RevisionSummaryOut]
    next_before: int | None


class PublishResultOut(BaseModel):
    entity_type: KindLiteral
    entity_key: str
    slug: str
    revision_id: UUID
    version: int
    published: bool
    action: Literal["publish", "unpublish", "republish"]
    occurred_at: datetime
    event_id: UUID
    propagation_status: Literal["pending"] = "pending"
