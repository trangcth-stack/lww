"""VGT escalation thresholds — VGT-02 inactivity + VGT-03 bottleneck.

Decision A5 (eng review): per-urgency lookback prevents UT1 over-suppression.
All values in hours.
"""

# Stage 1/2/3 Discord alert triggers (hours of WAITING_APPROVAL inactivity)
# Stage 1 = first nudge, Stage 2 = stronger nudge, Stage 3 = delegate path
ESCALATION_THRESHOLDS: dict[str, dict[int, int]] = {
    "UT1": {1: 4, 2: 8, 3: 24},
    "UT2": {1: 8, 2: 16, 3: 48},
    "UT3": {1: 24, 2: 48, 3: 168},
}

# Hours in which the same stage won't re-alert (per-urgency suppression window)
LOOKBACK_HOURS: dict[str, int] = {
    "UT1": 48,
    "UT2": 96,
    "UT3": 336,
}

# Max hours allowed for vacation_mode_until from now (D4 eng review)
VACATION_MODE_MAX_DAYS = 30

# Stage label prefix used in TSEV notes — exact match required by already_escalated()
STAGE_PREFIXES: dict[int, str] = {
    1: "Stage 1: ",
    2: "Stage 2: ",
    3: "Stage 3: ",
}
# Delegation note prefix — distinct from Stage 3 so already_escalated() doesn't lock out
DELEGATE_NOTE_PREFIX = "Stage 3 delegated: "

# Allowed placeholder names in manager_context templates (D5 eng review)
ALLOWED_TEMPLATE_PLACEHOLDERS = frozenset({
    "days_remaining",
    "country",
    "task_code",
    "deadline",
    "pic_name",
})

# Batch approve cap (D3 eng review)
MAX_BATCH_SIZE = 20
