"""Quarterly Alignment Service — Strategic alignment with VGT goals.

Per CLAUDE.md §2.3, QuarterlyAlignmentService (P2):
- Generate quarterly alignment review
- Link VGT goals to monthly KPIs
- Calculate quarterly KPI
- Auto-generate recommendations
"""

import logging
from datetime import datetime
from typing import Dict, List, Optional, Any

logger = logging.getLogger(__name__)


def _get_quarter_for_month(month: int) -> str:
    """Map month (1-12) to quarter (Q1-Q4)."""
    if month in (1, 2, 3):
        return "Q1"
    elif month in (4, 5, 6):
        return "Q2"
    elif month in (7, 8, 9):
        return "Q3"
    else:
        return "Q4"


class QuarterlyAlignmentService:
    """Service for generating quarterly alignment and KPI reports."""

    def generate_alignment(self, year: int, quarter: str) -> Dict[str, Any]:
        """
        Generate quarterly alignment review linking VGT goals and monthly KPIs.

        Args:
            year: Year (e.g., 2026)
            quarter: Quarter code (Q1, Q2, Q3, Q4)

        Returns:
            Dict with:
            - period: "2026-Q2" format
            - vgt_goals: List of VGT goals for this quarter
            - monthly_data: List of 3 months' KPI data
            - quarterly_kpi: Aggregated quarterly metrics
            - vgt_alignment: How monthly performance aligned with VGT goals
            - recommendations: Action items for next quarter
        """
        from src.modules.vgt.repository import vgt_repository
        from src.modules.legal.monthly_review_service import monthly_review_service

        # Validate quarter
        if quarter not in ("Q1", "Q2", "Q3", "Q4"):
            raise ValueError(f"Invalid quarter: {quarter}")

        # Map quarter to months
        quarter_months = {
            "Q1": (1, 2, 3),
            "Q2": (4, 5, 6),
            "Q3": (7, 8, 9),
            "Q4": (10, 11, 12),
        }
        months = quarter_months[quarter]

        # Fetch VGT goals for this quarter (AP §1.4.4 schema)
        period_value = f"{year}-{quarter}"
        vgt_goals = vgt_repository.get_by_period("QUARTERLY", period_value)

        # Generate monthly reviews for each month in the quarter
        monthly_data = []
        for month in months:
            try:
                review = monthly_review_service.generate_review(year, month)
                monthly_data.append(review)
            except Exception as e:
                logger.warning(f"Failed to generate review for {year}-{month:02d}: {e}")
                monthly_data.append({
                    "month_period": f"{year:04d}-{month:02d}",
                    "task_metrics": {},
                    "error": str(e),
                })

        # Calculate quarterly KPI
        quarterly_kpi = self._aggregate_quarterly_kpi(monthly_data)

        # Evaluate VGT alignment
        vgt_alignment = self._evaluate_vgt_alignment(vgt_goals, quarterly_kpi)

        # Generate recommendations
        recommendations = self._generate_quarterly_recommendations(
            quarterly_kpi, vgt_goals, vgt_alignment
        )

        return {
            "period": f"{year}-{quarter}",
            "year": year,
            "quarter": quarter,
            "vgt_goals": [
                {
                    "vgt_id": g.vgt_id,
                    "vgt_code": g.vgt_code,
                    "legal_group": g.legal_group,
                    "status": g.status.value if hasattr(g.status, 'value') else g.status,
                    "goal_count": g.goal_count,
                    "actual_count": g.actual_count,
                    "alignment_score": g.alignment_score,
                    "notes": g.notes,
                }
                for g in vgt_goals
            ],
            "monthly_data": monthly_data,
            "quarterly_kpi": quarterly_kpi,
            "vgt_alignment": vgt_alignment,
            "recommendations": recommendations,
        }

    def _aggregate_quarterly_kpi(self, monthly_data: List[Dict]) -> Dict[str, Any]:
        """Aggregate monthly data into quarterly KPI."""
        if not monthly_data:
            return {
                "total_created": 0,
                "total_completed": 0,
                "completion_rate": 0.0,
                "avg_sla_percentage": 0.0,
                "ut1_count": 0,
                "blocker_count": 0,
            }

        total_created = 0
        total_completed = 0
        total_sla_pct = 0
        total_ut1 = 0
        total_blockers = 0
        months_with_data = 0

        for month in monthly_data:
            if "error" in month:
                continue

            metrics = month.get("task_metrics", {})
            total_created += metrics.get("created", 0)
            total_completed += metrics.get("completed", 0)

            sla = month.get("sla_metrics", {})
            total_sla_pct += sla.get("percentage", 0)

            urgency = month.get("by_urgency", {})
            total_ut1 += urgency.get("UT1", 0)

            blockers = month.get("blocker_metrics", {})
            total_blockers += blockers.get("count", 0)

            months_with_data += 1

        # Calculate averages
        completion_rate = (total_completed / total_created * 100) if total_created > 0 else 0.0
        avg_sla = (total_sla_pct / months_with_data) if months_with_data > 0 else 0.0

        return {
            "total_created": total_created,
            "total_completed": total_completed,
            "completion_rate": round(completion_rate, 2),
            "avg_sla_percentage": round(avg_sla, 2),
            "ut1_count": total_ut1,
            "blocker_count": total_blockers,
            "months_tracked": months_with_data,
        }

    def _evaluate_vgt_alignment(self, vgt_goals: List, quarterly_kpi: Dict) -> Dict[str, Any]:
        """Evaluate how quarterly performance aligns with VGT goals (AP §1.4.4 schema)."""
        if not vgt_goals:
            return {
                "total_goals": 0,
                "aligned_count": 0,
                "alignment_score": 0.0,
                "summary": "No VGT goals defined for this quarter",
            }

        aligned_count = 0
        total_alignment = 0.0
        for goal in vgt_goals:
            # Use compute_alignment_score() from VGT model
            score = goal.compute_alignment_score() if hasattr(goal, 'compute_alignment_score') else goal.alignment_score
            total_alignment += score
            if score >= 80:  # Goal considered aligned if ≥80% achieved
                aligned_count += 1

        alignment_score = (total_alignment / len(vgt_goals)) if vgt_goals else 0.0

        summary = ""
        if alignment_score >= 90:
            summary = "Excellent alignment — VGT goals on track"
        elif alignment_score >= 70:
            summary = "Good alignment — Most VGT goals on track, monitor a few"
        elif alignment_score >= 50:
            summary = "Moderate alignment — Some VGT goals at risk"
        else:
            summary = "Low alignment — Many VGT goals behind schedule"

        return {
            "total_goals": len(vgt_goals),
            "aligned_count": aligned_count,
            "alignment_score": round(alignment_score, 2),
            "summary": summary,
        }

    def _generate_quarterly_recommendations(
        self,
        quarterly_kpi: Dict,
        vgt_goals: List,
        vgt_alignment: Dict
    ) -> List[str]:
        """Generate recommendations for next quarter based on performance."""
        recommendations = []

        # Recommendation 1: Completion rate
        completion_rate = quarterly_kpi.get("completion_rate", 0)
        if completion_rate < 80:
            recommendations.append(
                f"Completion rate is {completion_rate:.1f}%. Target 85%+. "
                "Review resource capacity and prioritization for next quarter."
            )

        # Recommendation 2: SLA performance
        sla_pct = quarterly_kpi.get("avg_sla_percentage", 0)
        if sla_pct < 85:
            recommendations.append(
                f"Average SLA: {sla_pct:.1f}%. Implement SLA improvement initiative "
                "for next quarter."
            )

        # Recommendation 3: UT1 handling
        ut1_count = quarterly_kpi.get("ut1_count", 0)
        if ut1_count > 20:
            recommendations.append(
                f"High volume of UT1 tasks ({ut1_count}). Consider staffing adjustment "
                "or process optimization for urgency handling."
            )

        # Recommendation 4: Blocker resolution
        blocker_count = quarterly_kpi.get("blocker_count", 0)
        if blocker_count > 5:
            recommendations.append(
                f"{blocker_count} blockers reported. Establish blocker resolution SLA "
                "for next quarter."
            )

        # Recommendation 5: VGT alignment
        alignment_score = vgt_alignment.get("alignment_score", 0)
        if alignment_score < 70:
            recommendations.append(
                f"VGT alignment score: {alignment_score:.1f}%. "
                "Revisit goal definitions and execution strategy for next quarter."
            )

        return recommendations


quarterly_alignment_service = QuarterlyAlignmentService()
