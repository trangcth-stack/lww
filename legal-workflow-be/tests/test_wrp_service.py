"""Unit tests for WRP service."""

import pytest
from datetime import datetime
from src.config.database import reset_db
from src.modules.wrp.model import WRPStatus
from src.modules.wrp.schema import WRPCreateRequest, WRPUpdateRequest, WRPSubmitRequest
from src.modules.wrp.service import wrp_service
from src.modules.wrp.repository import wrp_repository


@pytest.fixture(autouse=True)
def setup_teardown():
    """Set up and tear down test database."""
    reset_db()
    yield
    reset_db()


def test_create_wrp():
    """Test creating WRP via service."""
    req = WRPCreateRequest(
        emp_id="EMP001",
        week_start="2026-04-14",
        section_a_data='{"count": 5}',
    )
    wrp = wrp_service.create(req)
    assert wrp.wrp_id is not None
    assert wrp.wrp_id.startswith("WRP-")
    assert wrp.emp_id == "EMP001"
    assert wrp.status == WRPStatus.DRAFT


def test_get_by_id():
    """Test retrieving WRP by ID via service."""
    req = WRPCreateRequest(
        emp_id="EMP001",
        week_start="2026-04-14",
    )
    created = wrp_service.create(req)
    retrieved = wrp_service.get_by_id(created.wrp_id)
    assert retrieved.wrp_id == created.wrp_id


def test_get_by_id_not_found():
    """Test retrieving non-existent WRP raises error."""
    with pytest.raises(ValueError, match="not found"):
        wrp_service.get_by_id("WRP-NOTFOUND")


def test_list_all():
    """Test listing all WRP records."""
    req1 = WRPCreateRequest(
        emp_id="EMP001",
        week_start="2026-04-14",
    )
    req2 = WRPCreateRequest(
        emp_id="EMP002",
        week_start="2026-04-21",
    )
    wrp_service.create(req1)
    wrp_service.create(req2)

    result = wrp_service.list_all()
    assert len(result) == 2


def test_list_filter_by_emp():
    """Test listing WRP filtered by emp_id."""
    req1 = WRPCreateRequest(
        emp_id="EMP001",
        week_start="2026-04-14",
    )
    req2 = WRPCreateRequest(
        emp_id="EMP002",
        week_start="2026-04-14",
    )
    wrp_service.create(req1)
    wrp_service.create(req2)

    result = wrp_service.list_all(emp_id="EMP001")
    assert len(result) == 1
    assert result[0].emp_id == "EMP001"


def test_update_draft():
    """Test updating WRP in DRAFT status."""
    req = WRPCreateRequest(
        emp_id="EMP001",
        week_start="2026-04-14",
    )
    wrp = wrp_service.create(req)

    update_req = WRPUpdateRequest(
        section_a_data='{"count": 10}',
        notes="Updated section A",
    )
    updated = wrp_service.update(wrp.wrp_id, update_req)
    assert updated.section_a_data == '{"count": 10}'
    assert updated.notes == "Updated section A"


def test_update_non_draft_fails():
    """Test updating WRP in SUBMITTED status fails."""
    req = WRPCreateRequest(
        emp_id="EMP001",
        week_start="2026-04-14",
        section_a_data='{"count": 5}',
    )
    wrp = wrp_service.create(req)

    # Submit the report
    wrp_service.submit(wrp.wrp_id)

    # Try to update — should fail
    update_req = WRPUpdateRequest(
        section_a_data='{"count": 10}',
    )
    with pytest.raises(ValueError, match="only DRAFT can be updated"):
        wrp_service.update(wrp.wrp_id, update_req)


def test_submit_draft():
    """Test submitting WRP from DRAFT to SUBMITTED."""
    req = WRPCreateRequest(
        emp_id="EMP001",
        week_start="2026-04-14",
        section_a_data='{"count": 5}',
    )
    wrp = wrp_service.create(req)
    assert wrp.status == WRPStatus.DRAFT
    assert wrp.submitted_at is None

    submitted = wrp_service.submit(wrp.wrp_id)
    assert submitted.status == WRPStatus.SUBMITTED
    assert submitted.submitted_at is not None


def test_submit_empty_fails():
    """Test submitting empty WRP fails."""
    req = WRPCreateRequest(
        emp_id="EMP001",
        week_start="2026-04-14",
    )
    wrp = wrp_service.create(req)

    with pytest.raises(ValueError, match="at least one section must have data"):
        wrp_service.submit(wrp.wrp_id)


def test_submit_non_draft_fails():
    """Test submitting WRP in SUBMITTED status fails."""
    req = WRPCreateRequest(
        emp_id="EMP001",
        week_start="2026-04-14",
        section_a_data='{"count": 5}',
    )
    wrp = wrp_service.create(req)
    wrp_service.submit(wrp.wrp_id)

    with pytest.raises(ValueError, match="only DRAFT can be submitted"):
        wrp_service.submit(wrp.wrp_id)


def test_submit_with_notes():
    """Test submitting WRP with additional notes."""
    req = WRPCreateRequest(
        emp_id="EMP001",
        week_start="2026-04-14",
        section_a_data='{"count": 5}',
    )
    wrp = wrp_service.create(req)

    submit_req = WRPSubmitRequest(notes="Final submission")
    submitted = wrp_service.submit(wrp.wrp_id, submit_req)
    assert submitted.notes == "Final submission"


def test_get_current_for_emp():
    """Test getting current week's WRP for employee."""
    # 2026-04-13 is Monday
    req = WRPCreateRequest(
        emp_id="EMP001",
        week_start="2026-04-13",
    )
    wrp_service.create(req)

    # Get with reference date in the same week (Wednesday)
    result = wrp_service.get_current_for_emp("EMP001", "2026-04-15")
    assert result.emp_id == "EMP001"
    assert result.week_start == "2026-04-13"  # Monday of week


def test_get_current_for_emp_not_found():
    """Test getting non-existent current week's WRP."""
    with pytest.raises(ValueError, match="No WRP found"):
        wrp_service.get_current_for_emp("EMP999", "2026-04-14")


def test_week_start_normalization():
    """Test that week_start is normalized to Monday."""
    # Tuesday 2026-04-14 should normalize to Monday 2026-04-13
    req = WRPCreateRequest(
        emp_id="EMP001",
        week_start="2026-04-15",  # Wednesday
    )
    wrp = wrp_service.create(req)
    # Verify it normalizes to Monday (4/13)
    assert wrp.week_start == "2026-04-13"


def test_multiple_sections_update():
    """Test updating multiple sections in one call."""
    req = WRPCreateRequest(
        emp_id="EMP001",
        week_start="2026-04-14",
    )
    wrp = wrp_service.create(req)

    update_req = WRPUpdateRequest(
        section_a_data='{"a": 1}',
        section_b_data='{"b": 2}',
        section_c_data='{"c": 3}',
    )
    updated = wrp_service.update(wrp.wrp_id, update_req)
    assert updated.section_a_data == '{"a": 1}'
    assert updated.section_b_data == '{"b": 2}'
    assert updated.section_c_data == '{"c": 3}'
