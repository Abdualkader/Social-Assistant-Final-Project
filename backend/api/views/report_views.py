"""
Report Views Module
Week 12: Automated Progress Report Generation
Endpoints for querying, creating, and viewing periodic progress reports.
"""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from api.services.report_service import ReportService
from api.serializers.report_serializers import ReportSerializer, GenerateReportRequestSerializer
from api.responses import success_response, error_response


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def child_reports_list_create_view(request, child_id):
    """
    GET  /api/v1/children/{child_id}/reports/ - List all progress reports for a child
    POST /api/v1/children/{child_id}/reports/ - Generate a new synthesized report
    """
    if request.method == 'GET':
        reports = ReportService.get_child_reports(request.user, child_id)
        serializer = ReportSerializer(reports, many=True)
        return success_response(
            data=serializer.data,
            message="Child progress reports retrieved successfully."
        )

    # POST: Generate Report
    serializer = GenerateReportRequestSerializer(data=request.data)
    if not serializer.is_valid():
        return error_response(
            message="Validation failed for report generation.",
            details=serializer.errors,
            status_code=status.HTTP_400_BAD_REQUEST
        )

    validated = serializer.validated_data
    reporting_period = validated["reporting_period"]
    qualitative_notes = validated.get("qualitative_notes", "")
    days = validated.get("days", 30)

    report = ReportService.generate_report(
        user=request.user,
        child_id=child_id,
        reporting_period=reporting_period,
        qualitative_notes=qualitative_notes,
        days=days
    )

    out_serializer = ReportSerializer(report)
    return success_response(
        data=out_serializer.data,
        message=f"Progress report generated successfully for {report.child.name}.",
        status_code=status.HTTP_201_CREATED
    )


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def reports_list_create_view(request):
    """
    GET  /api/v1/reports/ - List all reports accessible to user
    POST /api/v1/reports/ - Generate report by specifying child_id in body
    """
    if request.method == 'GET':
        reports = ReportService.get_all_reports(request.user)
        serializer = ReportSerializer(reports, many=True)
        return success_response(
            data=serializer.data,
            message="Progress reports catalog retrieved successfully."
        )

    # POST
    serializer = GenerateReportRequestSerializer(data=request.data)
    if not serializer.is_valid():
        return error_response(
            message="Validation failed for report generation.",
            details=serializer.errors,
            status_code=status.HTTP_400_BAD_REQUEST
        )

    validated = serializer.validated_data
    child_id = validated.get("child_id")
    if not child_id:
        return error_response(
            message="child_id is required in request body when generating via /api/v1/reports/.",
            status_code=status.HTTP_400_BAD_REQUEST
        )

    report = ReportService.generate_report(
        user=request.user,
        child_id=child_id,
        reporting_period=validated["reporting_period"],
        qualitative_notes=validated.get("qualitative_notes", ""),
        days=validated.get("days", 30)
    )

    out_serializer = ReportSerializer(report)
    return success_response(
        data=out_serializer.data,
        message=f"Progress report generated successfully for {report.child.name}.",
        status_code=status.HTTP_201_CREATED
    )


@api_view(['GET', 'DELETE'])
@permission_classes([IsAuthenticated])
def report_detail_view(request, pk):
    """
    GET    /api/v1/reports/{id}/ - Retrieve detailed single progress report
    DELETE /api/v1/reports/{id}/ - Delete progress report (Parent or Admin)
    """
    if request.method == 'GET':
        report = ReportService.get_report_by_id(request.user, pk)
        serializer = ReportSerializer(report)
        return success_response(
            data=serializer.data,
            message="Progress report retrieved successfully."
        )

    if request.method == 'DELETE':
        ReportService.delete_report(request.user, pk)
        return success_response(
            data={"id": pk, "deleted": True},
            message="Progress report deleted successfully."
        )
