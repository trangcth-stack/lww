"""ARL request/response schemas — AP §1.4.1."""

from pydantic import BaseModel, Field
from typing import Optional


class ARLCreateRequest(BaseModel):
    """Schema for creating a new ARL."""
    arl_code: str = Field(..., min_length=1, max_length=50)
    arl_group: str = Field(..., min_length=1)
    arl_name: str = Field(..., min_length=1)
    priority_order: int = 0
    country_scope: Optional[str] = None
    keyword_match: Optional[str] = None
    legal_type_match: Optional[str] = None
    tst_id_match: Optional[str] = None
    complexity_scope: Optional[str] = None
    default_pic_id: Optional[str] = None
    default_backup_id: Optional[str] = None
    sla_hours: Optional[int] = None
    sla_days_suffix: Optional[str] = None
    description: Optional[str] = None
    example_tasks: Optional[str] = None


class ARLUpdateRequest(BaseModel):
    """Schema for updating an existing ARL."""
    arl_name: Optional[str] = None
    priority_order: Optional[int] = None
    country_scope: Optional[str] = None
    keyword_match: Optional[str] = None
    legal_type_match: Optional[str] = None
    tst_id_match: Optional[str] = None
    complexity_scope: Optional[str] = None
    default_pic_id: Optional[str] = None
    default_backup_id: Optional[str] = None
    sla_hours: Optional[int] = None
    sla_days_suffix: Optional[str] = None
    description: Optional[str] = None
    example_tasks: Optional[str] = None


class ARLImportRequest(BaseModel):
    """Schema for bulk CSV import."""
    csv_text: str = Field(..., description="CSV content (header: arl_code,arl_group,arl_name,priority_order,country_scope,keyword_match,legal_type_match,tst_id_match,complexity_scope,default_pic_id,default_backup_id,sla_hours,sla_days_suffix,description,example_tasks)")
