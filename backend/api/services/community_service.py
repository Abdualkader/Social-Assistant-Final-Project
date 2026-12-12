"""
Community Service
Week 14: Community Forum & Peer Support Center
Encapsulates business logic, search, category aggregations, and moderation
for community discussions.
"""

from django.db.models import Q, Count
from rest_framework.exceptions import NotFound, PermissionDenied
from core.models import CommunityPost, CommunityComment, User


class CommunityService:
    """
    Service layer managing community discussions, comments, and moderation.
    """

    STANDARD_CATEGORIES = [
        "Sensory Regulation / تنظيم الحواس",
        "Daily Routines / الروتين اليومي",
        "Communication & Speech / التواصل والتخاطب",
        "School & Learning / التعليم والدمج",
        "Behavioral Strategies / السلوكيات الإيجابية",
        "General Support & Experiences / تجارب ودعم",
    ]

    @staticmethod
    def get_posts(user=None, category=None, search=None, status_filter=None):
        """
        Retrieves filtered community posts.
        Non-admins only see approved posts and their own pending posts.
        """
        qs = CommunityPost.objects.select_related('author').prefetch_related('comments__author')

        # Moderation status filtering
        is_admin = bool(user and user.is_authenticated and user.role == User.Role.ADMINISTRATOR)
        if not is_admin:
            if user and user.is_authenticated:
                qs = qs.filter(
                    Q(moderation_status=CommunityPost.ModerationStatus.APPROVED) |
                    Q(author=user)
                )
            else:
                qs = qs.filter(moderation_status=CommunityPost.ModerationStatus.APPROVED)
        elif status_filter:
            qs = qs.filter(moderation_status=status_filter)

        # Category filter
        if category and category.lower() != 'all':
            qs = qs.filter(category__iexact=category)

        # Keyword search filter
        if search and search.strip():
            query = search.strip()
            qs = qs.filter(
                Q(title__icontains=query) |
                Q(content__icontains=query) |
                Q(category__icontains=query)
            )

        return qs.order_by('-created_at')

    @staticmethod
    def get_post_by_id(post_id, user=None):
        """
        Retrieves a single community post with comments.
        Enforces moderation visibility rules.
        """
        try:
            post = CommunityPost.objects.select_related('author').prefetch_related('comments__author').get(pk=post_id)
        except CommunityPost.DoesNotExist:
            raise NotFound("Community post not found.")

        is_admin = bool(user and user.is_authenticated and user.role == User.Role.ADMINISTRATOR)
        is_author = bool(user and user.is_authenticated and post.author_id == user.id)

        if post.moderation_status != CommunityPost.ModerationStatus.APPROVED and not is_admin and not is_author:
            raise NotFound("Community post not found or is pending review.")

        return post

    @staticmethod
    def create_post(user, validated_data):
        """
        Creates a new community discussion post.
        """
        post = CommunityPost.objects.create(
            author=user,
            category=validated_data['category'],
            title=validated_data['title'],
            content=validated_data['content'],
            moderation_status=CommunityPost.ModerationStatus.APPROVED,
        )
        return post

    @staticmethod
    def update_post(post_id, user, validated_data):
        """
        Updates an existing post. Only author or administrator can edit.
        """
        post = CommunityService.get_post_by_id(post_id, user=user)

        is_admin = user.role == User.Role.ADMINISTRATOR
        if post.author_id != user.id and not is_admin:
            raise PermissionDenied("You do not have permission to edit this post.")

        if 'title' in validated_data:
            post.title = validated_data['title']
        if 'content' in validated_data:
            post.content = validated_data['content']
        if 'category' in validated_data:
            post.category = validated_data['category']

        post.save()
        return post

    @staticmethod
    def delete_post(post_id, user):
        """
        Deletes a community post. Only author or administrator can delete.
        """
        post = CommunityService.get_post_by_id(post_id, user=user)

        is_admin = user.role == User.Role.ADMINISTRATOR
        if post.author_id != user.id and not is_admin:
            raise PermissionDenied("You do not have permission to delete this post.")

        post.delete()
        return True

    @staticmethod
    def add_comment(post_id, user, content):
        """
        Adds a reply comment to a community post.
        """
        post = CommunityService.get_post_by_id(post_id, user=user)
        comment = CommunityComment.objects.create(
            post=post,
            author=user,
            content=content.strip()
        )
        return comment

    @staticmethod
    def delete_comment(comment_id, user):
        """
        Deletes a comment. Only author or administrator can delete.
        """
        try:
            comment = CommunityComment.objects.select_related('post', 'author').get(pk=comment_id)
        except CommunityComment.DoesNotExist:
            raise NotFound("Comment not found.")

        is_admin = user.role == User.Role.ADMINISTRATOR
        if comment.author_id != user.id and not is_admin:
            raise PermissionDenied("You do not have permission to delete this comment.")

        comment.delete()
        return True

    @staticmethod
    def moderate_post(post_id, user, moderation_status):
        """
        Allows administrators or specialists to moderate a post.
        """
        if user.role not in [User.Role.ADMINISTRATOR, User.Role.SPECIALIST]:
            raise PermissionDenied("Only administrators and specialists can moderate community posts.")

        post = CommunityService.get_post_by_id(post_id, user=user)
        post.moderation_status = moderation_status
        post.save()
        return post

    @staticmethod
    def get_categories():
        """
        Returns list of categories with post counts.
        """
        counts_qs = (
            CommunityPost.objects.filter(moderation_status=CommunityPost.ModerationStatus.APPROVED)
            .values('category')
            .annotate(count=Count('id'))
        )
        count_map = {item['category']: item['count'] for item in counts_qs}

        result = []
        seen = set()

        # Add predefined standard categories
        for cat in CommunityService.STANDARD_CATEGORIES:
            seen.add(cat)
            result.append({
                "name": cat,
                "posts_count": count_map.get(cat, 0),
            })

        # Add any custom categories from database
        for cat, count in count_map.items():
            if cat not in seen:
                seen.add(cat)
                result.append({
                    "name": cat,
                    "posts_count": count,
                })

        return result
