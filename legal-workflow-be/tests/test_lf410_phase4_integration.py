"""LF410 Phase 4 integration tests — VGT + Monthly/Quarterly Reviews — AP §1.4.4."""

import pytest
from datetime import datetime
from src.config.database import reset_db
from src.modules.vgt.service import vgt_service
from src.modules.vgt.schema import VGTCreateRequest, VGTUpdateRequest
from src.modules.vgt.repository import vgt_repository
from src.modules.legal.monthly_review_service import monthly_review_service
from src.modules.legal.quarterly_alignment_service import quarterly_alignment_service
from src.modules.tsi.model import TSI, TSIStatus, UrgencyLevel, ComplexityLevel, LegalType
from src.modules.tsi.repository import tsi_repository


@pytest.fixture(autouse=True)
def setup_db():
    """Reset database before each test."""
    reset_db()
    vgt_repository.clear()
    tsi_repository.clear()
    yield
    vgt_repository.clear()
    tsi_repository.clear()


class TestLF410Phase4Integration:
    """Integration tests for Phase 4: VGT + Monthly/Quarterly Review Services."""

    def test_vgt_creation_and_retrieval(self):
        """Test creating VGT goals and retrieving by period — AP §1.4.4 schema."""
        # Create Q2 goals
        req1 = VGTCreateRequest(
            period_type="QUARTERLY",
            period_value="2026-Q2",
            legal_group="LF1xx_PN",
            goal_count=10,
            actual_count=9,
            created_by="EMP-001",
        )
        req2 = VGTCreateRequest(
            period_type="QUARTERLY",
            period_value="2026-Q2",
            legal_group="LF2xx_Asset",
            goal_count=15,
            actual_count=12,
            created_by="EMP-002",
        )
        vgt1 = vgt_service.create(req1)
        vgt2 = vgt_service.create(req2)

        # Retrieve by period
        q2_goals = vgt_service.get_by_period("QUARTERLY", "2026-Q2")
        assert len(q2_goals) == 2

        # Retrieve by legal group
        lf1_goals = vgt_service.get_by_legal_group("LF1xx_PN")
        assert len(lf1_goals) == 1
        assert lf1_goals[0].legal_group == "LF1xx_PN"
        assert lf1_goals[0].alignment_score == 90.0  # 9/10 × 100

    def test_monthly_review_with_sample_tasks(self):
        """Test monthly review generation with sample tasks."""
        # Create sample tasks for April 2026
        tsi1 = TSI(
            tsi_id="TSI-001",
            tsi_code="A001",
            tst_id="TST-001",
            title="Asset Registration",
            status=TSIStatus.COMPLETED,
            created_at=datetime(2026, 4, 1),
            actual_completion_date="2026-04-05",
            assigned_to="EMP-001",
            legal_type=LegalType.A_ASSET,
            urgency_level=UrgencyLevel.UT1,
            complexity_level=ComplexityLevel.L1,
        )
        tsi2 = TSI(
            tsi_id="TSI-002",
            tsi_code="A002",
            tst_id="TST-001",
            title="Entity Incorporation",
            status=TSIStatus.COMPLETED,
            created_at=datetime(2026, 4, 2),
            actual_completion_date="2026-04-08",
            assigned_to="EMP-002",
            legal_type=LegalType.E_ENTITY,
            urgency_level=UrgencyLevel.UT2,
            complexity_level=ComplexityLevel.L2,
        )
        tsi3 = TSI(
            tsi_id="TSI-003",
            tsi_code="A003",
            tst_id="TST-001",
            title="Labor Agreement Review",
            status=TSIStatus.IN_PROGRESS,
            created_at=datetime(2026, 4, 5),
            assigned_to="EMP-001",
            legal_type=LegalType.L_LABOR,
            urgency_level=UrgencyLevel.UT1,
            complexity_level=ComplexityLevel.L3,
        )
        tsi_repository.create(tsi1)
        tsi_repository.create(tsi2)
        tsi_repository.create(tsi3)

        # Generate monthly review
        review = monthly_review_service.generate_review(2026, 4)

        # Verify structure
        assert review["month_period"] == "2026-04"
        assert review["task_metrics"]["created"] == 3
        assert review["task_metrics"]["completed"] == 2

        # Verify breakdowns
        assert review["by_legal_type"][LegalType.A_ASSET.value] == 1
        assert review["by_legal_type"][LegalType.E_ENTITY.value] == 1
        assert review["by_legal_type"][LegalType.L_LABOR.value] == 1

        assert review["by_urgency"][UrgencyLevel.UT1.value] == 2
        assert review["by_urgency"][UrgencyLevel.UT2.value] == 1

        # Verify team metrics (list of dicts with emp_id, total, completed, in_progress, overdue)
        team_emp_ids = {e["emp_id"] for e in review["team_metrics"]}
        assert "EMP-001" in team_emp_ids
        assert "EMP-002" in team_emp_ids

        # Verify highlights
        assert isinstance(review["highlights"], list)
        assert len(review["highlights"]) > 0

    def test_quarterly_alignment_with_vgt_and_tasks(self):
        """Test quarterly alignment with VGT goals and task data — AP §1.4.4."""
        # Create VGT goals for Q2
        req1 = VGTCreateRequest(
            period_type="QUARTERLY",
            period_value="2026-Q2",
            legal_group="LF1xx_PN",
            goal_count=10,
            actual_count=7,
            created_by="EMP-001",
        )
        vgt1 = vgt_service.create(req1)

        # Create tasks for April, May, June
        for month in [4, 5, 6]:
            for i in range(3):
                tsi = TSI(
                    tsi_id=f"TSI-{month}-{i}",
                    tsi_code=f"TST{month}{i}",
                    tst_id="TST-001",
                    title=f"Task for {month}/{i}",
                    status=TSIStatus.COMPLETED if i < 2 else TSIStatus.IN_PROGRESS,
                    created_at=datetime(2026, month, i + 1),
                    actual_completion_date=f"2026-{month:02d}-{i+5:02d}" if i < 2 else None,
                    assigned_to="EMP-001",
                )
                tsi_repository.create(tsi)

        # Generate quarterly alignment
        alignment = quarterly_alignment_service.generate_alignment(2026, "Q2")

        # Verify structure
        assert alignment["period"] == "2026-Q2"
        assert len(alignment["vgt_goals"]) == 1
        assert alignment["vgt_goals"][0]["legal_group"] == "LF1xx_PN"
        assert alignment["vgt_goals"][0]["goal_count"] == 10
        assert alignment["vgt_goals"][0]["actual_count"] == 7

        # Verify monthly breakdown
        assert len(alignment["monthly_data"]) == 3
        months = {m["month_period"] for m in alignment["monthly_data"]}
        assert "2026-04" in months
        assert "2026-05" in months
        assert "2026-06" in months

        # Verify quarterly KPI
        quarterly = alignment["quarterly_kpi"]
        assert quarterly["total_created"] > 0
        assert quarterly["total_completed"] > 0
        assert "completion_rate" in quarterly

        # Verify recommendations
        assert isinstance(alignment["recommendations"], list)
        assert len(alignment["recommendations"]) > 0

    def test_vgt_progress_tracking(self):
        """Test tracking progress toward VGT goals — AP §1.4.4."""
        # Create a goal
        req = VGTCreateRequest(
            period_type="QUARTERLY",
            period_value="2026-Q2",
            legal_group="LF1xx_PN",
            goal_count=40,
            actual_count=10,
            created_by="EMP-003",
        )
        vgt = vgt_service.create(req)
        assert vgt.alignment_score == 25.0  # 10/40 × 100

        # Mark some progress
        vgt_updated = vgt_service.update(
            vgt.vgt_id,
            VGTUpdateRequest(
                actual_count=25,
                notes='Added 15 new items',
            )
        )

        # Verify progress is tracked
        assert vgt_updated is not None
        assert vgt_updated.actual_count == 25
        assert vgt_updated.alignment_score == 62.5  # 25/40 × 100

    def test_monthly_reviews_across_quarter(self):
        """Test generating monthly reviews for all 3 months of a quarter."""
        # Create a task for each month
        for month in [4, 5, 6]:
            tsi = TSI(
                tsi_id=f"TSI-Q2-{month}",
                tsi_code=f"TST-Q2-{month}",
                tst_id="TST-001",
                title=f"Task for April/May/June",
                status=TSIStatus.COMPLETED,
                created_at=datetime(2026, month, 15),
                actual_completion_date=f"2026-{month:02d}-20",
                assigned_to="EMP-001",
            )
            tsi_repository.create(tsi)

        # Generate reviews for each month
        reviews = []
        for month in [4, 5, 6]:
            review = monthly_review_service.generate_review(2026, month)
            reviews.append(review)

        # Verify each month has correct period
        assert reviews[0]["month_period"] == "2026-04"
        assert reviews[1]["month_period"] == "2026-05"
        assert reviews[2]["month_period"] == "2026-06"

        # Verify all have completed tasks
        for review in reviews:
            assert review["task_metrics"]["completed"] > 0

    def test_vgt_goal_completion_and_archiving(self):
        """Test completing and archiving VGT goals — AP §1.4.4."""
        # Create a goal
        req = VGTCreateRequest(
            period_type="QUARTERLY",
            period_value="2026-Q2",
            legal_group="LF1xx_PN",
            goal_count=10,
            actual_count=5,
            created_by="EMP-001",
        )
        vgt = vgt_service.create(req)
        assert vgt.status.value == "ACTIVE"

        # Mark as completed with final actual count
        completed = vgt_service.mark_completed(vgt.vgt_id, 10)
        assert completed.status.value == "COMPLETED"
        assert completed.actual_count == 10
        assert completed.alignment_score == 100.0

        # Verify it still shows up in get_by_period (both ACTIVE and COMPLETED)
        all_goals = vgt_service.get_by_period("QUARTERLY", "2026-Q2")
        assert len(all_goals) >= 1

    def test_end_to_end_phase4_workflow(self):
        """Test complete LF410 Phase 4 workflow: create goals, log tasks, generate reviews."""
        # Step 1: Create Q2 2026 strategic goals — AP §1.4.4 schema
        goals = [
            VGTCreateRequest(
                period_type="QUARTERLY",
                period_value="2026-Q2",
                legal_group="LF1xx_PN",
                goal_count=10,
                created_by="EMP-001",
            ),
            VGTCreateRequest(
                period_type="QUARTERLY",
                period_value="2026-Q2",
                legal_group="LF2xx_Asset",
                goal_count=15,
                created_by="EMP-002",
            ),
        ]
        created_goals = [vgt_service.create(g) for g in goals]
        assert len(created_goals) == 2

        # Step 2: Log tasks throughout Q2 (simulate April)
        for i in range(5):
            tsi = TSI(
                tsi_id=f"TSI-LOG-{i}",
                tsi_code=f"TSC-{i}",
                tst_id="TST-001",
                title=f"Legal Task {i}",
                status=TSIStatus.COMPLETED if i < 4 else TSIStatus.IN_PROGRESS,
                created_at=datetime(2026, 4, i + 1),
                actual_completion_date=f"2026-04-{i+5:02d}" if i < 4 else None,
                assigned_to="EMP-001" if i % 2 == 0 else "EMP-002",
                legal_type=LegalType.A_ASSET,
                urgency_level=UrgencyLevel.UT1 if i < 2 else UrgencyLevel.UT2,
            )
            tsi_repository.create(tsi)

        # Step 3: Generate monthly review for April
        april_review = monthly_review_service.generate_review(2026, 4)
        assert april_review["month_period"] == "2026-04"
        assert april_review["task_metrics"]["created"] == 5

        # Step 4: Generate quarterly alignment for Q2
        quarterly = quarterly_alignment_service.generate_alignment(2026, "Q2")
        assert quarterly["period"] == "2026-Q2"
        assert len(quarterly["vgt_goals"]) == 2

        # Step 5: Update progress on goals based on review data
        updated_goal = vgt_service.update(
            created_goals[0].vgt_id,
            VGTUpdateRequest(
                actual_count=8,
                notes="Good progress from April review",
            )
        )
        assert updated_goal is not None
        assert updated_goal.alignment_score == 80.0  # 8/10 × 100

        print("✓ End-to-end Phase 4 workflow completed successfully")
