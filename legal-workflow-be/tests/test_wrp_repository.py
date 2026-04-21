"""Unit tests for WRP repository."""

import pytest
from datetime import datetime
from src.config.database import reset_db
from src.modules.wrp.model import WRP, WRPStatus
from src.modules.wrp.repository import wrp_repository


@pytest.fixture(autouse=True)
def setup_teardown():
    """Set up and tear down test database."""
    reset_db()
    yield
    reset_db()


def test_create_wrp():
    """Test creating a WRP record."""
    wrp = WRP(
        wrp_id="WRP-12345678",
        emp_id="EMP001",
        week_start="2026-04-14",
        status=WRPStatus.DRAFT,
    )
    result = wrp_repository.create(wrp)
    assert result.wrp_id == "WRP-12345678"
    assert result.emp_id == "EMP001"


def test_get_by_id():
    """Test retrieving WRP by ID."""
    wrp = WRP(
        wrp_id="WRP-12345678",
        emp_id="EMP001",
        week_start="2026-04-14",
        status=WRPStatus.DRAFT,
    )
    wrp_repository.create(wrp)
    retrieved = wrp_repository.get_by_id("WRP-12345678")
    assert retrieved is not None
    assert retrieved.wrp_id == "WRP-12345678"
    assert retrieved.emp_id == "EMP001"


def test_get_by_id_not_found():
    """Test retrieving non-existent WRP."""
    result = wrp_repository.get_by_id("WRP-NOTFOUND")
    assert result is None


def test_get_by_emp_and_week():
    """Test retrieving WRP by emp_id and week_start."""
    wrp = WRP(
        wrp_id="WRP-12345678",
        emp_id="EMP001",
        week_start="2026-04-14",
        status=WRPStatus.DRAFT,
    )
    wrp_repository.create(wrp)
    retrieved = wrp_repository.get_by_emp_and_week("EMP001", "2026-04-14")
    assert retrieved is not None
    assert retrieved.wrp_id == "WRP-12345678"


def test_get_by_emp_and_week_not_found():
    """Test retrieving WRP with non-existent combination."""
    result = wrp_repository.get_by_emp_and_week("EMP999", "2026-04-14")
    assert result is None


def test_get_all_empty():
    """Test retrieving all WRP when none exist."""
    result = wrp_repository.get_all()
    assert result == []


def test_get_all_multiple():
    """Test retrieving all WRP records."""
    wrp1 = WRP(
        wrp_id="WRP-00000001",
        emp_id="EMP001",
        week_start="2026-04-14",
        status=WRPStatus.DRAFT,
    )
    wrp2 = WRP(
        wrp_id="WRP-00000002",
        emp_id="EMP002",
        week_start="2026-04-21",
        status=WRPStatus.DRAFT,
    )
    wrp_repository.create(wrp1)
    wrp_repository.create(wrp2)

    result = wrp_repository.get_all()
    assert len(result) == 2


def test_get_all_filter_by_emp():
    """Test retrieving WRP filtered by emp_id."""
    wrp1 = WRP(
        wrp_id="WRP-00000001",
        emp_id="EMP001",
        week_start="2026-04-14",
        status=WRPStatus.DRAFT,
    )
    wrp2 = WRP(
        wrp_id="WRP-00000002",
        emp_id="EMP002",
        week_start="2026-04-14",
        status=WRPStatus.DRAFT,
    )
    wrp_repository.create(wrp1)
    wrp_repository.create(wrp2)

    result = wrp_repository.get_all(emp_id="EMP001")
    assert len(result) == 1
    assert result[0].emp_id == "EMP001"


def test_get_all_filter_by_week():
    """Test retrieving WRP filtered by week_start."""
    wrp1 = WRP(
        wrp_id="WRP-00000001",
        emp_id="EMP001",
        week_start="2026-04-14",
        status=WRPStatus.DRAFT,
    )
    wrp2 = WRP(
        wrp_id="WRP-00000002",
        emp_id="EMP001",
        week_start="2026-04-21",
        status=WRPStatus.DRAFT,
    )
    wrp_repository.create(wrp1)
    wrp_repository.create(wrp2)

    result = wrp_repository.get_all(week_start="2026-04-21")
    assert len(result) == 1
    assert result[0].week_start == "2026-04-21"


def test_update_wrp():
    """Test updating WRP record."""
    wrp = WRP(
        wrp_id="WRP-12345678",
        emp_id="EMP001",
        week_start="2026-04-14",
        status=WRPStatus.DRAFT,
    )
    wrp_repository.create(wrp)

    wrp.section_a_data = '{"count": 5}'
    wrp.notes = "Updated"
    wrp_repository.update(wrp)

    retrieved = wrp_repository.get_by_id("WRP-12345678")
    assert retrieved.section_a_data == '{"count": 5}'
    assert retrieved.notes == "Updated"


def test_update_status():
    """Test updating WRP status."""
    wrp = WRP(
        wrp_id="WRP-12345678",
        emp_id="EMP001",
        week_start="2026-04-14",
        status=WRPStatus.DRAFT,
    )
    wrp_repository.create(wrp)

    wrp.status = WRPStatus.SUBMITTED
    wrp.submitted_at = datetime.utcnow()
    wrp_repository.update(wrp)

    retrieved = wrp_repository.get_by_id("WRP-12345678")
    assert retrieved.status == WRPStatus.SUBMITTED
    assert retrieved.submitted_at is not None


def test_delete_wrp():
    """Test deleting WRP record."""
    wrp = WRP(
        wrp_id="WRP-12345678",
        emp_id="EMP001",
        week_start="2026-04-14",
        status=WRPStatus.DRAFT,
    )
    wrp_repository.create(wrp)

    result = wrp_repository.delete("WRP-12345678")
    assert result is True

    retrieved = wrp_repository.get_by_id("WRP-12345678")
    assert retrieved is None


def test_delete_nonexistent():
    """Test deleting non-existent WRP."""
    result = wrp_repository.delete("WRP-NOTFOUND")
    assert result is False


def test_clear_all():
    """Test clearing all WRP records."""
    wrp1 = WRP(
        wrp_id="WRP-00000001",
        emp_id="EMP001",
        week_start="2026-04-14",
        status=WRPStatus.DRAFT,
    )
    wrp2 = WRP(
        wrp_id="WRP-00000002",
        emp_id="EMP002",
        week_start="2026-04-21",
        status=WRPStatus.DRAFT,
    )
    wrp_repository.create(wrp1)
    wrp_repository.create(wrp2)

    wrp_repository.clear()

    result = wrp_repository.get_all()
    assert len(result) == 0
