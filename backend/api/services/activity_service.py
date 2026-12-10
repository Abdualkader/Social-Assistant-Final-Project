from django.db.models import Q
from django.shortcuts import get_object_or_404
from core.models import Activity


class ActivityService:
    CATEGORY_TRANSLATIONS = {
        'COMMUNICATION': {'ar': 'التواصل واللغة', 'icon': '💬'},
        'SOCIAL': {'ar': 'التفاعل الاجتماعي', 'icon': '🤝'},
        'MOTOR': {'ar': 'المهارات الحركية', 'icon': '🏃'},
        'SENSORY': {'ar': 'التنظيم الحسي', 'icon': '🌈'},
        'COGNITIVE': {'ar': 'المهارات الإدراكية', 'icon': '🧩'},
        'DAILY_LIVING': {'ar': 'أنشطة الحياة اليومية', 'icon': '☀️'},
    }

    DIFFICULTY_TRANSLATIONS = {
        'EASY': {'ar': 'سهل / مبتدئ', 'badge_class': 'badge-success'},
        'MEDIUM': {'ar': 'متوسط', 'badge_class': 'badge-warning'},
        'HARD': {'ar': 'متقدم', 'badge_class': 'badge-purple'},
    }

    @classmethod
    def get_activities(cls, category=None, difficulty=None, search=None):
        """
        Retrieves catalog activities with optional category, difficulty, and keyword search filters.
        """
        queryset = Activity.objects.all()

        if category:
            clean_category = category.strip()
            if clean_category:
                queryset = queryset.filter(category__iexact=clean_category)

        if difficulty:
            clean_difficulty = difficulty.strip()
            if clean_difficulty:
                queryset = queryset.filter(difficulty__iexact=clean_difficulty)

        if search:
            clean_search = search.strip()
            if clean_search:
                queryset = queryset.filter(
                    Q(title__icontains=clean_search) |
                    Q(description__icontains=clean_search) |
                    Q(learning_objectives__icontains=clean_search)
                )

        return queryset.order_by('category', 'title')

    @staticmethod
    def get_activity_by_id(activity_id):
        """
        Retrieves a single activity by primary key.
        """
        return get_object_or_404(Activity, pk=activity_id)

    @classmethod
    def get_categories_meta(cls):
        """
        Returns structured metadata for categories and difficulty levels.
        Enables the frontend to remain 100% data-driven.
        """
        categories = []
        for key, label in Activity.Category.choices:
            meta = cls.CATEGORY_TRANSLATIONS.get(key, {})
            categories.append({
                'key': key,
                'label': label,
                'label_ar': meta.get('ar', label),
                'icon': meta.get('icon', '🧩'),
            })

        difficulties = []
        for key, label in Activity.Difficulty.choices:
            meta = cls.DIFFICULTY_TRANSLATIONS.get(key, {})
            difficulties.append({
                'key': key,
                'label': label,
                'label_ar': meta.get('ar', label),
                'badge_class': meta.get('badge_class', 'badge-neutral'),
            })

        return {
            'categories': categories,
            'difficulties': difficulties,
        }

    @staticmethod
    def create_activity(validated_data):
        """
        Creates a new developmental activity record.
        """
        return Activity.objects.create(**validated_data)

