"""WeeklyReportService unit and integration tests for LF410."""

import json
import pytest
from datetime import datetime, timedelta
from uuid import uuid4

from src.config.database import reset_db
from src.modules.tsi.model import TSI, TSIStatus, UrgencyLevel, ComplexityLevel, LegalType
from src.modules.tsi.repository import tsi_repository
from src.modules.tsev.model import TSEV, TSEVEventType
from src.modules.tsev.repository import tsev_repository
from src.modules.wrp.repository import wrp_repository
from src.modules.legal.weekly_report_service import weekly_report_service
from src.seeds.seed_emp import EMP_SEED
from src.modules.emp.repository import emp_repository


@pytest.fixture(autouse=True)
def setup_teardown():
    """Clean and seed database before each test."""
    reset_db()

    # Clear all repositories
    tsi_repository.clear()
    tsev_repository.clear()
    wrp_repository.clear()
    emp_repository.clear()

    # Seed employees
    emp_repository.seed(EMP_SEED)

    yield

    # Cleanup after test
    tsi_repository.clear()
    tsev_repository.clear()
    wrp_repository.clear()
    emp_repository.clear()


class TestWeeklyReportServiceSectionA:
    """Test Section A: Task counts by legal_type × urgency_level."""

    def test_section_a_empty_database(self):
        """Test Section A with no tasks."""
        result = weekly_report_service._build_section_a()
        data = json.loads(result)

        # All legal types should exist with zero counts
        assert "A_ASSET" in data
        assert "E_ENTITY" in data
        assert "L_LABOR" in data

        # All urgency levels should be zero
        for lt in data.values():
            for ul_count in lt.values():
                assert ul_count == 0

    def test_section_a_with_tasks(self):
        """Test Section A with mixed tasks."""
        # Create test tasks
        for i in range(3):
            tsi = TSI(
                tsi_id=f"TSI-{uuid4().hex[:8]}",
                tsi_code=f"CODE-{i}",
                tst_id="TST-1",
                title=f"Task {i}",
                urgency_level=UrgencyLevel.UT1,
                legal_type=LegalType.A_ASSET,
            )
            tsi_repository.create(tsi)

        for i in range(2):
            tsi = TSI(
                tsi_id=f"TSI-{uuid4().hex[:8]}",
                tsi_code=f"CODE-{i+10}",
                tst_id="TST-1",
                title=f"Task {i+10}",
                urgency_level=UrgencyLevel.UT2,
                legal_type=LegalType.E_ENTITY,
            )
            tsi_repository.create(tsi)

        result = weekly_report_service._build_section_a()
        data = json.loads(result)

        # Verify counts
        assert data["A_ASSET"]["UT1"] == 3
        assert data["A_ASSET"]["UT2"] == 0
        assert data["E_ENTITY"]["UT2"] == 2
        assert data["E_ENTITY"]["UT1"] == 0

    def test_section_a_without_legal_type(self):
        """Test Section A with tasks missing legal_type."""
        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="Task without legal_type",
            urgency_level=UrgencyLevel.UT1,
            legal_type=None,  # No legal_type
        )
        tsi_repository.create(tsi)

        result = weekly_report_service._build_section_a()
        data = json.loads(result)

        # Counts should still work for other tasks
        assert isinstance(data, dict)


class TestWeeklyReportServiceSectionB:
    """Test Section B: UT1 + L1/L2 tasks."""

    def test_section_b_empty_database(self):
        """Test Section B with no tasks."""
        result = weekly_report_service._build_section_b()
        data = json.loads(result)
        assert data == []

    def test_section_b_ut1_tasks(self):
        """Test Section B includes UT1 tasks."""
        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="Urgent Task",
            urgency_level=UrgencyLevel.UT1,
            complexity_level=ComplexityLevel.L4,
            legal_type=LegalType.A_ASSET,
            assigned_to="EMP-001",
            status=TSIStatus.IN_PROGRESS,
        )
        tsi_repository.create(tsi)

        result = weekly_report_service._build_section_b()
        data = json.loads(result)

        assert len(data) == 1
        assert data[0]["tsi_id"] == tsi.tsi_id
        assert data[0]["title"] == "Urgent Task"
        assert data[0]["urgency_level"] == "UT1"

    def test_section_b_l1_l2_tasks(self):
        """Test Section B includes L1 and L2 tasks."""
        for level in [ComplexityLevel.L1, ComplexityLevel.L2]:
            tsi = TSI(
                tsi_id=f"TSI-{uuid4().hex[:8]}",
                tsi_code=f"CODE-{level}",
                tst_id="TST-1",
                title=f"Complex Task {level}",
                urgency_level=UrgencyLevel.UT3,  # Not UT1
                complexity_level=level,
                legal_type=LegalType.A_ASSET,
                status=TSIStatus.IN_PROGRESS,
            )
            tsi_repository.create(tsi)

        result = weekly_report_service._build_section_b()
        data = json.loads(result)

        assert len(data) == 2
        for item in data:
            assert item["complexity_level"] in ["L1", "L2"]

    def test_section_b_excludes_l3_l4(self):
        """Test Section B excludes L3 and L4 tasks."""
        for level in [ComplexityLevel.L3, ComplexityLevel.L4]:
            tsi = TSI(
                tsi_id=f"TSI-{uuid4().hex[:8]}",
                tsi_code=f"CODE-{level}",
                tst_id="TST-1",
                title=f"Simple Task {level}",
                urgency_level=UrgencyLevel.UT2,
                complexity_level=level,
                legal_type=LegalType.A_ASSET,
                status=TSIStatus.IN_PROGRESS,
            )
            tsi_repository.create(tsi)

        result = weekly_report_service._build_section_b()
        data = json.loads(result)

        assert len(data) == 0


class TestWeeklyReportServiceSectionC:
    """Test Section C: Tasks with deadline within 7 days."""

    def test_section_c_empty_database(self):
        """Test Section C with no tasks."""
        result = weekly_report_service._build_section_c("2026-04-14")
        data = json.loads(result)
        assert data == []

    def test_section_c_within_7_days(self):
        """Test Section C includes tasks due within 7 days."""
        ref_date = datetime(2026, 4, 14)
        due_date = (ref_date + timedelta(days=3)).strftime("%Y-%m-%d")

        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="Task due in 3 days",
            due_date=due_date,
            assigned_to="EMP-001",
            status=TSIStatus.IN_PROGRESS,
        )
        tsi_repository.create(tsi)

        result = weekly_report_service._build_section_c("2026-04-14")
        data = json.loads(result)

        assert len(data) == 1
        assert data[0]["tsi_id"] == tsi.tsi_id
        assert data[0]["days_remaining"] == 3

    def test_section_c_excludes_beyond_7_days(self):
        """Test Section C excludes tasks due beyond 7 days."""
        ref_date = datetime(2026, 4, 14)
        due_date = (ref_date + timedelta(days=10)).strftime("%Y-%m-%d")

        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="Task due in 10 days",
            due_date=due_date,
            status=TSIStatus.IN_PROGRESS,
        )
        tsi_repository.create(tsi)

        result = weekly_report_service._build_section_c("2026-04-14")
        data = json.loads(result)

        assert len(data) == 0

    def test_section_c_excludes_past_due(self):
        """Test Section C excludes tasks already past due."""
        ref_date = datetime(2026, 4, 14)
        due_date = (ref_date - timedelta(days=2)).strftime("%Y-%m-%d")

        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="Overdue task",
            due_date=due_date,
            status=TSIStatus.IN_PROGRESS,
        )
        tsi_repository.create(tsi)

        result = weekly_report_service._build_section_c("2026-04-14")
        data = json.loads(result)

        assert len(data) == 0


class TestWeeklyReportServiceSectionD:
    """Test Section D: Tasks completed this week."""

    def test_section_d_empty_database(self):
        """Test Section D with no tasks."""
        result = weekly_report_service._build_section_d("2026-04-14", "2026-04-20")
        data = json.loads(result)
        assert data == []

    def test_section_d_completed_this_week(self):
        """Test Section D includes tasks completed this week."""
        completion_date = "2026-04-16"

        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="Completed task",
            status=TSIStatus.COMPLETED,
            actual_completion_date=completion_date,
            legal_type=LegalType.A_ASSET,
        )
        tsi_repository.create(tsi)

        result = weekly_report_service._build_section_d("2026-04-14", "2026-04-20")
        data = json.loads(result)

        assert len(data) == 1
        assert data[0]["tsi_id"] == tsi.tsi_id
        assert data[0]["completed_at"] == completion_date

    def test_section_d_excludes_previous_week(self):
        """Test Section D excludes tasks completed before the week."""
        completion_date = "2026-04-10"  # Before week 2026-04-14 to 2026-04-20

        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="Previously completed",
            status=TSIStatus.COMPLETED,
            actual_completion_date=completion_date,
        )
        tsi_repository.create(tsi)

        result = weekly_report_service._build_section_d("2026-04-14", "2026-04-20")
        data = json.loads(result)

        assert len(data) == 0

    def test_section_d_excludes_not_completed(self):
        """Test Section D excludes non-completed tasks."""
        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="In progress",
            status=TSIStatus.IN_PROGRESS,
            actual_completion_date="2026-04-16",  # Has date but not completed
        )
        tsi_repository.create(tsi)

        result = weekly_report_service._build_section_d("2026-04-14", "2026-04-20")
        data = json.loads(result)

        assert len(data) == 0


class TestWeeklyReportServiceSectionE:
    """Test Section E: Issues requiring manager decision."""

    def test_section_e_empty_database(self):
        """Test Section E with no issues."""
        result = weekly_report_service._build_section_e()
        data = json.loads(result)
        assert data == []

    def test_section_e_blocker_reported(self):
        """Test Section E includes blocker reports."""
        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="Task with blocker",
            status=TSIStatus.IN_PROGRESS,
        )
        tsi_repository.create(tsi)

        tsev = TSEV(
            tsev_id=f"TSEV-{uuid4().hex[:8]}",
            tsi_id=tsi.tsi_id,
            event_type=TSEVEventType.BLOCKER_REPORTED,
            emp_id="EMP-001",
            event_data=json.dumps({"description": "Waiting for document"}),
        )
        tsev_repository.create(tsev)

        result = weekly_report_service._build_section_e()
        data = json.loads(result)

        assert len(data) == 1
        assert data[0]["tsi_id"] == tsi.tsi_id
        assert data[0]["event_type"] == "BLOCKER_REPORTED"
        assert data[0]["description"] == "Waiting for document"

    def test_section_e_escalation_reported(self):
        """Test Section E includes escalation reports."""
        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="Escalated task",
            status=TSIStatus.IN_PROGRESS,
        )
        tsi_repository.create(tsi)

        tsev = TSEV(
            tsev_id=f"TSEV-{uuid4().hex[:8]}",
            tsi_id=tsi.tsi_id,
            event_type=TSEVEventType.ESCALATION_BOD,
            emp_id="EMP-001",
            event_data=json.dumps({"description": "Needs board decision"}),
        )
        tsev_repository.create(tsev)

        result = weekly_report_service._build_section_e()
        data = json.loads(result)

        assert len(data) == 1
        assert data[0]["event_type"] == "ESCALATION_BOD"

    def test_section_e_latest_event_only(self):
        """Test Section E includes only latest event per task."""
        tsi = TSI(
            tsi_id=f"TSI-{uuid4().hex[:8]}",
            tsi_code="CODE-1",
            tst_id="TST-1",
            title="Multiple events",
            status=TSIStatus.IN_PROGRESS,
        )
        tsi_repository.create(tsi)

        # Create two blocker events
        for i in range(2):
            tsev = TSEV(
                tsev_id=f"TSEV-{uuid4().hex[:8]}",
                tsi_id=tsi.tsi_id,
                event_type=TSEVEventType.BLOCKER_REPORTED,
                emp_id="EMP-001",
                event_data=json.dumps({"description": f"Blocker {i}"}),
            )
            tsev_repository.create(tsev)

        result = weekly_report_service._build_section_e()
        data = json.loads(result)

        # Should only have one entry (latest event)
        assert len(data) == 1


class TestWeeklyReportServiceGenerateDraft:
    """Test complete WRP draft generation."""

    def test_generate_draft_creates_wrp(self):
        """Test generate_draft creates a WRP with DRAFT status."""
        wrp = weekly_report_service.generate_draft(
            emp_id="EMP-001",
            week_date="2026-04-14"
        )

        assert wrp.emp_id == "EMP-001"
        # April 14, 2026 is the Monday of week starting April 13 (ISO week calculation)
        assert wrp.week_start == "2026-04-13"
        assert wrp.status.value == "DRAFT"

        # Verify all sections are populated
        assert wrp.section_a_data is not None
        assert wrp.section_b_data is not None
        assert wrp.section_c_data is not None
        assert wrp.section_d_data is not None
        assert wrp.section_e_data is not None

    def test_generate_draft_with_complex_data(self):
        """Test generate_draft with mixed task data."""
        # Create various tasks
        for i in range(5):
            tsi = TSI(
                tsi_id=f"TSI-{uuid4().hex[:8]}",
                tsi_code=f"CODE-{i}",
                tst_id="TST-1",
                title=f"Task {i}",
                urgency_level=UrgencyLevel.UT1 if i % 2 == 0 else UrgencyLevel.UT2,
                complexity_level=ComplexityLevel.L1 if i % 3 == 0 else ComplexityLevel.L4,
                legal_type=LegalType.A_ASSET if i % 3 == 0 else LegalType.E_ENTITY,
                due_date=(datetime(2026, 4, 14) + timedelta(days=i)).strftime("%Y-%m-%d"),
                status=TSIStatus.IN_PROGRESS,
            )
            tsi_repository.create(tsi)

        wrp = weekly_report_service.generate_draft(
            emp_id="EMP-001",
            week_date="2026-04-14"
        )

        # Verify WRP is stored in database
        retrieved = wrp_repository.get_by_id(wrp.wrp_id)
        assert retrieved is not None
        assert retrieved.emp_id == "EMP-001"

    def test_generate_draft_defaults_to_today(self):
        """Test generate_draft defaults to today when no week_date provided."""
        wrp = weekly_report_service.generate_draft(emp_id="EMP-001")

        # Should create with week_start as Monday of current week
        assert wrp.week_start is not None
        assert len(wrp.week_start) == 10  # YYYY-MM-DD format

    def test_generate_draft_invalid_date_format(self):
        """Test generate_draft with invalid date format."""
        with pytest.raises(ValueError):
            weekly_report_service.generate_draft(
                emp_id="EMP-001",
                week_date="invalid-date"
            )
