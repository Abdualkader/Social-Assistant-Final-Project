"""
AI Assistant API Views
Week 9: AI Assistant and Generative AI Integration
Protected by JWT Authentication and strict parent-child ownership authorization.
"""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from django.conf import settings

from api.responses import success_response
from api.serializers.ai_serializers import AIChatRequestSerializer, AIInteractionSerializer
from api.services.ai_service import AIService


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def ai_chat_view(request):
    """
    POST /api/v1/ai/chat/
         Submits a parent question or situation for a selected child.
         Retrieves sanitized child developmental context, constructs safety-bounded prompts,
         invokes the Generative AI engine, persists the interaction, and returns empathetic guidance.

         Request Body:
         {
             "child_id": 1,
             "message": "My child became upset during today's activity. What can I try?"
         }
    """
    serializer = AIChatRequestSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    child_id = serializer.validated_data['child_id']
    message = serializer.validated_data['message']

    interaction = AIService.process_chat(
        user=request.user,
        child_id=child_id,
        parent_query=message
    )

    output_serializer = AIInteractionSerializer(interaction)
    return success_response(
        data=output_serializer.data,
        message="AI guidance generated successfully.",
        status_code=status.HTTP_200_OK
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def ai_history_view(request):
    """
    GET  /api/v1/ai/history/
         Retrieves historical AI consultations for the authenticated parent.
         Optional query parameter:
           - child_id: Filters interactions specifically for one registered child.
    """
    raw_child_id = request.query_params.get('child_id')
    child_id = None
    if raw_child_id:
        try:
            child_id = int(raw_child_id)
        except (ValueError, TypeError):
            child_id = None

    interactions = AIService.get_interaction_history(
        user=request.user,
        child_id=child_id
    )

    serializer = AIInteractionSerializer(interactions, many=True)
    return success_response(
        data=serializer.data,
        meta={
            "count": len(serializer.data),
            "child_id": child_id
        }
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def ai_index_view(request):
    """
    GET /api/v1/ai/
        Service discovery for the AI Guidance Assistant module.
    """
    return success_response(
        data={
            "module": "AI Guidance Assistant",
            "status": "operational",
            "milestone": "Week 9",
            "provider": getattr(settings, "AI_API_PROVIDER", "openrouter"),
            "model": getattr(settings, "AI_MODEL_NAME", "meta-llama/llama-3.3-70b-instruct:free"),
            "endpoints": {
                "chat": "/api/v1/ai/chat/",
                "history": "/api/v1/ai/history/"
            },
            "disclaimer_required": True
        },
        message="AI Guidance Assistant module operational."
    )

