        cls.verify_child_access(user, child)

        # 1. Fetch structured analytics metrics
        analytics = AnalyticsService.get_child_analytics(user, child_id, days=days)

        # 2. Synthesize Narrative Report Content
        report_content = cls._generate_narrative_content(child, reporting_period, analytics, qualitative_notes, user)

        # 3. Store snapshot of summary metrics
        summary_metrics = {
            "timeframe_days": days,
            "activities": analytics["activities_summary"],
            "behaviors": analytics["behaviors_summary"],
            "developmental_trend": analytics["developmental_trend"],
            "generated_by": {
                "id": user.id,
                "name": user.get_full_name() or user.username,
                "role": user.role,
            }
        }

        # 4. Save to Database
        report = Report.objects.create(
            child=child,
            reporting_period=reporting_period.strip(),
            report_content=report_content,
            summary_metrics=summary_metrics,
        )

        return report
