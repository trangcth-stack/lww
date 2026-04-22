"""SheetsService — sync LWW data to Google Sheets (A200_Voi Tổng Legal)."""

import logging
from datetime import datetime, date
from typing import Optional

from src.config.settings import settings

logger = logging.getLogger(__name__)

# Lazy imports — gspread only loaded when GSHEET_A200_ID is set
_gspread = None
_google_auth = None


def _get_gspread():
    global _gspread
    if _gspread is None:
        import gspread
        _gspread = gspread
    return _gspread


def _build_client():
    """Build an authenticated gspread client using the service account credentials."""
    gspread = _get_gspread()
    creds_path = settings.GOOGLE_APPLICATION_CREDENTIALS
    import os
    if not creds_path or not os.path.isfile(creds_path):
        raise RuntimeError(
            "GOOGLE_APPLICATION_CREDENTIALS not set or file not found. "
            "Point it to the service account JSON."
        )
    scopes = [
        "https://spreadsheets.google.com/feeds",
        "https://www.googleapis.com/auth/drive",
    ]
    client = gspread.service_account(filename=creds_path, scopes=scopes)
    return client


class SheetsService:
    """Writes LWW data to the Google Sheet 'A200_Voi Tổng Legal'."""

    def __init__(self):
        from src.config.settings import settings
        self._sheet_id = settings.GSHEET_A200_ID
        self._tab_queue = settings.GSHEET_TAB_QUEUE
        self._tab_vgt = settings.GSHEET_TAB_VGT
        self._tab_kpi = settings.GSHEET_TAB_KPI

    def _is_configured(self) -> bool:
        return bool(self._sheet_id)

    def _open_sheet(self):
        client = _build_client()
        return client.open_by_key(self._sheet_id)

    def _get_or_create_tab(self, spreadsheet, tab_name: str):
        """Return worksheet by name, creating it if absent."""
        try:
            return spreadsheet.worksheet(tab_name)
        except Exception:
            ws = spreadsheet.add_worksheet(title=tab_name, rows=500, cols=20)
            return ws

    # -------------------------------------------------------------------------
    # Public sync methods
    # -------------------------------------------------------------------------

    def sync_task_queue(self, db) -> dict:
        """
        Sync NOWA200 task queue to the GSHEET_TAB_QUEUE tab.
        Columns: Mã | Tiêu đề | Legal Type | UT | L | PIC | DDL | Status | Channel | Updated
        """
        if not self._is_configured():
            logger.warning("GSHEET_A200_ID not set; skipping sync_task_queue")
            return {"synced": 0, "skipped": True}

        rows = db.execute(
            """
            SELECT task_code_display, title, legal_type, urgency_level,
                   complexity_level, assigned_to, due_date, status,
                   request_channel, updated_at
            FROM tsi
            WHERE urgency_level IS NOT NULL OR tst_id = 'TST-100'
            ORDER BY
                CASE urgency_level WHEN 'UT1' THEN 1 WHEN 'UT2' THEN 2 WHEN 'UT3' THEN 3 ELSE 4 END,
                created_at DESC
            """
        ).fetchall()

        header = ["Mã", "Tiêu đề", "Legal Type", "UT", "L", "PIC", "DDL", "Status", "Channel", "Cập nhật"]
        data = [header]
        for r in rows:
            data.append([
                r[0] or "",
                r[1] or "",
                r[2] or "",
                r[3] or "",
                r[4] or "",
                r[5] or "",
                r[6] or "",
                r[7] or "",
                r[8] or "",
                (r[9] or "")[:19],  # strip microseconds
            ])

        spreadsheet = self._open_sheet()
        ws = self._get_or_create_tab(spreadsheet, self._tab_queue)
        ws.clear()
        ws.update(range_name="A1", values=data)
        ws.format("A1:J1", {"textFormat": {"bold": True}})

        logger.info(f"[SheetsService] NOWA200 tab synced: {len(rows)} tasks")
        return {"synced": len(rows), "tab": self._tab_queue}

    def sync_vgt_goals(self, db) -> dict:
        """
        Sync Voi Tổng quarterly goals to the GSHEET_TAB_VGT tab.
        Columns: Code | Goal | Status | Quarter | Created
        """
        if not self._is_configured():
            logger.warning("GSHEET_A200_ID not set; skipping sync_vgt_goals")
            return {"synced": 0, "skipped": True}

        rows = db.execute(
            """
            SELECT vgt_code, period_type, period_value, legal_group,
                   goal_count, actual_count, alignment_score, status, created_at
            FROM vgt
            ORDER BY period_value DESC, vgt_code ASC
            """
        ).fetchall()

        header = ["VGT Code", "Period Type", "Period", "Legal Group", "Goal", "Actual", "Score %", "Status", "Created"]
        data = [header]
        for r in rows:
            data.append([
                r[0] or "", r[1] or "", r[2] or "", r[3] or "",
                r[4] or 0, r[5] or 0,
                round(r[6] or 0, 1),
                r[7] or "", (r[8] or "")[:10],
            ])

        spreadsheet = self._open_sheet()
        ws = self._get_or_create_tab(spreadsheet, self._tab_vgt)
        ws.clear()
        ws.update(range_name="A1", values=data)
        ws.format("A1:I1", {"textFormat": {"bold": True}})

        logger.info(f"[SheetsService] Voi Tổng tab synced: {len(rows)} goals")
        return {"synced": len(rows), "tab": self._tab_vgt}

    def sync_monthly_kpi(self, db, month: Optional[str] = None) -> dict:
        """
        Sync monthly KPI summary to the GSHEET_TAB_KPI tab.
        month: 'YYYY-MM', defaults to current month.
        Appends a new row for the month (does not overwrite previous months).
        """
        if not self._is_configured():
            logger.warning("GSHEET_A200_ID not set; skipping sync_monthly_kpi")
            return {"synced": 0, "skipped": True}

        if not month:
            month = date.today().strftime("%Y-%m")

        month_start = f"{month}-01"
        month_end = f"{month}-31"  # SQLite BETWEEN is inclusive, works for any month

        metrics = db.execute(
            """
            SELECT
                COUNT(*) as created,
                SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) as completed,
                SUM(CASE WHEN status = 'IN_PROGRESS' THEN 1 ELSE 0 END) as in_progress,
                SUM(CASE WHEN status = 'CANCELLED' THEN 1 ELSE 0 END) as cancelled,
                SUM(CASE WHEN status = 'NOT_START' THEN 1 ELSE 0 END) as not_start
            FROM tsi
            WHERE created_at BETWEEN ? AND ?
              AND (urgency_level IS NOT NULL OR tst_id = 'TST-100')
            """,
            [month_start, month_end + "T23:59:59"],
        ).fetchone()

        created = metrics[0] or 0
        completed = metrics[1] or 0
        in_progress = metrics[2] or 0
        cancelled = metrics[3] or 0
        not_start = metrics[4] or 0
        completion_rate = round(completed / created * 100, 1) if created else 0.0

        spreadsheet = self._open_sheet()
        ws = self._get_or_create_tab(spreadsheet, self._tab_kpi)

        # Write header if sheet is empty
        existing = ws.get_all_values()
        if not existing:
            header = ["Tháng", "Tạo mới", "Hoàn thành", "Đang xử lý", "Hủy", "Chưa bắt đầu", "Tỷ lệ HT (%)"]
            ws.append_row(header)
            ws.format("A1:G1", {"textFormat": {"bold": True}})

        # Remove existing row for this month (idempotent)
        all_rows = ws.get_all_values()
        for i, row in enumerate(all_rows):
            if row and row[0] == month:
                ws.delete_rows(i + 1)  # gspread rows are 1-indexed
                break

        ws.append_row([month, created, completed, in_progress, cancelled, not_start, completion_rate])

        logger.info(f"[SheetsService] Monthly KPI tab updated: {month} — {completed}/{created} ({completion_rate}%)")
        return {"month": month, "created": created, "completed": completed, "completion_rate": completion_rate, "tab": self._tab_kpi}

    def sync_all(self, db, month: Optional[str] = None) -> dict:
        """Run all three syncs. Returns combined result."""
        result = {}
        try:
            result["queue"] = self.sync_task_queue(db)
        except Exception as e:
            logger.error(f"[SheetsService] sync_task_queue error: {e}")
            result["queue"] = {"error": str(e)}

        try:
            result["vgt"] = self.sync_vgt_goals(db)
        except Exception as e:
            logger.error(f"[SheetsService] sync_vgt_goals error: {e}")
            result["vgt"] = {"error": str(e)}

        try:
            result["kpi"] = self.sync_monthly_kpi(db, month=month)
        except Exception as e:
            logger.error(f"[SheetsService] sync_monthly_kpi error: {e}")
            result["kpi"] = {"error": str(e)}

        result["synced_at"] = datetime.utcnow().isoformat() + "Z"
        return result


sheets_service = SheetsService()
