"""
Report Serializers
Week 12: Automated Progress Report Generation
Serializers for progress reports and report generation requests.
"""

from rest_framework import serializers
from core.models import Report


class ReportSerializer(serializers.ModelSerializer):
    """
    Detailed serializer for Report entity.
    """
    child_name = serializers.CharField(source='child.name', read_only=True)
    child_age = serializers.IntegerField(source='child.age', read_only=True)
    child_diagnosis = serializers.CharField(source='child.get_diagnosis_info_display', read_only=True)
    parent_name = serializers.SerializerMethodField()

    class Meta:
        model = Report
        fields = [
            'id',
            'child',
            'child_name',
            'child_age',
            'child_diagnosis',
            'parent_name',
            'reporting_period',
            'report_content',
            'summary_metrics',
            'generated_at',
        ]
        read_only_fields = ['id', 'generated_at', 'summary_metrics']

    def get_parent_name(self, obj):
        parent = obj.child.parent
        return parent.get_full_name() or parent.username


class GenerateReportRequestSerializer(serializers.Serializer):
    """
    Request payload validator for creating / synthesizing a progress report.
    """
    child_id = serializers.IntegerField(required=False, min_value=1, help_text="Child ID (optional if specified in URL)")
    reporting_period = serializers.CharField(
        max_length=150,
        required=True,
        help_text="e.g. 'Weekly Report: Nov 9 - Nov 16, 2026' or 'Monthly Summary: November 2026'"
    )
    qualitative_notes = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=3000,
        default="",
        help_text="Optional custom clinical or caregiver observations"
    )
    days = serializers.IntegerField(
        required=False,
        default=30,
        min_value=1,
        max_value=365,
        help_text="Timeframe window in days to aggregate analytics from (default: 30 days)"
    )

    def validate_reporting_period(self, value):
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise serializers.ValidationError("Reporting period description must be at least 3 characters long.")
        return cleaned
