"""Serializers package for API v1."""

from .child_serializers import ChildSerializer, ChildCreateSerializer
from .activity_serializers import ActivitySerializer
from .behavior_serializers import BehaviorLogSerializer
from .activity_log_serializers import ActivityLogSerializer
from .auth_serializers import UserRegistrationSerializer, UserLoginSerializer, UserProfileSerializer
from .ai_serializers import AIChatRequestSerializer, AIInteractionSerializer
from .report_serializers import ReportSerializer, GenerateReportRequestSerializer
from .specialist_serializers import (
    SpecialistDirectorySerializer,
    SpecialistAssignmentSerializer,
    CreateAssignmentRequestSerializer,
    UpdateAssignmentApprovalSerializer,
)
from .community_serializers import (
    CommunityPostSerializer,
    CommunityPostDetailSerializer,
    CommunityCommentSerializer,
    CreateCommunityPostSerializer,
    CreateCommunityCommentSerializer,
    ModerateCommunityPostSerializer,
)

__all__ = [
    'ChildSerializer',
    'ChildCreateSerializer',
    'ActivitySerializer',
    'BehaviorLogSerializer',
    'ActivityLogSerializer',
    'UserRegistrationSerializer',
    'UserLoginSerializer',
    'UserProfileSerializer',
    'AIChatRequestSerializer',
    'AIInteractionSerializer',
    'ReportSerializer',
    'GenerateReportRequestSerializer',
    'SpecialistDirectorySerializer',
    'SpecialistAssignmentSerializer',
    'CreateAssignmentRequestSerializer',
    'UpdateAssignmentApprovalSerializer',
    'CommunityPostSerializer',
    'CommunityPostDetailSerializer',
    'CommunityCommentSerializer',
    'CreateCommunityPostSerializer',
    'CreateCommunityCommentSerializer',
    'ModerateCommunityPostSerializer',
]
