"""
Community Forum Serializers
Week 14: Community Forum & Peer Support Center
Provides serialization and validation for community posts, threaded comments,
and moderation actions.
"""

from rest_framework import serializers
from core.models import CommunityPost, CommunityComment, User


class CommunityCommentSerializer(serializers.ModelSerializer):
    """
    Serializer for reading community discussion comments.
    """
    author_id = serializers.IntegerField(source='author.id', read_only=True)
    author_name = serializers.SerializerMethodField()
    author_role = serializers.CharField(source='author.role', read_only=True)
    author_email = serializers.EmailField(source='author.email', read_only=True)
    is_owner = serializers.SerializerMethodField()

    class Meta:
        model = CommunityComment
        fields = [
            'id',
            'post',
            'author_id',
            'author_name',
            'author_role',
            'author_email',
            'content',
            'created_at',
            'is_owner',
        ]
        read_only_fields = ['id', 'post', 'created_at']

    def get_author_name(self, obj):
        name = obj.author.get_full_name()
        if name:
            return name
        return obj.author.username or obj.author.email.split('@')[0]

    def get_is_owner(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.author_id == request.user.id or request.user.role == User.Role.ADMINISTRATOR
        return False


class CommunityPostSerializer(serializers.ModelSerializer):
    """
    Serializer for listing community discussion posts.
    """
    author_id = serializers.IntegerField(source='author.id', read_only=True)
    author_name = serializers.SerializerMethodField()
    author_role = serializers.CharField(source='author.role', read_only=True)
    author_email = serializers.EmailField(source='author.email', read_only=True)
    comments_count = serializers.SerializerMethodField()
    is_owner = serializers.SerializerMethodField()

    class Meta:
        model = CommunityPost
        fields = [
            'id',
            'author_id',
            'author_name',
            'author_role',
            'author_email',
            'category',
            'title',
            'content',
            'moderation_status',
            'comments_count',
            'created_at',
            'updated_at',
            'is_owner',
        ]
        read_only_fields = ['id', 'moderation_status', 'created_at', 'updated_at']

    def get_author_name(self, obj):
        name = obj.author.get_full_name()
        if name:
            return name
        return obj.author.username or obj.author.email.split('@')[0]

    def get_comments_count(self, obj):
        return obj.comments.count()

    def get_is_owner(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.author_id == request.user.id or request.user.role == User.Role.ADMINISTRATOR
        return False


class CommunityPostDetailSerializer(CommunityPostSerializer):
    """
    Detailed serializer including full nested comments.
    """
    comments = CommunityCommentSerializer(many=True, read_only=True)

    class Meta(CommunityPostSerializer.Meta):
        fields = CommunityPostSerializer.Meta.fields + ['comments']


class CreateCommunityPostSerializer(serializers.ModelSerializer):
    """
    Serializer for validating new community post creation.
    """
    category = serializers.CharField(max_length=100, required=True, trim_whitespace=True)
    title = serializers.CharField(max_length=255, required=True, trim_whitespace=True)
    content = serializers.CharField(required=True, trim_whitespace=True)

    class Meta:
        model = CommunityPost
        fields = ['category', 'title', 'content']

    def validate_title(self, value):
        if len(value.strip()) < 3:
            raise serializers.ValidationError("Post title must be at least 3 characters long.")
        return value.strip()

    def validate_content(self, value):
        if len(value.strip()) < 5:
            raise serializers.ValidationError("Post content must be at least 5 characters long.")
        return value.strip()


class CreateCommunityCommentSerializer(serializers.Serializer):
    """
    Serializer for validating replies to a community post.
    """
    content = serializers.CharField(required=True, trim_whitespace=True)

    def validate_content(self, value):
        if len(value.strip()) < 2:
            raise serializers.ValidationError("Comment cannot be empty.")
        return value.strip()


class ModerateCommunityPostSerializer(serializers.Serializer):
    """
    Serializer for admin / specialist moderation actions.
    """
    moderation_status = serializers.ChoiceField(choices=CommunityPost.ModerationStatus.choices)
