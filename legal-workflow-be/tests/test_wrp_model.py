"""Unit tests for WRP model."""

import pytest
from datetime import datetime
from src.modules.wrp.model import WRP, WRPStatus


def test_wrp_creation_with_defaults():
    """Test creating WRP with default values."""
    wrp = WRP(
        wrp_id="WRP-12345678",
        emp_id="EMP001",
        week_start="2026-04-14",
        status=WRPStatus.DRAFT,
    )
    assert wrp.wrp_id == "WRP-12345678"
    assert wrp.emp_id == "EMP001"
    assert wrp.week_start == "2026-04-14"
    assert wrp.status == WRPStatus.DRAFT
    assert wrp.section_a_data is None
    assert wrp.section_b_data is None
    assert wrp.submitted_at is None
    assert isinstance(wrp.created_at, datetime)


def test_wrp_creation_with_sections():
    """Test creating WRP with section data."""
    wrp = WRP(
        wrp_id="WRP-12345678",
        emp_id="EMP001",
        week_start="2026-04-14",
        section_a_data='{"legal_type": "A_ASSET", "UT1": 5}',
        section_b_data='{"UT1_L1_L2": 3}',
        status=WRPStatus.DRAFT,
    )
    assert wrp.section_a_data == '{"legal_type": "A_ASSET", "UT1": 5}'
    assert wrp.section_b_data == '{"UT1_L1_L2": 3}'


def test_wrp_status_enum():
    """Test WRP status enum values."""
    assert WRPStatus.DRAFT.value == "DRAFT"
    assert WRPStatus.SUBMITTED.value == "SUBMITTED"
    assert WRPStatus.REVIEWED.value == "REVIEWED"


def test_wrp_with_submission_metadata():
    """Test WRP with submission and review metadata."""
    now = datetime.utcnow()
    wrp = WRP(
        wrp_id="WRP-12345678",
        emp_id="EMP001",
        week_start="2026-04-14",
        status=WRPStatus.SUBMITTED,
        submitted_at=now,
        reviewed_by="EMP002",
        reviewed_at=now,
        notes="All sections completed",
    )
    assert wrp.status == WRPStatus.SUBMITTED
    assert wrp.submitted_at == now
    assert wrp.reviewed_by == "EMP002"
    assert wrp.notes == "All sections completed"


def test_wrp_model_dump():
    """Test converting WRP model to dict."""
    wrp = WRP(
        wrp_id="WRP-12345678",
        emp_id="EMP001",
        week_start="2026-04-14",
        status=WRPStatus.DRAFT,
    )
    data = wrp.model_dump(mode="json")
    assert isinstance(data, dict)
    assert data["wrp_id"] == "WRP-12345678"
    assert data["status"] == "DRAFT"
