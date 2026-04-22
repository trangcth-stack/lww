"""Monthly Review Service — KPI generation and monthly metrics.

Per CLAUDE.md §2.3, MonthlyReviewService (P2):
- Auto-populate monthly KPI data
- Aggregate task metrics by legal_type and urgency
- Generate highlights and recommendations
- Calculate SLA metrics
"""

import logging
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
from calendar import monthrange

logger = logging.getLogger(__name__)


class MonthlyReviewService:
    """Service for generating monthly review data and KPIs."""

    def generate_review(self, year: int, month: int) -> Dict[str, Any]:
        """
        Generate comprehensive monthly review for a given month.

        Args:
            year: Year (e.g., 2026)
            month: Month (1-12)

        Returns:
            Dict with:
            - month_period: "2026-04" format
            - task_metrics: {created, completed, in_progress, cancelled}
            - by_legal_type: {A_ASSET, E_ENTITY, L_LABOR} with counts
            - by_urgency: {UT1, UT2, UT3} with counts
            - by_complexity: {L1, L2, L3, L4} with counts
            - team_metrics: List of per-employee stats
            - blocker_metrics: {count, examples}
            - sla_metrics: {on_time, overdue, percentage}
            - highlights: Auto-generated key findings
            - recommendations: Auto-generated action items
        """
        from src.modules.tsi.repository import tsi_repository
        from src.modules.tsev.repository import tsev_repository

        # Validate month
        if not (1 <= month <= 12):
            raise ValueError(f"Invalid month: {month}")

        # Get all tasks for this month
        all_tsis = tsi_repository.get_all()
        month_str = f"{year:04d}-{month:02d}"

        # Filter tasks created in this month
        month_start = datetime(year, month, 1)
        month_end = datetime(year, month, monthrange(year, month)[1], 23, 59, 59)

        tasks_in_month = [
            t for t in all_tsis
            if t.created_at and month_start <= t.created_at <= month_end
        ]

        # Calculate metrics
        task_metrics = self._calculate_task_metrics(tasks_in_month)
        by_legal_type = self._breakdown_by_legal_type(tasks_in_month)
        by_urgency = self._breakdown_by_urgency(tasks_in_month)
        by_complexity = self._breakdown_by_complexity(tasks_in_month)
        team_metrics = self._calculate_team_metrics(tasks_in_month)
        blocker_metrics = self._calculate_blocker_metrics(tasks_in_month)
        sla_metrics = self._calculate_sla_metrics(tasks_in_month)

        # Generate insights
        highlights = self._generate_highlights(
            task_metrics, sla_metrics, by_urgency, team_metrics
        )
        recommendations = self._generate_recommendations(
            task_metrics, sla_metrics, by_urgency, team_metrics, blocker_metrics
        )

        return {
            "month_period": month_str,
            "year": year,
            "month": month,
            "task_metrics": task_metrics,
            "by_legal_type": by_legal_type,
            "by_urgency": by_urgency,
            "by_complexity": by_complexity,
            "team_metrics": team_metrics,
            "blocker_metrics": blocker_metrics,
            "sla_metrics": sla_metrics,
            "highlights": highlights,
            "recommendations": recommendations,
        }

    def _calculate_task_metrics(self, tasks: List) -> Dict[str, int]:
        """Calculate basic task counts by status."""
        metrics = {
            "created": len(tasks),
            "completed": len([t for t in tasks if t.status.value == "COMPLETED"]),
            "in_progress": len([t for t in tasks if t.status.value == "IN_PROGRESS"]),
            "cancelled": len([t for t in tasks if t.status.value == "CANCELLED"]),
            "not_started": len([t for t in tasks if t.status.value == "NOT_START"]),
        }
        return metrics

    def _breakdown_by_legal_type(self, tasks: List) -> Dict[str, int]:
        """Breakdown tasks by legal_type."""
        breakdown = {}
        for task in tasks:
            legal_type = task.legal_type or "UNKNOWN"
            breakdown[legal_type] = breakdown.get(legal_type, 0) + 1
        return breakdown

    def _breakdown_by_urgency(self, tasks: List) -> Dict[str, int]:
        """Breakdown tasks by urgency_level."""
        breakdown = {}
        for task in tasks:
            urgency = task.urgency_level or "UNKNOWN"
            breakdown[urgency] = breakdown.get(urgency, 0) + 1
        return breakdown

    def _breakdown_by_complexity(self, tasks: List) -> Dict[str, int]:
        """Breakdown tasks by complexity_level."""
        breakdown = {}
        for task in tasks:
            complexity = task.complexity_level or "UNKNOWN"
            breakdown[complexity] = breakdown.get(complexity, 0) + 1
        return breakdown

    def _calculate_team_metrics(self, tasks: List) -> List[Dict[str, Any]]:
        """Calculate per-employee metrics."""
        team_data = {}
        for task in tasks:
            emp_id = task.assigned_to or "UNASSIGNED"
            if emp_id not in team_data:
                team_data[emp_id] = {
                    "emp_id": emp_id,
                    "total": 0,
                    "completed": 0,
                    "in_progress": 0,
                    "overdue": 0,
                }
            team_data[emp_id]["total"] += 1
            if task.status.value == "COMPLETED":
                team_data[emp_id]["completed"] += 1
            elif task.status.value == "IN_PROGRESS":
                team_data[emp_id]["in_progress"] += 1

            # Count overdue (past due_date and not completed)
            if task.due_date:
                try:
                    due = datetime.fromisoformat(task.due_date) if isinstance(task.due_date, str) else task.due_date
                    if due < datetime.utcnow() and task.status.value != "COMPLETED":
                        team_data[emp_id]["overdue"] += 1
                except (ValueError, TypeError):
                    pass

        return list(team_data.values())

    def _calculate_blocker_metrics(self, tasks: List) -> Dict[str, Any]:
        """Calculate blocker-related metrics."""
        from src.modules.tsev.repository import tsev_repository

        blockers = []
        blocker_count = 0

        for task in tasks:
            events = tsev_repository.get_by_tsi_id(task.tsi_id) if hasattr(tsev_repository, 'get_by_tsi_id') else []
            for event in events:
                if event.event_type and "BLOCKER" in event.event_type.value.upper():
                    blocker_count += 1
                    blockers.append({
                        "tsi_id": task.tsi_id,
                        "title": task.title,
                        "event_id": event.tsev_id,
                    })

        return {
            "count": blocker_count,
            "examples": blockers[:5],
        }

    def _calculate_sla_metrics(self, tasks: List) -> Dict[str, Any]:
        """Calculate SLA performance metrics."""
        completed_tasks = [t for t in tasks if t.status.value == "COMPLETED"]
        if not completed_tasks:
            return {"on_time": 0, "overdue": 0, "percentage": 0.0}

        on_time = 0
        overdue = 0

        for task in completed_tasks:
            if task.due_date and task.updated_at:
                try:
                    due = datetime.fromisoformat(task.due_date) if isinstance(task.due_date, str) else task.due_date
                    completed = task.updated_at
                    if completed <= due:
                        on_time += 1
                    else:
                        overdue += 1
                except (ValueError, TypeError):
                    pass

        total = on_time + overdue if on_time + overdue > 0 else 1
        percentage = (on_time / total * 100) if total > 0 else 0.0

        return {
            "on_time": on_time,
            "overdue": overdue,
            "percentage": round(percentage, 2),
        }

    def _generate_highlights(
        self,
        task_metrics: Dict,
        sla_metrics: Dict,
        by_urgency: Dict,
        team_metrics: List
    ) -> List[str]:
        """Generate key highlights from metrics."""
        highlights = []

        created = task_metrics.get("created", 0)
        completed = task_metrics.get("completed", 0)
        if created > 0:
            completion_rate = (completed / created * 100) if created > 0 else 0
            highlights.append(f"Created {created} tasks, completed {completed} ({completion_rate:.1f}% completion rate)")

        sla_pct = sla_metrics.get("percentage", 0)
        highlights.append(f"SLA on-time delivery: {sla_pct:.1f}%")

        ut1_count = by_urgency.get("UT1", 0)
        if ut1_count > 0:
            highlights.append(f"Handled {ut1_count} high-urgency (UT1) tasks")

        if team_metrics:
            top_performer = max(team_metrics, key=lambda x: x.get("completed", 0))
            if top_performer.get("completed", 0) > 0:
                highlights.append(
                    f"Top performer: {top_performer['emp_id']} "
                    f"({top_performer['completed']} completed)"
                )

        return highlights

    def _generate_recommendations(
        self,
        task_metrics: Dict,
        sla_metrics: Dict,
        by_urgency: Dict,
        team_metrics: List,
        blocker_metrics: Dict
    ) -> List[str]:
        """Generate actionable recommendations."""
        recommendations = []

        sla_pct = sla_metrics.get("percentage", 0)
        if sla_pct < 85:
            recommendations.append(
                f"SLA performance below target ({sla_pct:.1f}%). "
                "Review bottlenecks and resource allocation."
            )

        blocker_count = blocker_metrics.get("count", 0)
        if blocker_count > 0:
            recommendations.append(
                f"{blocker_count} blockers reported this month. "
                "Escalate and resolve to improve efficiency."
            )

        ut1_count = by_urgency.get("UT1", 0)
        not_completed_ut1 = ut1_count - task_metrics.get("completed", 0)
        if not_completed_ut1 > 0:
            recommendations.append(
                f"UT1 tasks still pending. Consider adding support staff "
                f"to clear {not_completed_ut1} urgent items."
            )

        overdue_total = sum(t.get("overdue", 0) for t in team_metrics)
        if overdue_total > 0:
            recommendations.append(
                f"{overdue_total} overdue tasks across team. "
                "Review workload distribution and deadline realism."
            )

        return recommendations


monthly_review_service = MonthlyReviewService()
