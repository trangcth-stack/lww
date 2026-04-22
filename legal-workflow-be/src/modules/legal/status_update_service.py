"""StatusUpdateService — status validation and blocker detection for LF410."""

import json
from uuid import uuid4
from typing import Optional, Tuple
from datetime import datetime, timedelta

from src.modules.tsi.model import TSI, TSIStatus
from src.modules.tsi.repository import tsi_repository
from src.modules.tsev.model import TSEV, TSEVEventType
from src.modules.tsev.repository import tsev_repository


# --- Forbidden lazy status texts (merged: AP §5.2 + implementation) ---
# AP §5.2 original: dang lam, doi ket qua, in progress, tbd, todo
# Implementation additions: đang xử lý, đang làm, ok, done, xong, no update, etc.
FORBIDDEN_TEXTS = {
    # AP §5.2 spec items (ASCII versions)
    "dang lam",
    "doi ket qua",
    "in progress",
    "tbd",
    "todo",
    # Implementation items (Vietnamese + common lazy text)
    "đang xử lý",
    "đang làm",
    "ok",
    "done",
    "xong",
    "no update",
    "không có gì",
    "bình thường",
    "vẫn vậy",
    "chưa có gì mới",
}


class StatusUpdateService:
    """
    Validates status updates and detects blockers for TSI tasks.

    Rules:
    - Status text must be >= 10 characters
    - Status text cannot be in FORBIDDEN_TEXTS (case-insensitive)
    - Blockers reported > N days old are marked as stale
    """

    def validate_status_text(self, text: str) -> Tuple[bool, Optional[str]]:
        """
        Validate a status update text.

        Args:
            text: Status text to validate

        Returns:
            (is_valid, error_message) tuple. If valid, error_message is None.
        """
        if not text or not isinstance(text, str):
            return (False, "Status text must be a non-empty string")

        # Check minimum length
        if len(text.strip()) < 10:
            return (False, "Status text must be at least 10 characters")

        # Check forbidden texts
        text_lower = text.lower().strip()
        if text_lower in FORBIDDEN_TEXTS:
            return (False, f"Status text cannot be lazy or generic. '{text}' is not allowed.")

        return (True, None)

    def create_status_update(
        self,
        tsi_id: str,
        text: str,
        emp_id: str,
        blocker: Optional[str] = None,
    ) -> TSEV:
        """
        Create a STATUS_UPDATE event with validated text.

        Args:
            tsi_id: TSI ID
            text: Status update text
            emp_id: Employee ID who updated
            blocker: Optional blocker description

        Returns:
            Created TSEV event

        Raises:
            ValueError: If status text is invalid or TSI not found
        """
        # Validate status text
        is_valid, error = self.validate_status_text(text)
        if not is_valid:
            raise ValueError(f"Invalid status text: {error}")

        # Verify TSI exists
        tsi = tsi_repository.get_by_id(tsi_id)
        if not tsi:
            raise ValueError(f"TSI {tsi_id} not found")

        # Create STATUS_UPDATE event
        event_data = {
            "text": text.strip(),
            "blocker": blocker,
        }
        tsev = TSEV(
            tsev_id=f"TSEV-{uuid4().hex[:8]}",
            tsi_id=tsi_id,
            event_type=TSEVEventType.STATUS_UPDATE,
            emp_id=emp_id,
            event_data=json.dumps(event_data),
        )
        tsev_repository.create(tsev)

        return tsev

    def report_blocker(
        self,
        tsi_id: str,
        description: str,
        emp_id: str,
    ) -> TSEV:
        """
        Report a blocker on a task.

        Args:
            tsi_id: TSI ID
            description: Blocker description
            emp_id: Employee ID who reported

        Returns:
            Created TSEV BLOCKER_REPORTED event

        Raises:
            ValueError: If TSI not found
        """
        # Verify TSI exists
        tsi = tsi_repository.get_by_id(tsi_id)
        if not tsi:
            raise ValueError(f"TSI {tsi_id} not found")

        # Create BLOCKER_REPORTED event
        event_data = {
            "description": description.strip() if description else "",
            "reported_at": datetime.utcnow().isoformat(),
        }
        tsev = TSEV(
            tsev_id=f"TSEV-{uuid4().hex[:8]}",
            tsi_id=tsi_id,
            event_type=TSEVEventType.BLOCKER_REPORTED,
            emp_id=emp_id,
            event_data=json.dumps(event_data),
        )
        tsev_repository.create(tsev)

        return tsev

    def detect_stale_blockers(self, days_threshold: int = 2) -> list[dict]:
        """
        Find all IN_PROGRESS TSIs with blockers older than threshold days.

        Args:
            days_threshold: Number of days to consider a blocker stale (default 2)

        Returns:
            List of dicts: {tsi_id, tsi_title, assigned_to, blocker_age_days, blocker_description}
        """
        # Get all IN_PROGRESS tasks
        all_tsis = tsi_repository.get_all()
        in_progress = [tsi for tsi in all_tsis if tsi.status == TSIStatus.IN_PROGRESS]

        stale_list = []
        threshold_datetime = datetime.utcnow() - timedelta(days=days_threshold)

        for tsi in in_progress:
            # Get all BLOCKER_REPORTED events for this TSI
            events = tsev_repository.get_by_tsi(tsi.tsi_id)
            blocker_events = [
                e for e in events
                if e.event_type == TSEVEventType.BLOCKER_REPORTED
            ]

            if not blocker_events:
                continue

            # Get the latest blocker event
            latest_blocker = max(blocker_events, key=lambda e: e.created_at)

            # Check if stale
            if latest_blocker.created_at < threshold_datetime:
                # Parse event_data to get description
                blocker_desc = ""
                if latest_blocker.event_data:
                    try:
                        data = json.loads(latest_blocker.event_data)
                        blocker_desc = data.get("description", "")
                    except json.JSONDecodeError:
                        blocker_desc = ""

                # Calculate age
                age = datetime.utcnow() - latest_blocker.created_at
                age_days = age.days

                stale_list.append({
                    "tsi_id": tsi.tsi_id,
                    "tsi_title": tsi.title,
                    "assigned_to": tsi.assigned_to,
                    "blocker_age_days": age_days,
                    "blocker_description": blocker_desc,
                    "reported_at": latest_blocker.created_at.isoformat(),
                })

        return stale_list

    def get_latest_status_update(self, tsi_id: str) -> Optional[TSEV]:
        """
        Get the most recent STATUS_UPDATE event for a TSI.

        Args:
            tsi_id: TSI ID

        Returns:
            Latest TSEV with event_type=STATUS_UPDATE, or None
        """
        events = tsev_repository.get_by_tsi(tsi_id)
        status_updates = [
            e for e in events
            if e.event_type == TSEVEventType.STATUS_UPDATE
        ]

        if not status_updates:
            return None

        return max(status_updates, key=lambda e: e.created_at)

    def get_blocker_history(self, tsi_id: str) -> list[dict]:
        """
        Get all blocker reports for a TSI in chronological order.

        Args:
            tsi_id: TSI ID

        Returns:
            List of dicts: {tsev_id, reported_by, description, reported_at}
        """
        events = tsev_repository.get_by_tsi(tsi_id)
        blocker_events = [
            e for e in events
            if e.event_type == TSEVEventType.BLOCKER_REPORTED
        ]

        # Sort by creation time ascending
        blocker_events.sort(key=lambda e: e.created_at)

        result = []
        for event in blocker_events:
            desc = ""
            if event.event_data:
                try:
                    data = json.loads(event.event_data)
                    desc = data.get("description", "")
                except json.JSONDecodeError:
                    desc = ""

            result.append({
                "tsev_id": event.tsev_id,
                "reported_by": event.emp_id,
                "description": desc,
                "reported_at": event.created_at.isoformat(),
            })

        return result


# Singleton instance
status_update_service = StatusUpdateService()
