"""
Community Forum API Views
Week 14: Community Forum & Peer Support Center
Enforces authentication and author/admin authorization for posts,
threaded comments, and content moderation.
"""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework import status
from api.responses import success_response, error_response
from api.serializers.community_serializers import (
    CommunityPostSerializer,
    CommunityPostDetailSerializer,
    CommunityCommentSerializer,
    CreateCommunityPostSerializer,
    CreateCommunityCommentSerializer,
    ModerateCommunityPostSerializer,
)
from api.services.community_service import CommunityService


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def community_posts_list_create_view(request):
    """
    GET  /api/v1/community/posts/ - List community posts with filtering
    POST /api/v1/community/posts/ - Create a new community post
    """
    if request.method == 'GET':
        category = request.query_params.get('category')
        search = request.query_params.get('search')
        status_filter = request.query_params.get('status')

        posts = CommunityService.get_posts(
            user=request.user,
            category=category,
            search=search,
            status_filter=status_filter,
        )
        serializer = CommunityPostSerializer(posts, many=True, context={'request': request})
        return success_response(
            data=serializer.data,
            meta={"count": len(serializer.data)}
        )

    elif request.method == 'POST':
        serializer = CreateCommunityPostSerializer(data=request.data)
        if not serializer.is_valid():
            return error_response(
                message="Invalid community post data.",
                status_code=status.HTTP_400_BAD_REQUEST,
                details=serializer.errors
            )

        post = CommunityService.create_post(request.user, serializer.validated_data)
        out_serializer = CommunityPostSerializer(post, context={'request': request})
        return success_response(
            data=out_serializer.data,
            message="Community post published successfully.",
            status_code=status.HTTP_201_CREATED
        )


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def community_post_detail_view(request, pk):
    """
    GET    /api/v1/community/posts/<pk>/ - Retrieve post details with nested comments
    PUT    /api/v1/community/posts/<pk>/ - Update post title/category/content (Owner/Admin)
    PATCH  /api/v1/community/posts/<pk>/ - Partial update (Owner/Admin)
    DELETE /api/v1/community/posts/<pk>/ - Delete post (Owner/Admin)
    """
    if request.method == 'GET':
        post = CommunityService.get_post_by_id(pk, user=request.user)
        serializer = CommunityPostDetailSerializer(post, context={'request': request})
        return success_response(data=serializer.data)

    elif request.method in ['PUT', 'PATCH']:
        serializer = CreateCommunityPostSerializer(data=request.data, partial=(request.method == 'PATCH'))
        if not serializer.is_valid():
            return error_response(
                message="Invalid update data for post.",
                status_code=status.HTTP_400_BAD_REQUEST,
                details=serializer.errors
            )

        updated_post = CommunityService.update_post(pk, request.user, serializer.validated_data)
        out_serializer = CommunityPostDetailSerializer(updated_post, context={'request': request})
        return success_response(
            data=out_serializer.data,
            message="Community post updated successfully."
        )

    elif request.method == 'DELETE':
        CommunityService.delete_post(pk, request.user)
        return success_response(
            data={"id": pk},
            message="Community post deleted successfully."
        )


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def community_post_comments_list_create_view(request, post_id):
    """
    GET  /api/v1/community/posts/<post_id>/comments/ - List comments on post
    POST /api/v1/community/posts/<post_id>/comments/ - Reply to post
    """
    if request.method == 'GET':
        post = CommunityService.get_post_by_id(post_id, user=request.user)
        serializer = CommunityCommentSerializer(post.comments.all(), many=True, context={'request': request})
        return success_response(
            data=serializer.data,
            meta={"count": len(serializer.data)}
        )

    elif request.method == 'POST':
        serializer = CreateCommunityCommentSerializer(data=request.data)
        if not serializer.is_valid():
            return error_response(
                message="Invalid comment data.",
                status_code=status.HTTP_400_BAD_REQUEST,
                details=serializer.errors
            )

        comment = CommunityService.add_comment(
            post_id,
            request.user,
            serializer.validated_data['content']
        )
        out_serializer = CommunityCommentSerializer(comment, context={'request': request})
        return success_response(
            data=out_serializer.data,
            message="Reply submitted successfully.",
            status_code=status.HTTP_201_CREATED
        )


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def community_comment_detail_view(request, pk):
    """
    DELETE /api/v1/community/comments/<pk>/ - Delete a comment (Owner/Admin)
    """
    CommunityService.delete_comment(pk, request.user)
    return success_response(
        data={"id": pk},
        message="Comment deleted successfully."
    )


@api_view(['GET'])
@permission_classes([AllowAny])
def community_categories_view(request):
    """
    GET /api/v1/community/categories/ - List forum topic categories with counts
    """
    categories = CommunityService.get_categories()
    return success_response(
        data=categories,
        meta={"count": len(categories)}
    )


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def community_moderate_post_view(request, pk):
    """
    PATCH /api/v1/community/posts/<pk>/moderate/ - Moderate post status (Admin/Specialist)
    """
    serializer = ModerateCommunityPostSerializer(data=request.data)
    if not serializer.is_valid():
        return error_response(
            message="Invalid moderation status.",
            status_code=status.HTTP_400_BAD_REQUEST,
            details=serializer.errors
        )

    post = CommunityService.moderate_post(
        pk,
        request.user,
        serializer.validated_data['moderation_status']
    )
    out_serializer = CommunityPostSerializer(post, context={'request': request})
    return success_response(
        data=out_serializer.data,
        message=f"Post status updated to {post.moderation_status}."
    )
