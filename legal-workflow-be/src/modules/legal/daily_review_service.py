"""DailyReviewService — manager daily review dashboard aggregation for LF410."""

import json
from uuid import uuid4
from typing import Dict, List, Optional
from datetime import datetime, timedelta

from src.modules.tsi.model import TSI, TSIStatus, UrgencyLevel
from src.modules.tsi.repository import tsi_repository
from src.modules.tsev.model import TSEV, TSEVEventType
from src.modules.tsev.repository import tsev_repository
from src.modules.legal.status_update_service import status_update_service


def _parse_date(date_str: Optional[str]) -> Optional[datetime]:
    """Parse ISO date string (YYYY-MM-DD) to datetime. Returns None if invalid."""
    if not date_str:
        return None
    try:
        return datetime.fromisoformat(date_str)
    except (ValueError, TypeError):
        return None


class DailyReviewService:
    """
    Aggregates data for the Manager daily review dashboard.

    Provides aggregated metrics and per-task information for:
    - Urgent tasks (UT1)
    - Approaching deadlines (next 3 days)
    - Overdue tasks
    - Workload by employee
    - Not started tasks
    - Stale blockers (>2 days old)
    - Summary statistics
    """

    def generate_review(self, reference_date: Optional[str] = None) -> Dict:
        """
        Generate daily review data for manager dashboard.

        Args:
            reference_date: ISO date string (YYYY-MM-DD), defaults to today

        Returns:
            Dict with structure:
            {
                "date": "2026-04-14",
                "urgent_tasks": [...],
                "approaching_deadline": [...],
                "overdue_tasks": [...],
                "workload_by_employee": {...},
                "not_started_tasks": [...],
                "stale_blockers": [...],
                "summary": {
                    "total_active": int,
                    "ut1_count": int,
                    "overdue_count": int,
                    "not_started_count": int,
                }
            }
        """
        # Parse reference date
        if reference_date:
            try:
                ref_dt = datetime.fromisoformat(reference_date)
            except ValueError:
                ref_dt = datetime.utcnow()
        else:
            ref_dt = datetime.utcnow()

        ref_date_str = ref_dt.strftime("%Y-%m-%d")

        # Get all tasks
        all_tsis = tsi_repository.get_all()

        # Filter active tasks (not completed or cancelled)
        active_tsis = [
            tsi for tsi in all_tsis
            if tsi.status not in (TSIStatus.COMPLETED, TSIStatus.CANCELLED)
        ]

        # Build sections
        urgent_tasks = self._get_urgent_tasks(active_tsis)
        approaching_deadline = self._get_approaching_deadline(active_tsis, ref_dt)
        overdue_tasks = self._get_overdue_tasks(active_tsis, ref_dt)
        workload_by_employee = self._get_workload_by_employee(active_tsis)
        not_started_tasks = self._get_not_started_tasks(active_tsis)
        stale_blockers = status_update_service.detect_stale_blockers(days_threshold=2)

        # Summary statistics
        summary = {
            "total_active": len(active_tsis),
            "ut1_count": len(urgent_tasks),
            "overdue_count": len(overdue_tasks),
            "not_started_count": len(not_started_tasks),
        }

        return {
            "date": ref_date_str,
            "urgent_tasks": urgent_tasks,
            "approaching_deadline": approaching_deadline,
            "overdue_tasks": overdue_tasks,
            "workload_by_employee": workload_by_employee,
            "not_started_tasks": not_started_tasks,
            "stale_blockers": stale_blockers,
            "summary": summary,
        }

    def coordinate_action(
        self,
        tsi_id: str,
        action: str,
        params: Dict,
        emp_id: str,
    ) -> Dict:
        """
        Execute a coordination action on a task (change PIC, extend deadline, add supporter).

        Args:
            tsi_id: TSI ID to update
            action: "change_pic" | "extend_deadline" | "add_supporter"
            params: Action parameters
                - change_pic: {"new_pic_id": "emp-123"}
                - extend_deadline: {"new_due_date": "2026-04-20", "reason": "..."}
                - add_supporter: {"supporter_id": "emp-456"}
            emp_id: Employee ID performing the action (coordinator/manager)

        Returns:
            Dict with:
            {
                "success": bool,
                "tsi_id": str,
                "updated_fields": dict,
                "event_tsev_id": str,
                "error": str (if success=False)
            }

        Raises:
            ValueError: If TSI not found or action invalid
        """
        # Fetch TSI
        tsi = tsi_repository.get_by_id(tsi_id)
        if not tsi:
            return {
                "success": False,
                "tsi_id": tsi_id,
                "error": f"TSI {tsi_id} not found",
            }

        try:
            # Validate action
            action_lower = action.lower().strip()
            if action_lower == "change_pic":
                return self._coordinate_change_pic(tsi, params, emp_id)
            elif action_lower == "extend_deadline":
                return self._coordinate_extend_deadline(tsi, params, emp_id)
            elif action_lower == "add_supporter":
                return self._coordinate_add_supporter(tsi, params, emp_id)
            else:
                return {
                    "success": False,
                    "tsi_id": tsi_id,
                    "error": f"Unknown action: {action}. Expected: change_pic, extend_deadline, add_supporter",
                }
        except Exception as e:
            return {
                "success": False,
                "tsi_id": tsi_id,
                "error": str(e),
            }

    def _coordinate_change_pic(self, tsi: TSI, params: Dict, emp_id: str) -> Dict:
        """Change assigned PIC (Primary In Charge) for a task."""
        new_pic_id = params.get("new_pic_id")
        if not new_pic_id:
            return {
                "success": False,
                "tsi_id": tsi.tsi_id,
                "error": "new_pic_id required",
            }

        # Update TSI
        old_pic = tsi.assigned_to
        updated = tsi_repository.update(tsi.tsi_id, {"assigned_to": new_pic_id})
        if not updated:
            return {
                "success": False,
                "tsi_id": tsi.tsi_id,
                "error": "Failed to update TSI",
            }

        # Create COORDINATION_ACTION event
        event_data = {
            "action": "change_pic",
            "old_pic_id": old_pic,
            "new_pic_id": new_pic_id,
            "reason": params.get("reason", ""),
        }
        tsev = TSEV(
            tsev_id=f"TSEV-{uuid4().hex[:8]}",
            tsi_id=tsi.tsi_id,
            event_type=TSEVEventType.COORDINATION_ACTION,
            emp_id=emp_id,
            event_data=json.dumps(event_data),
        )
        tsev_repository.create(tsev)

        return {
            "success": True,
            "tsi_id": tsi.tsi_id,
            "updated_fields": {"assigned_to": new_pic_id},
            "event_tsev_id": tsev.tsev_id,
        }

    def _coordinate_extend_deadline(self, tsi: TSI, params: Dict, emp_id: str) -> Dict:
        """Extend the due date for a task."""
        new_due_date = params.get("new_due_date")
        if not new_due_date:
            return {
                "success": False,
                "tsi_id": tsi.tsi_id,
                "error": "new_due_date required (YYYY-MM-DD format)",
            }

        # Validate date format
        try:
            datetime.fromisoformat(new_due_date)
        except ValueError:
            return {
                "success": False,
                "tsi_id": tsi.tsi_id,
                "error": f"Invalid date format: {new_due_date}. Expected YYYY-MM-DD",
            }

        # Update TSI
        old_due_date = tsi.due_date
        updated = tsi_repository.update(tsi.tsi_id, {"due_date": new_due_date})
        if not updated:
            return {
                "success": False,
                "tsi_id": tsi.tsi_id,
                "error": "Failed to update TSI",
            }

        # Create COORDINATION_ACTION event
        event_data = {
            "action": "extend_deadline",
            "old_due_date": old_due_date,
            "new_due_date": new_due_date,
            "reason": params.get("reason", ""),
        }
        tsev = TSEV(
            tsev_id=f"TSEV-{uuid4().hex[:8]}",
            tsi_id=tsi.tsi_id,
            event_type=TSEVEventType.COORDINATION_ACTION,
            emp_id=emp_id,
            event_data=json.dumps(event_data),
        )
        tsev_repository.create(tsev)

        return {
            "success": True,
            "tsi_id": tsi.tsi_id,
            "updated_fields": {"due_date": new_due_date},
            "event_tsev_id": tsev.tsev_id,
        }

    def _coordinate_add_supporter(self, tsi: TSI, params: Dict, emp_id: str) -> Dict:
        """Add a main supporter to a task."""
        supporter_id = params.get("supporter_id")
        if not supporter_id:
            return {
                "success": False,
                "tsi_id": tsi.tsi_id,
                "error": "supporter_id required",
            }

        # Update TSI
        old_supporter = tsi.main_supporter_id
        updated = tsi_repository.update(tsi.tsi_id, {"main_supporter_id": supporter_id})
        if not updated:
            return {
                "success": False,
                "tsi_id": tsi.tsi_id,
                "error": "Failed to update TSI",
            }

        # Create COORDINATION_ACTION event
        event_data = {
            "action": "add_supporter",
            "old_supporter_id": old_supporter,
            "new_supporter_id": supporter_id,
            "reason": params.get("reason", ""),
        }
        tsev = TSEV(
            tsev_id=f"TSEV-{uuid4().hex[:8]}",
            tsi_id=tsi.tsi_id,
            event_type=TSEVEventType.COORDINATION_ACTION,
            emp_id=emp_id,
            event_data=json.dumps(event_data),
        )
        tsev_repository.create(tsev)

        return {
            "success": True,
            "tsi_id": tsi.tsi_id,
            "updated_fields": {"main_supporter_id": supporter_id},
            "event_tsev_id": tsev.tsev_id,
        }

    def _get_urgent_tasks(self, active_tsis: List[TSI]) -> List[Dict]:
        """
        Get all urgent tasks (UT1).

        Returns list of {tsi_id, title, assigned_to, due_date, status}
        """
        urgent = [tsi for tsi in active_tsis if tsi.urgency_level == UrgencyLevel.UT1]

        result = [
            {
                "tsi_id": tsi.tsi_id,
                "task_code_display": tsi.task_code_display,
                "title": tsi.title,
                "assigned_to": tsi.assigned_to,
                "due_date": tsi.due_date,
                "status": tsi.status.value,
                "legal_type": tsi.legal_type.value if tsi.legal_type else None,
            }
            for tsi in urgent
        ]

        # Sort by due_date ascending (soonest first)
        result.sort(key=lambda x: x["due_date"] if x["due_date"] else "9999-12-31")

        return result

    def _get_approaching_deadline(self, active_tsis: List[TSI], ref_dt: datetime) -> List[Dict]:
        """
        Get tasks with due_date within 3 days from ref_dt.

        Returns list of {tsi_id, title, assigned_to, due_date, days_remaining, status}
        """
        threshold = ref_dt + timedelta(days=3)
        result = []

        for tsi in active_tsis:
            if not tsi.due_date:
                continue

            due_dt = _parse_date(tsi.due_date)
            if not due_dt:
                continue

            # Include if due_date is within 3 days from reference
            if ref_dt <= due_dt <= threshold:
                days_remaining = (due_dt - ref_dt).days
                result.append({
                    "tsi_id": tsi.tsi_id,
                    "task_code_display": tsi.task_code_display,
                    "title": tsi.title,
                    "assigned_to": tsi.assigned_to,
                    "due_date": tsi.due_date,
                    "days_remaining": days_remaining,
                    "status": tsi.status.value,
                    "legal_type": tsi.legal_type.value if tsi.legal_type else None,
                })

        # Sort by due_date ascending
        result.sort(key=lambda x: x["due_date"])

        return result

    def _get_overdue_tasks(self, active_tsis: List[TSI], ref_dt: datetime) -> List[Dict]:
        """
        Get tasks past due_date and not yet completed.

        Returns list of {tsi_id, title, assigned_to, due_date, days_overdue, status}
        """
        result = []

        for tsi in active_tsis:
            if tsi.status == TSIStatus.COMPLETED:
                continue

            if not tsi.due_date:
                continue

            due_dt = _parse_date(tsi.due_date)
            if not due_dt:
                continue

            # Include if due_date is in the past
            if due_dt < ref_dt:
                days_overdue = (ref_dt - due_dt).days
                result.append({
                    "tsi_id": tsi.tsi_id,
                    "task_code_display": tsi.task_code_display,
                    "title": tsi.title,
                    "assigned_to": tsi.assigned_to,
                    "due_date": tsi.due_date,
                    "days_overdue": days_overdue,
                    "status": tsi.status.value,
                    "legal_type": tsi.legal_type.value if tsi.legal_type else None,
                })

        # Sort by days_overdue descending (most overdue first)
        result.sort(key=lambda x: x["days_overdue"], reverse=True)

        return result

    def _get_workload_by_employee(self, active_tsis: List[TSI]) -> Dict[str, Dict]:
        """
        Get workload breakdown by employee.

        Returns dict:
        {
            "emp-123": {
                "total": 5,
                "in_progress": 3,
                "completed": 1,
                "not_start": 1,
                "pending": 0,
            },
            ...
        }
        """
        workload = {}

        for tsi in active_tsis:
            emp_id = tsi.assigned_to
            if not emp_id:
                emp_id = "UNASSIGNED"

            if emp_id not in workload:
                workload[emp_id] = {
                    "total": 0,
                    "in_progress": 0,
                    "completed": 0,
                    "not_start": 0,
                    "pending": 0,
                    "other": 0,
                }

            workload[emp_id]["total"] += 1

            # Count by status
            if tsi.status == TSIStatus.IN_PROGRESS:
                workload[emp_id]["in_progress"] += 1
            elif tsi.status == TSIStatus.COMPLETED:
                workload[emp_id]["completed"] += 1
            elif tsi.status == TSIStatus.NOT_START:
                workload[emp_id]["not_start"] += 1
            elif tsi.status == TSIStatus.PENDING:
                workload[emp_id]["pending"] += 1
            else:
                workload[emp_id]["other"] += 1

        return workload

    def _get_not_started_tasks(self, active_tsis: List[TSI]) -> List[Dict]:
        """
        Get all not-started tasks (status = NOT_START).

        Returns list of {tsi_id, title, assigned_to, created_at, legal_type}
        """
        not_started = [tsi for tsi in active_tsis if tsi.status == TSIStatus.NOT_START]

        result = [
            {
                "tsi_id": tsi.tsi_id,
                "title": tsi.title,
                "assigned_to": tsi.assigned_to,
                "created_at": tsi.created_at.isoformat(),
                "legal_type": tsi.legal_type.value if tsi.legal_type else None,
                "urgency_level": tsi.urgency_level.value if tsi.urgency_level else None,
            }
            for tsi in not_started
        ]

        # Sort by created_at ascending (oldest first)
        result.sort(key=lambda x: x["created_at"])

        return result


# Singleton instance
daily_review_service = DailyReviewService()
