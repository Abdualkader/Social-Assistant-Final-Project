        cls.verify_child_access(user, child)

        # 1. Establish Timeframe
        now = timezone.now()
        start_date = None
        if days and days > 0:
            start_date = now - timedelta(days=days)

        # 2. Query Activity Logs
        activity_qs = ActivityLog.objects.filter(child=child).select_related('activity')
        if start_date:
            activity_qs = activity_qs.filter(
                Q(completed_at__gte=start_date) |
                Q(assigned_at__gte=start_date)
            )

        # 3. Query Behavior Logs
        behavior_qs = BehaviorLog.objects.filter(child=child)
        if start_date:
            behavior_qs = behavior_qs.filter(timestamp__gte=start_date)

        # 4. Activity Calculations
        activities_data = cls._calculate_activity_metrics(activity_qs, start_date, now)

        # 5. Behavior Calculations
        behaviors_data = cls._calculate_behavior_metrics(behavior_qs, start_date, now)

        # 6. Overall Developmental Trend & Status Synthesis
        developmental_trend = cls._compute_overall_trend(activities_data, behaviors_data)

