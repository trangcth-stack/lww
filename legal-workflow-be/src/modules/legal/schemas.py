"""Schemas for LF410 Legal Workflow APIs.

Field names aligned with FE TypeScript types (lf410.ts).
"""

from pydantic import BaseModel, Field
from typing import Optional


class IngestRequest(BaseModel):
    """Schema for POST /api/legal/tsi/ingest — create new task."""
    title: str = Field(..., min_length=1, description="Task title")
    description: Optional[str] = None
    goal: Optional[str] = None
    tst_id: Optional[str] = None  # FE may send; default TST-100 in router
    urgency_level: Optional[str] = Field(None, description="UT1, UT2, or UT3")
    complexity_level: Optional[str] = Field(None, description="L1, L2, L3, or L4")
    legal_type: str = Field(..., description="A_ASSET, E_ENTITY, or L_LABOR")
    request_channel: str = Field(..., description="DISCORD, ZALO, EMAIL, MEETING, IN_PERSON, or AUTO")
    requested_by: Optional[str] = None  # emp_id
    requested_by_external: Optional[str] = None  # External requester name
    due_date: Optional[str] = None  # ISO date string
    drive_link: Optional[str] = None
    country: Optional[str] = None  # ISO country code for ARL matching
    source: Optional[str] = None  # "HUMAN" or "BOT_DISCORD"


class AssignOverrideRequest(BaseModel):
    """Schema for PUT /api/legal/tsi/{tsi_id}/assignment — manual assign.

    Accepts FE AssignmentPayload fields:
    - pic_id, main_supporter_id, urgency_level, complexity_level, due_date, todo_list
    Plus legacy fields: sla_hours, reason
    """
    pic_id: str = Field(..., description="Employee ID to assign")
    main_supporter_id: Optional[str] = None
    urgency_level: Optional[str] = None
    complexity_level: Optional[str] = None
    due_date: Optional[str] = None
    todo_list: Optional[list] = None
    sla_hours: Optional[int] = None
    reason: Optional[str] = None


class StatusUpdateRequest(BaseModel):
    """Schema for POST /api/legal/tsi/{tsi_id}/status-update.

    FE sends: done_description, next_step, blocker
    BE combines done_description + next_step into validated text.
    """
    # FE fields (primary)
    done_description: Optional[str] = None
    next_step: Optional[str] = None
    blocker: Optional[str] = None  # Blocker description if applicable
    # Legacy field (fallback)
    text: Optional[str] = None

    @property
    def resolved_text(self) -> str:
        """Combine FE fields into a single text for validation."""
        if self.text:
            return self.text
        parts = []
        if self.done_description:
            parts.append(self.done_description)
        if self.next_step:
            parts.append(f"Next: {self.next_step}")
        return " | ".join(parts) if parts else ""


class EscalateRequest(BaseModel):
    """Schema for POST /api/legal/tsi/{tsi_id}/escalate.

    FE sends: blocker_description, escalation_target
    BE maps: blocker_description → description, escalation_target → escalate_to
    """
    # FE fields (primary)
    blocker_description: Optional[str] = None
    escalation_target: Optional[str] = None
    # Legacy fields (fallback)
    description: Optional[str] = None
    escalate_to: Optional[str] = None

    @property
    def resolved_description(self) -> str:
        return self.blocker_description or self.description or ""

    @property
    def resolved_escalate_to(self) -> Optional[str]:
        return self.escalation_target or self.escalate_to


class DoneRequest(BaseModel):
    """Schema for POST /api/legal/tsi/{tsi_id}/done.

    FE sends: DoneChecklistPayload with individual boolean checks.
    BE derives checklist_passed from all individual checks.
    """
    # FE fields (primary) — individual checklist items
    output_meets_goal: Optional[bool] = None
    requester_confirmed: Optional[bool] = None
    files_saved_drive: Optional[bool] = None
    drive_link_filled: Optional[bool] = None
    drive_link: Optional[str] = None
    follow_up_tasks_identified: Optional[bool] = None
    follow_up_tasks: Optional[list] = None
    # Legacy fields (fallback)
    checklist_passed: Optional[bool] = None
    completion_notes: Optional[str] = None

    @property
    def resolved_checklist_passed(self) -> bool:
        """Derive checklist_passed from individual checks or use legacy field."""
        if self.checklist_passed is not None:
            return self.checklist_passed
        # If any FE checklist field is present, all required ones must be True
        if self.output_meets_goal is not None:
            return bool(
                self.output_meets_goal
                and self.requester_confirmed
                and self.files_saved_drive
                and self.drive_link_filled
            )
        return True  # default


# --- Phase 3 Schemas ---


class WeeklyDraftRequest(BaseModel):
    """Schema for GET /api/legal/weekly/draft — auto-populate WRP."""

    week_date: Optional[str] = None  # Reference date (YYYY-MM-DD), defaults to today


class WeeklySubmitRequest(BaseModel):
    """Schema for POST /api/legal/weekly/{wrp_id}/submit."""

    notes: Optional[str] = None
    section_e_data: Optional[str] = None  # FE sends section_e_data


class CoordinateRequest(BaseModel):
    """Schema for POST /api/legal/review/coordinate — coordination action.

    FE sends: tsi_ids[], action_type, new_pic_id, new_supporter_id, etc.
    BE accepts both FE format and legacy format.
    """
    # FE fields (primary)
    tsi_ids: Optional[list[str]] = None
    action_type: Optional[str] = None
    new_pic_id: Optional[str] = None
    new_supporter_id: Optional[str] = None
    new_deadline: Optional[str] = None
    extend_reason: Optional[str] = None
    escalation_reason: Optional[str] = None
    # Legacy fields (fallback)
    tsi_id: Optional[str] = None
    action: Optional[str] = None
    params: Optional[dict] = None

    @property
    def resolved_tsi_ids(self) -> list[str]:
        if self.tsi_ids:
            return self.tsi_ids
        if self.tsi_id:
            return [self.tsi_id]
        return []

    @property
    def resolved_action(self) -> str:
        """Map FE action_type to BE action name."""
        action_map = {
            "CHANGE_PIC": "change_pic",
            "ADD_SUPPORTER": "add_supporter",
            "EXTEND_DEADLINE": "extend_deadline",
            "ESCALATE_BOD": "escalate_bod",
        }
        if self.action_type:
            return action_map.get(self.action_type, self.action_type.lower())
        return self.action or ""

    @property
    def resolved_params(self) -> dict:
        if self.params:
            return self.params
        result = {}
        if self.new_pic_id:
            result["pic_id"] = self.new_pic_id
        if self.new_supporter_id:
            result["supporter_id"] = self.new_supporter_id
        if self.new_deadline:
            result["due_date"] = self.new_deadline
        if self.extend_reason:
            result["reason"] = self.extend_reason
        if self.escalation_reason:
            result["reason"] = self.escalation_reason
        return result


class DailyReviewResponse(BaseModel):
    """Response schema for daily review data."""

    date: str
    urgent_tasks: list = []
    approaching_deadline: list = []
    overdue_tasks: list = []
    workload_by_employee: dict = {}
    not_started_tasks: list = []
    stale_blockers: list = []
    summary: dict = {}
