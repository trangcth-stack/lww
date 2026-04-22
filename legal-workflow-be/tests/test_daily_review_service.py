"""DailyReviewService unit and integration tests for LF410."""

import json
import pytest
from datetime import datetime, timedelta
from uuid import uuid4

from src.config.database import reset_db
from src.modules.tsi.model import TSI, TSIStatus, UrgencyLevel, ComplexityLevel, LegalType
from src.modules.tsi.repository import tsi_repository
from src.modules.tsev.model import TSEV, TSEVEventType
from src.modules.tsev.repository import tsev_repository
from src.modules.legal.daily_review_service import daily_review_service
from src.modules.legal.status_update_service import status_update_service
from src.seeds.seed_emp import EMP_SEED
from src.modules.emp.repository import emp_repository


@pytest.fixture(autouse=True)
def setup_teardown():
    """Clean and seed database before each test."""
    reset_db()

    # Clear all repositories
    tsi_repository.clear()
    tsev_repository.clear()
    emp_repository.clear()

    # Seed employees
    emp_repository.seed(EMP_SEED)

    yield

    # Cleanup after test
    tsi_repository.clear()
    tsev_repository.clear()
    emp_repository.clear()


class TestDailyReviewServiceUrgentTasks:
    """Test urgent task aggregation (UT1)."""

    def test_urgent_tasks_empty_database(self):
        """Test urgent tasks with no tasks."""
        review = daily_review_service.generate_review()
        assert review["summary"]["ut1_count"] == 0
        assert review["urgent_tasks"] == []

    def test_urgent_tasks_identifies_ut1(self):
        """Test urgent tasks identifies UT1 tasks."""
        for i in range(3):
            tsi = TSI(
                tsi_id=f"TSI-{uuid4().hex[:8]}",
                tsi_code=f"CODE-{i}",
                tst_id="TST-1",
                title=f"Urgent task {i}",
                urgency_level=UrgencyLevel.UT1,
                assigned_to="EMP-001",
                status=TSIStatus.IN_PROGRESS,
                due_date="2026-04-20",
            )
            tsi_repository.create(tsi)

        review = daily_review_service.generate_review("2026-04-14")
        assert review["summary"]["ut1_count"] == 3
        assert len(review["urgent_tasks"]) == 3

    def test_urgent_tasks_excludes_non_ut1(self):
        """Test urgent tasks excludes UT2 and UT3."""
        for level in [UrgencyLevel.UT2, UrgencyLevel.UT3]:
            tsi = TSI(
                tsi_id=f"TSI-{uuid4().hex[:8]}",
                tsi_code=f"CODE-{level}",
                tst_id="TST-1",
                title=f"Non-urgent {level}",
                urgency_level=level,
                status=TSIStatus.IN_PROGRESS,
            )
            tsi_repository.create(tsi)

        review = daily_review_service.generate_review("2026-04-14")
        assert review["summary"]["ut1_count"] == 0
        assert review["urgent_tasks"] == []

    def test_urgent_tasks_excludes_completed(self):
        """Test urgent tasks excludes completed tasks."""
        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="Completed urgent task",
            urgency_level=UrgencyLevel.UT1,
            status=TSIStatus.COMPLETED,
        )
        tsi_repository.create(tsi)

        review = daily_review_service.generate_review("2026-04-14")
        assert review["summary"]["ut1_count"] == 0


class TestDailyReviewServiceApproachingDeadline:
    """Test approaching deadline detection (within 3 days)."""

    def test_approaching_deadline_within_3_days(self):
        """Test identifies tasks with deadline within 3 days."""
        ref_date = datetime(2026, 4, 14)

        for days in [1, 2, 3]:
            due_date = (ref_date + timedelta(days=days)).strftime("%Y-%m-%d")
            tsi = TSI(
                tsi_id=f"TSI-{uuid4().hex[:8]}",
                tsi_code=f"CODE-{days}",
                tst_id="TST-1",
                title=f"Due in {days} days",
                due_date=due_date,
                status=TSIStatus.IN_PROGRESS,
            )
            tsi_repository.create(tsi)

        review = daily_review_service.generate_review("2026-04-14")
        assert len(review["approaching_deadline"]) == 3

        # Verify days_remaining
        for task in review["approaching_deadline"]:
            assert "days_remaining" in task
            assert 1 <= task["days_remaining"] <= 3

    def test_approaching_deadline_excludes_beyond_3_days(self):
        """Test excludes tasks beyond 3 days."""
        ref_date = datetime(2026, 4, 14)
        due_date = (ref_date + timedelta(days=5)).strftime("%Y-%m-%d")

        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="Due in 5 days",
            due_date=due_date,
            status=TSIStatus.IN_PROGRESS,
        )
        tsi_repository.create(tsi)

        review = daily_review_service.generate_review("2026-04-14")
        assert len(review["approaching_deadline"]) == 0

    def test_approaching_deadline_sorted_by_due_date(self):
        """Test approaching deadline tasks sorted by due date."""
        ref_date = datetime(2026, 4, 14)

        for days in [3, 1, 2]:
            due_date = (ref_date + timedelta(days=days)).strftime("%Y-%m-%d")
            tsi = TSI(
                tsi_id=f"TSI-{uuid4().hex[:8]}",
                tsi_code=f"CODE-{days}",
                tst_id="TST-1",
                title=f"Due in {days} days",
                due_date=due_date,
                status=TSIStatus.IN_PROGRESS,
            )
            tsi_repository.create(tsi)

        review = daily_review_service.generate_review("2026-04-14")
        tasks = review["approaching_deadline"]

        # Verify sorted by due_date ascending
        for i in range(len(tasks) - 1):
            assert tasks[i]["due_date"] <= tasks[i + 1]["due_date"]


class TestDailyReviewServiceOverdueTasks:
    """Test overdue task detection."""

    def test_overdue_tasks_past_due_date(self):
        """Test identifies tasks past due date."""
        ref_date = datetime(2026, 4, 14)

        for days_past in [1, 2, 5]:
            due_date = (ref_date - timedelta(days=days_past)).strftime("%Y-%m-%d")
            tsi = TSI(
                tsi_id=f"TSI-{uuid4().hex[:8]}",
                tsi_code=f"CODE-{days_past}",
                tst_id="TST-1",
                title=f"Overdue {days_past} days",
                due_date=due_date,
                status=TSIStatus.IN_PROGRESS,
            )
            tsi_repository.create(tsi)

        review = daily_review_service.generate_review("2026-04-14")
        assert review["summary"]["overdue_count"] == 3
        assert len(review["overdue_tasks"]) == 3

        # Verify days_overdue
        for task in review["overdue_tasks"]:
            assert "days_overdue" in task
            assert task["days_overdue"] > 0

    def test_overdue_tasks_excludes_completed(self):
        """Test excludes completed overdue tasks."""
        ref_date = datetime(2026, 4, 14)
        due_date = (ref_date - timedelta(days=2)).strftime("%Y-%m-%d")

        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="Completed overdue",
            due_date=due_date,
            status=TSIStatus.COMPLETED,
        )
        tsi_repository.create(tsi)

        review = daily_review_service.generate_review("2026-04-14")
        assert review["summary"]["overdue_count"] == 0

    def test_overdue_tasks_sorted_by_days_overdue(self):
        """Test overdue tasks sorted by days overdue (most first)."""
        ref_date = datetime(2026, 4, 14)

        for days_past in [1, 5, 2]:
            due_date = (ref_date - timedelta(days=days_past)).strftime("%Y-%m-%d")
            tsi = TSI(
                tsi_id=f"TSI-{uuid4().hex[:8]}",
                tsi_code=f"CODE-{days_past}",
                tst_id="TST-1",
                title=f"Overdue {days_past} days",
                due_date=due_date,
                status=TSIStatus.IN_PROGRESS,
            )
            tsi_repository.create(tsi)

        review = daily_review_service.generate_review("2026-04-14")
        tasks = review["overdue_tasks"]

        # Verify sorted by days_overdue descending
        for i in range(len(tasks) - 1):
            assert tasks[i]["days_overdue"] >= tasks[i + 1]["days_overdue"]


class TestDailyReviewServiceWorkload:
    """Test workload aggregation by employee."""

    def test_workload_by_employee_empty(self):
        """Test workload with no assigned tasks."""
        review = daily_review_service.generate_review()
        assert review["workload_by_employee"] == {}

    def test_workload_by_employee_counts_status(self):
        """Test workload counts tasks by status (active tasks only)."""
        emp_id = "EMP-001"

        # Create active tasks with different statuses
        # Note: Workload only counts active tasks (not completed or cancelled)
        for status, count in [
            (TSIStatus.IN_PROGRESS, 3),
            (TSIStatus.NOT_START, 2),
        ]:
            for i in range(count):
                tsi = TSI(
                    tsi_id=f"TSI-{uuid4().hex[:8]}",
                    tsi_code=f"CODE-{status}-{i}",
                    tst_id="TST-1",
                    title=f"Task {status} {i}",
                    assigned_to=emp_id,
                    status=status,
                )
                tsi_repository.create(tsi)

        review = daily_review_service.generate_review()
        workload = review["workload_by_employee"][emp_id]

        assert workload["total"] == 5
        assert workload["in_progress"] == 3
        assert workload["not_start"] == 2

    def test_workload_unassigned_tasks(self):
        """Test workload groups unassigned tasks."""
        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="Unassigned task",
            assigned_to=None,
            status=TSIStatus.IN_PROGRESS,
        )
        tsi_repository.create(tsi)

        review = daily_review_service.generate_review()
        assert "UNASSIGNED" in review["workload_by_employee"]
        assert review["workload_by_employee"]["UNASSIGNED"]["total"] == 1

    def test_workload_multiple_employees(self):
        """Test workload aggregates multiple employees correctly."""
        for emp_idx in range(3):
            emp_id = f"EMP-{emp_idx:03d}"
            for i in range(emp_idx + 1):
                tsi = TSI(
                    tsi_id=f"TSI-{uuid4().hex[:8]}",
                    tsi_code=f"CODE-{emp_idx}-{i}",
                    tst_id="TST-1",
                    title=f"Task {emp_idx} {i}",
                    assigned_to=emp_id,
                    status=TSIStatus.IN_PROGRESS,
                )
                tsi_repository.create(tsi)

        review = daily_review_service.generate_review()
        workload = review["workload_by_employee"]

        assert len(workload) == 3
        assert workload["EMP-000"]["total"] == 1
        assert workload["EMP-001"]["total"] == 2
        assert workload["EMP-002"]["total"] == 3


class TestDailyReviewServiceNotStartedTasks:
    """Test not-started task detection."""

    def test_not_started_tasks_identifies_not_start(self):
        """Test identifies NOT_START tasks."""
        for i in range(3):
            tsi = TSI(
                tsi_id=f"TSI-{uuid4().hex[:8]}",
                tsi_code=f"CODE-{i}",
                tst_id="TST-1",
                title=f"Not started {i}",
                status=TSIStatus.NOT_START,
            )
            tsi_repository.create(tsi)

        review = daily_review_service.generate_review()
        assert review["summary"]["not_started_count"] == 3
        assert len(review["not_started_tasks"]) == 3

    def test_not_started_tasks_excludes_started(self):
        """Test excludes started tasks."""
        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="Started task",
            status=TSIStatus.IN_PROGRESS,
        )
        tsi_repository.create(tsi)

        review = daily_review_service.generate_review()
        assert review["summary"]["not_started_count"] == 0


class TestDailyReviewServiceCoordinateAction:
    """Test coordination actions: change PIC, extend deadline, add supporter."""

    def test_coordinate_change_pic(self):
        """Test changing assigned PIC."""
        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="Task for reassignment",
            assigned_to="EMP-001",
            status=TSIStatus.IN_PROGRESS,
        )
        tsi_repository.create(tsi)

        result = daily_review_service.coordinate_action(
            tsi_id=tsi.tsi_id,
            action="change_pic",
            params={"new_pic_id": "EMP-002", "reason": "Workload balance"},
            emp_id="EMP-MANAGER",
        )

        assert result["success"] is True
        assert result["updated_fields"]["assigned_to"] == "EMP-002"
        assert "event_tsev_id" in result

        # Verify TSI updated in database
        updated_tsi = tsi_repository.get_by_id(tsi.tsi_id)
        assert updated_tsi.assigned_to == "EMP-002"

    def test_coordinate_change_pic_missing_param(self):
        """Test change_pic fails without new_pic_id."""
        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="Task",
            status=TSIStatus.IN_PROGRESS,
        )
        tsi_repository.create(tsi)

        result = daily_review_service.coordinate_action(
            tsi_id=tsi.tsi_id,
            action="change_pic",
            params={},
            emp_id="EMP-MANAGER",
        )

        assert result["success"] is False
        assert "new_pic_id required" in result["error"]

    def test_coordinate_extend_deadline(self):
        """Test extending deadline."""
        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="Task with deadline",
            due_date="2026-04-15",
            status=TSIStatus.IN_PROGRESS,
        )
        tsi_repository.create(tsi)

        result = daily_review_service.coordinate_action(
            tsi_id=tsi.tsi_id,
            action="extend_deadline",
            params={"new_due_date": "2026-04-20", "reason": "Waiting for input"},
            emp_id="EMP-MANAGER",
        )

        assert result["success"] is True
        assert result["updated_fields"]["due_date"] == "2026-04-20"

        # Verify TSI updated
        updated_tsi = tsi_repository.get_by_id(tsi.tsi_id)
        assert updated_tsi.due_date == "2026-04-20"

    def test_coordinate_extend_deadline_invalid_format(self):
        """Test extend_deadline with invalid date format."""
        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="Task",
            status=TSIStatus.IN_PROGRESS,
        )
        tsi_repository.create(tsi)

        result = daily_review_service.coordinate_action(
            tsi_id=tsi.tsi_id,
            action="extend_deadline",
            params={"new_due_date": "invalid-date"},
            emp_id="EMP-MANAGER",
        )

        assert result["success"] is False
        assert "Invalid date format" in result["error"]

    def test_coordinate_add_supporter(self):
        """Test adding a main supporter."""
        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="Task needing support",
            status=TSIStatus.IN_PROGRESS,
            main_supporter_id=None,
        )
        tsi_repository.create(tsi)

        result = daily_review_service.coordinate_action(
            tsi_id=tsi.tsi_id,
            action="add_supporter",
            params={"supporter_id": "EMP-003", "reason": "Complex task"},
            emp_id="EMP-MANAGER",
        )

        assert result["success"] is True
        assert result["updated_fields"]["main_supporter_id"] == "EMP-003"

        # Verify TSI updated
        updated_tsi = tsi_repository.get_by_id(tsi.tsi_id)
        assert updated_tsi.main_supporter_id == "EMP-003"

    def test_coordinate_invalid_action(self):
        """Test invalid action name."""
        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="Task",
            status=TSIStatus.IN_PROGRESS,
        )
        tsi_repository.create(tsi)

        result = daily_review_service.coordinate_action(
            tsi_id=tsi.tsi_id,
            action="invalid_action",
            params={},
            emp_id="EMP-MANAGER",
        )

        assert result["success"] is False
        assert "Unknown action" in result["error"]

    def test_coordinate_tsi_not_found(self):
        """Test coordination on non-existent TSI."""
        result = daily_review_service.coordinate_action(
            tsi_id="NONEXISTENT",
            action="change_pic",
            params={"new_pic_id": "EMP-001"},
            emp_id="EMP-MANAGER",
        )

        assert result["success"] is False
        assert "not found" in result["error"]

    def test_coordination_creates_tsev_event(self):
        """Test coordination action creates COORDINATION_ACTION event."""
        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="Task",
            assigned_to="EMP-001",
            status=TSIStatus.IN_PROGRESS,
        )
        tsi_repository.create(tsi)

        result = daily_review_service.coordinate_action(
            tsi_id=tsi.tsi_id,
            action="change_pic",
            params={"new_pic_id": "EMP-002"},
            emp_id="EMP-MANAGER",
        )

        assert result["success"] is True
        tsev_id = result["event_tsev_id"]

        # Verify event was created
        events = tsev_repository.get_by_tsi(tsi.tsi_id)
        coordination_events = [
            e for e in events if e.event_type == TSEVEventType.COORDINATION_ACTION
        ]
        assert len(coordination_events) == 1
        assert coordination_events[0].tsev_id == tsev_id


class TestDailyReviewServiceGenerateReview:
    """Test complete review generation."""

    def test_generate_review_empty_database(self):
        """Test generate_review with no tasks."""
        review = daily_review_service.generate_review()

        assert "date" in review
        assert review["urgent_tasks"] == []
        assert review["approaching_deadline"] == []
        assert review["overdue_tasks"] == []
        assert review["not_started_tasks"] == []
        assert review["stale_blockers"] == []

        summary = review["summary"]
        assert summary["total_active"] == 0
        assert summary["ut1_count"] == 0
        assert summary["overdue_count"] == 0
        assert summary["not_started_count"] == 0

    def test_generate_review_complex_scenario(self):
        """Test generate_review with mixed task data."""
        ref_date = datetime(2026, 4, 14)

        # Create urgent task
        tsi_urgent = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-URGENT",
            tst_id="TST-1",
            title="Urgent task",
            urgency_level=UrgencyLevel.UT1,
            assigned_to="EMP-001",
            status=TSIStatus.IN_PROGRESS,
            due_date=(ref_date + timedelta(days=5)).strftime("%Y-%m-%d"),
        )
        tsi_repository.create(tsi_urgent)

        # Create approaching deadline task
        tsi_approaching = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-APPROACHING",
            tst_id="TST-1",
            title="Approaching deadline",
            urgency_level=UrgencyLevel.UT2,
            assigned_to="EMP-001",
            status=TSIStatus.IN_PROGRESS,
            due_date=(ref_date + timedelta(days=2)).strftime("%Y-%m-%d"),
        )
        tsi_repository.create(tsi_approaching)

        # Create overdue task
        tsi_overdue = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-OVERDUE",
            tst_id="TST-1",
            title="Overdue task",
            urgency_level=UrgencyLevel.UT3,
            assigned_to="EMP-002",
            status=TSIStatus.IN_PROGRESS,
            due_date=(ref_date - timedelta(days=3)).strftime("%Y-%m-%d"),
        )
        tsi_repository.create(tsi_overdue)

        # Create not-started task
        tsi_not_started = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-NOT-START",
            tst_id="TST-1",
            title="Not started task",
            assigned_to="EMP-002",
            status=TSIStatus.NOT_START,
        )
        tsi_repository.create(tsi_not_started)

        review = daily_review_service.generate_review("2026-04-14")

        # Verify counts
        assert review["summary"]["total_active"] == 4
        assert review["summary"]["ut1_count"] == 1
        assert review["summary"]["overdue_count"] == 1
        assert review["summary"]["not_started_count"] == 1

        # Verify task lists
        assert len(review["urgent_tasks"]) == 1
        assert len(review["approaching_deadline"]) == 1
        assert len(review["overdue_tasks"]) == 1
        assert len(review["not_started_tasks"]) == 1

    def test_generate_review_with_custom_date(self):
        """Test generate_review with custom reference date."""
        review = daily_review_service.generate_review("2026-05-15")
        assert review["date"] == "2026-05-15"

    def test_generate_review_invalid_date_defaults(self):
        """Test generate_review with invalid date falls back to today."""
        review = daily_review_service.generate_review("invalid-date")
        # Should not raise, should default to today
        assert "date" in review
