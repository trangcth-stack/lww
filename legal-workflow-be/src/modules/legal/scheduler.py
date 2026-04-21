"""LF410 Cron Scheduler — APScheduler-based task scheduling.

Jobs per CLAUDE.md §2.6 + AP §8.1:
- 8h Mon & Thu:    Nhắc PIC cập nhật Hiện trạng (LF414)
- 9h30 daily:      Generate Daily Review data (LF415)
- 10h & 15h daily: Nhắc Manager review NOT_START (LF412)
- 17h Tuesday:     Deadline submit Weekly Report (LF416)
- Last day of month: Trigger Monthly Review (LF418)
- Every 30 min:    SLA breach check + escalation (AP §8.1 item 6)
- Weekly (Mon):    R03 fallback threshold check (AP §1.4.1 Governance)
- Hourly:          VGT-02 system inactivity alert
- Hourly:          VGT-03 COO bottleneck escalation

DEPLOYMENT NOTE: APScheduler requires uvicorn --workers 1.
Multi-worker → duplicate alerts. Phase 3 will switch to Celery Beat.
"""

import json
import logging
import uuid
from datetime import datetime, timedelta

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# VGT-02: System Inactivity Alert
# ---------------------------------------------------------------------------

def check_system_inactivity():
    """VGT-02: Alert if no TSEV activity in > 24h.

    Suppressed when vacation_mode_until is in the future.
    On Discord success: writes last_inactivity_alert_ts to lww_system_config.
    On Discord failure: writes INACTIVITY_DISCORD_FAIL entry to system_log.
    """
    try:
        from src.config.database import get_db
        from src.modules.legal.notification_service import notification_service

        db = get_db()
        now = datetime.utcnow()

        # Check vacation suppression
        row = db.execute(
            "SELECT value FROM lww_system_config WHERE key = 'vacation_mode_until'"
        ).fetchone()
        vacation_until = row[0] if row else None
        if vacation_until:
            try:
                vac_dt = datetime.fromisoformat(vacation_until)
                if now < vac_dt:
                    logger.info(
                        "[VGT-02] Inactivity check suppressed: vacation_mode_until=%s", vacation_until
                    )
                    return
            except (ValueError, TypeError):
                pass

        # Get last TSEV event
        row = db.execute("SELECT MAX(created_at) FROM tsev").fetchone()
        last_activity = row[0] if row else None

        if last_activity:
            try:
                last_dt = datetime.fromisoformat(last_activity)
                hours_silent = (now - last_dt).total_seconds() / 3600
            except (ValueError, TypeError):
                hours_silent = 999
        else:
            hours_silent = 999  # No TSEV rows at all = inactivity

        if hours_silent <= 24:
            logger.debug("[VGT-02] Last activity %.1fh ago — OK", hours_silent)
            return

        # Fire Discord alert
        logger.warning("[VGT-02] No TSEV activity for %.1fh — sending alert", hours_silent)
        try:
            notification_service._send_or_buffer(
                message=(
                    f"**System Inactivity Alert**\n"
                    f"No legal workflow activity recorded in the past {hours_silent:.0f} hours.\n"
                    f"Last event: {last_activity or 'never'}\n"
                    f"Action: Check if system is running and team is active."
                ),
                title="🚨 LWW Inactivity Alert",
                color=0xe74c3c,
            )
            # Record successful alert timestamp
            now_iso = now.isoformat()
            db.execute(
                "INSERT OR IGNORE INTO lww_system_config (key, value, updated_at) VALUES (?, ?, ?)",
                ["last_inactivity_alert_ts", now_iso, now_iso],
            )
            db.execute(
                "UPDATE lww_system_config SET value = ?, updated_at = ? WHERE key = ?",
                [now_iso, now_iso, "last_inactivity_alert_ts"],
            )
            db.commit()
        except Exception as discord_err:
            # Discord failed — write to system_log so operator can see
            logger.error("[VGT-02] Discord send failed: %s", discord_err)
            log_id = str(uuid.uuid4())
            db.execute(
                "INSERT INTO system_log (log_id, event_type, payload, created_at) VALUES (?, ?, ?, ?)",
                [
                    log_id,
                    "INACTIVITY_DISCORD_FAIL",
                    json.dumps({"error": str(discord_err), "hours_silent": hours_silent}),
                    now.isoformat(),
                ],
            )
            db.commit()

    except Exception as e:
        logger.error("[VGT-02] check_system_inactivity error: %s", e)


# ---------------------------------------------------------------------------
# VGT-03: COO Bottleneck Escalation
# ---------------------------------------------------------------------------

def already_escalated(db, tsi_id: str, stage: int, lookback_hours: int) -> bool:
    """Return True if this tsi_id already received a Stage N escalation within lookback_hours.

    Uses exact prefix matching on TSEV notes to distinguish:
      "Stage 3: ..."      → regular Stage 3 alert
      "Stage 3 delegated: ..." → post-delegation audit trail
    """
    from src.constants.escalation import STAGE_PREFIXES, DELEGATE_NOTE_PREFIX

    cutoff = (datetime.utcnow() - timedelta(hours=lookback_hours)).isoformat()
    prefix = STAGE_PREFIXES[stage]

    rows = db.execute(
        """SELECT event_data FROM tsev
           WHERE tsi_id = ? AND event_type = 'ESCALATION_BOD' AND created_at >= ?""",
        [tsi_id, cutoff],
    ).fetchall()

    for row in rows:
        event_data_raw = row[0] if isinstance(row, (list, tuple)) else row["event_data"]
        if not event_data_raw:
            continue
        try:
            data = json.loads(event_data_raw)
        except (json.JSONDecodeError, TypeError):
            continue
        note = data.get("notes", "")
        # Exact prefix check: "Stage 3: " must NOT match "Stage 3 delegated: "
        if note.startswith(prefix) and not note.startswith(DELEGATE_NOTE_PREFIX):
            return True
    return False


def check_coo_bottleneck():
    """VGT-03: Escalate tasks stuck in WAITING_APPROVAL state.

    Escalation ladder per ESCALATION_THRESHOLDS:
    - Stage 1: first Discord nudge
    - Stage 2: stronger nudge
    - Stage 3: Legal Manager delegate path unlocked + BOD alert

    already_escalated() suppresses re-alert within LOOKBACK_HOURS per urgency.
    Skipped entirely when vacation_mode_until is in the future.
    """
    try:
        from src.config.database import get_db
        from src.modules.legal.notification_service import notification_service
        from src.constants.escalation import ESCALATION_THRESHOLDS, LOOKBACK_HOURS, STAGE_PREFIXES

        db = get_db()
        now = datetime.utcnow()

        # Check vacation suppression
        row = db.execute(
            "SELECT value FROM lww_system_config WHERE key = 'vacation_mode_until'"
        ).fetchone()
        vacation_until = row[0] if row else None
        if vacation_until:
            try:
                vac_dt = datetime.fromisoformat(vacation_until)
                if now < vac_dt:
                    logger.info("[VGT-03] Bottleneck check suppressed: vacation_mode_until=%s", vacation_until)
                    return
            except (ValueError, TypeError):
                pass

        # Query all WAITING_APPROVAL tasks
        rows = db.execute(
            """SELECT tsi_id, title, urgency_level, awaiting_approval_since, assigned_to
               FROM tsi
               WHERE status = 'WAITING_APPROVAL' AND waiting_for_role = 'COO'""",
        ).fetchall()

        for row in rows:
            if isinstance(row, (list, tuple)):
                tsi_id, title, urgency_raw, waiting_since, assigned_to = row[:5]
            else:
                tsi_id = row["tsi_id"]
                title = row["title"]
                urgency_raw = row["urgency_level"]
                waiting_since = row["awaiting_approval_since"]
                assigned_to = row["assigned_to"]

            urgency = urgency_raw or "UT3"
            thresholds = ESCALATION_THRESHOLDS.get(urgency, ESCALATION_THRESHOLDS["UT3"])
            lookback = LOOKBACK_HOURS.get(urgency, LOOKBACK_HOURS["UT3"])

            if not waiting_since:
                continue
            try:
                since_dt = datetime.fromisoformat(waiting_since)
            except (ValueError, TypeError):
                continue

            hours_waiting = (now - since_dt).total_seconds() / 3600

            # Determine highest stage triggered
            triggered_stage = None
            for stage in (3, 2, 1):
                if hours_waiting >= thresholds[stage]:
                    triggered_stage = stage
                    break

            if triggered_stage is None:
                continue

            if already_escalated(db, tsi_id, triggered_stage, lookback):
                logger.debug(
                    "[VGT-03] %s Stage %d already escalated within %dh — skip",
                    tsi_id, triggered_stage, lookback,
                )
                continue

            stage_prefix = STAGE_PREFIXES[triggered_stage]
            note = f"{stage_prefix}{title} ({urgency}, {hours_waiting:.0f}h waiting)"

            if triggered_stage == 3:
                color = 0xe74c3c
                msg = (
                    f"**Stage 3 COO Bottleneck**\n"
                    f"Task `{tsi_id}` — {title}\n"
                    f"Urgency: {urgency} | Waiting: {hours_waiting:.0f}h\n"
                    f"Action: Legal Manager may use `/delegate-approve` to unblock."
                )
            elif triggered_stage == 2:
                color = 0xf39c12
                msg = (
                    f"**Stage 2 COO Bottleneck**\n"
                    f"Task `{tsi_id}` — {title}\n"
                    f"Urgency: {urgency} | Waiting: {hours_waiting:.0f}h\n"
                    f"Action: COO approval overdue — please review."
                )
            else:
                color = 0x3498db
                msg = (
                    f"**Stage 1 COO Nudge**\n"
                    f"Task `{tsi_id}` — {title}\n"
                    f"Urgency: {urgency} | Waiting: {hours_waiting:.0f}h\n"
                    f"Action: Pending COO approval in LWW."
                )

            notification_service._send_or_buffer(
                message=msg,
                title=f"📋 COO Bottleneck — Stage {triggered_stage}",
                color=color,
            )

            # Write TSEV audit trail with stage prefix
            tsev_id = str(uuid.uuid4())
            db.execute(
                """INSERT INTO tsev (tsev_id, tsi_id, event_type, emp_id, event_data, created_at)
                   VALUES (?, ?, 'ESCALATION_BOD', 'SYSTEM', ?, ?)""",
                [
                    tsev_id,
                    tsi_id,
                    json.dumps({"notes": note, "stage": triggered_stage, "hours_waiting": hours_waiting}),
                    now.isoformat(),
                ],
            )
            db.commit()
            logger.info("[VGT-03] %s escalated to Stage %d (%.1fh waiting)", tsi_id, triggered_stage, hours_waiting)

    except Exception as e:
        logger.error("[VGT-03] check_coo_bottleneck error: %s", e)


def _remind_pic_status_update():
    """LF414: Remind PICs to update Hiện trạng (Mon & Thu 8:00)."""
    try:
        from src.modules.tsi.repository import tsi_repository
        from src.modules.legal.notification_service import notification_service

        all_tsis = tsi_repository.get_all()
        in_progress = [t for t in all_tsis if t.status.value == "IN_PROGRESS" and t.assigned_to]

        for tsi in in_progress:
            notification_service.notify_deadline_approaching(
                tsi_id=tsi.tsi_id,
                title=f"[Nhắc cập nhật] {tsi.title}",
                due_date=tsi.due_date or "N/A",
                days_remaining=-1,
            )

        logger.info(f"[CRON-LF414] Reminded {len(in_progress)} PICs to update status")
    except Exception as e:
        logger.error(f"[CRON-LF414] Error: {e}")


def _generate_daily_review():
    """LF415: Generate Daily Review data (daily 9:30)."""
    try:
        from src.modules.legal.daily_review_service import daily_review_service

        review = daily_review_service.generate_review()
        summary = review.get("summary", {})
        logger.info(
            f"[CRON-LF415] Daily review: {summary.get('total_active', 0)} active, "
            f"{summary.get('ut1_count', 0)} UT1, {summary.get('overdue_count', 0)} overdue"
        )
    except Exception as e:
        logger.error(f"[CRON-LF415] Error: {e}")


def _remind_manager_not_started():
    """LF412: Remind Manager to review NOT_START tasks (daily 10:00 & 15:00)."""
    try:
        from src.modules.tsi.repository import tsi_repository
        from src.modules.legal.notification_service import notification_service

        all_tsis = tsi_repository.get_all()
        not_started = [t for t in all_tsis if t.status.value == "NOT_START"]

        if not_started:
            titles = ", ".join(t.task_code_display or t.tsi_id for t in not_started[:5])
            notification_service._send_or_buffer(
                message=f"{len(not_started)} task(s) chưa bắt đầu: {titles}",
                title="⚠️ Tasks NOT_START cần review",
                color=0xf39c12,
            )
        logger.info(f"[CRON-LF412] {len(not_started)} NOT_START tasks flagged")
    except Exception as e:
        logger.error(f"[CRON-LF412] Error: {e}")


def _weekly_report_deadline():
    """LF416: Weekly Report deadline reminder (Tue 17:00)."""
    try:
        from src.modules.legal.notification_service import notification_service

        notification_service._send_or_buffer(
            message="Deadline nộp Weekly Report là 17h hôm nay (Thứ 3). Vui lòng submit trước hạn.",
            title="📋 Deadline Weekly Report",
            color=0xe74c3c,
        )
        logger.info("[CRON-LF416] Weekly report deadline reminder sent")
    except Exception as e:
        logger.error(f"[CRON-LF416] Error: {e}")


def _monthly_review_trigger():
    """LF418: Trigger Monthly Review (last day of month)."""
    try:
        from src.modules.legal.notification_service import notification_service

        month = datetime.utcnow().strftime("%Y-%m")
        notification_service._send_or_buffer(
            message=f"Monthly Review tháng {month} đã sẵn sàng. Vui lòng kiểm tra KPI và alignment.",
            title="📊 Monthly Review Ready",
            color=0x3498db,
        )
        logger.info(f"[CRON-LF418] Monthly review trigger for {month}")
    except Exception as e:
        logger.error(f"[CRON-LF418] Error: {e}")


def _sla_breach_check():
    """AP §8.1 item 6: SLA breach check every 30 minutes.

    Escalation path:
    - T+2h: assign supporter
    - T+4h: notify manager
    - T+8h: escalate to BOD (for UT1)
    """
    try:
        from src.modules.tsi.repository import tsi_repository
        from src.modules.legal.notification_service import notification_service
        from src.modules.legal.status_update_service import status_update_service

        all_tsis = tsi_repository.get_all()
        now = datetime.utcnow()
        breaches = []

        for tsi in all_tsis:
            if tsi.status.value not in ("IN_PROGRESS", "NOT_START"):
                continue
            if not tsi.due_date:
                continue

            try:
                due = datetime.fromisoformat(tsi.due_date)
            except (ValueError, TypeError):
                continue

            if now <= due:
                continue

            overdue_hours = (now - due).total_seconds() / 3600
            breaches.append({
                "tsi_id": tsi.tsi_id,
                "title": tsi.title,
                "assigned_to": tsi.assigned_to,
                "urgency": getattr(tsi, "urgency_level", None),
                "overdue_hours": round(overdue_hours, 1),
            })

            # Escalation path
            if overdue_hours >= 8 and getattr(tsi, "urgency_level", None) == "UT1":
                notification_service.notify_escalation(
                    tsi_id=tsi.tsi_id, title=tsi.title,
                    description=f"SLA breach: {overdue_hours:.0f}h overdue (UT1)",
                    escalate_to="BOD",
                )
            elif overdue_hours >= 4:
                notification_service._send_or_buffer(
                    message=f"Task `{tsi.tsi_id}` — {tsi.title} is {overdue_hours:.0f}h overdue. Manager action needed.",
                    title="⚠️ SLA Breach — Manager Alert",
                    color=0xe74c3c,
                )
            elif overdue_hours >= 2:
                notification_service._send_or_buffer(
                    message=f"Task `{tsi.tsi_id}` — {tsi.title} is {overdue_hours:.0f}h overdue. Consider assigning supporter.",
                    title="🔔 SLA Approaching — Supporter Needed",
                    color=0xf39c12,
                )

        if breaches:
            logger.info(f"[CRON-SLA] {len(breaches)} SLA breaches detected")
        else:
            logger.debug("[CRON-SLA] No SLA breaches")

    except Exception as e:
        logger.error(f"[CRON-SLA] Error: {e}")


def _check_arl_r03_threshold():
    """AP §1.4.1 Governance: Check R03 fallback threshold weekly.

    If >20% of tasks in the past week fell to R03 catch-all → Discord notify ARL Owner.
    """
    try:
        from src.modules.arl.repository import arl_repository
        from src.modules.legal.notification_service import notification_service

        one_week_ago = (datetime.utcnow() - timedelta(days=7)).isoformat()
        stats = arl_repository.count_r03_fallbacks(one_week_ago)

        ratio = stats["ratio"]
        if ratio > 20:
            notification_service._send_or_buffer(
                message=(
                    f"**ARL R03 Fallback Alert**\n"
                    f"Past 7 days: {stats['r03_count']}/{stats['total_count']} tasks ({ratio:.1f}%) "
                    f"fell to R03 catch-all.\n"
                    f"Threshold: 20%\n"
                    f"Action: Review ARL rules and add specific matching rules."
                ),
                title="🚨 ARL R03 Threshold Exceeded",
                color=0xe74c3c,
            )
            logger.warning(f"[CRON-R03] R03 fallback ratio {ratio:.1f}% exceeds 20% threshold")
        else:
            logger.info(f"[CRON-R03] R03 fallback ratio {ratio:.1f}% — OK")

    except Exception as e:
        logger.error(f"[CRON-R03] Error: {e}")


def sync_sheets_daily():
    """Daily 7h: sync NOWA200 queue + Voi Tổng + Monthly KPI to Google Sheets."""
    try:
        from src.config.database import get_db
        from src.modules.legal.sheets_service import sheets_service

        if not sheets_service._is_configured():
            logger.info("[CRON-SHEETS] GSHEET_A200_ID not set — skipping daily sync")
            return

        db = get_db()
        result = sheets_service.sync_all(db)
        queue_count = result.get("queue", {}).get("synced", 0)
        vgt_count = result.get("vgt", {}).get("synced", 0)
        logger.info(f"[CRON-SHEETS] Daily sync done — queue:{queue_count} rows, vgt:{vgt_count} rows")
    except Exception as e:
        logger.error(f"[CRON-SHEETS] Daily sync error: {e}")


def setup_scheduler(app=None):
    """
    Initialize APScheduler with LF410 cron jobs.

    Call this during app startup. If APScheduler is not installed,
    logs a warning and returns None (graceful degradation).
    """
    try:
        from apscheduler.schedulers.background import BackgroundScheduler
        from apscheduler.triggers.cron import CronTrigger
        from apscheduler.triggers.interval import IntervalTrigger
    except ImportError:
        logger.warning(
            "[SCHEDULER] APScheduler not installed. Cron jobs disabled. "
            "Install with: pip install apscheduler"
        )
        return None

    scheduler = BackgroundScheduler(timezone="Asia/Ho_Chi_Minh")

    # LF414: Nhắc PIC cập nhật Hiện trạng — Mon & Thu 8:00 (AP §8.1, CLAUDE.md §2.6)
    scheduler.add_job(
        _remind_pic_status_update,
        CronTrigger(day_of_week="mon,thu", hour=8, minute=0),
        id="lf414_remind_status",
        name="LF414: Remind PIC status update",
    )

    # LF415: Generate Daily Review — daily 9:30
    scheduler.add_job(
        _generate_daily_review,
        CronTrigger(hour=9, minute=30),
        id="lf415_daily_review",
        name="LF415: Generate daily review",
    )

    # LF412: Nhắc Manager review NOT_START — daily 10:00
    scheduler.add_job(
        _remind_manager_not_started,
        CronTrigger(hour=10, minute=0),
        id="lf412_remind_not_started_morning",
        name="LF412: Remind manager NOT_START (morning)",
    )

    # LF412: Nhắc Manager review NOT_START — daily 15:00
    scheduler.add_job(
        _remind_manager_not_started,
        CronTrigger(hour=15, minute=0),
        id="lf412_remind_not_started_afternoon",
        name="LF412: Remind manager NOT_START (afternoon)",
    )

    # LF416: Weekly Report deadline — Tue 17:00
    scheduler.add_job(
        _weekly_report_deadline,
        CronTrigger(day_of_week="tue", hour=17, minute=0),
        id="lf416_weekly_deadline",
        name="LF416: Weekly report deadline",
    )

    # LF418: Monthly Review — last day of month 9:00
    scheduler.add_job(
        _monthly_review_trigger,
        CronTrigger(day="last", hour=9, minute=0),
        id="lf418_monthly_review",
        name="LF418: Monthly review trigger",
    )

    # AP §8.1 item 6: SLA breach check — every 30 minutes
    scheduler.add_job(
        _sla_breach_check,
        IntervalTrigger(minutes=30),
        id="sla_breach_check",
        name="SLA: Breach check every 30min",
    )

    # AP §1.4.1: R03 threshold governance — weekly Monday 9:00
    scheduler.add_job(
        _check_arl_r03_threshold,
        CronTrigger(day_of_week="mon", hour=9, minute=0),
        id="arl_r03_threshold",
        name="ARL: R03 threshold governance check",
    )

    # VGT-02: System inactivity alert — hourly
    scheduler.add_job(
        check_system_inactivity,
        IntervalTrigger(hours=1),
        id="vgt02_inactivity_check",
        name="VGT-02: System inactivity alert",
        coalesce=True,
        misfire_grace_time=60,
    )

    # VGT-03: COO bottleneck escalation — hourly
    scheduler.add_job(
        check_coo_bottleneck,
        IntervalTrigger(hours=1),
        id="vgt03_bottleneck_check",
        name="VGT-03: COO bottleneck escalation",
        coalesce=True,
        misfire_grace_time=60,
    )

    # Google Sheets daily sync — 7h00 daily
    scheduler.add_job(
        sync_sheets_daily,
        CronTrigger(hour=7, minute=0),
        id="sheets_daily_sync",
        name="Google Sheets: daily sync NOWA200 + VGT + KPI",
        coalesce=True,
        misfire_grace_time=300,
    )

    scheduler.start()
    logger.info("[SCHEDULER] APScheduler started with 11 LF410+VGT+Sheets cron jobs")

    return scheduler


def get_scheduled_jobs(scheduler) -> list[dict]:
    """Get list of scheduled jobs for debugging/admin."""
    if scheduler is None:
        return []
    return [
        {
            "id": job.id,
            "name": job.name,
            "next_run": str(job.next_run_time) if job.next_run_time else None,
            "trigger": str(job.trigger),
        }
        for job in scheduler.get_jobs()
    ]
