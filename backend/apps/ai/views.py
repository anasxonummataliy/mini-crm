from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.ai.serializers import AiChatRequestSerializer, AiChatResponseSerializer
from apps.ai.services import ask_gemini
from apps.common.permissions import IsActiveUser


@extend_schema(
    tags=["AI"],
    request=AiChatRequestSerializer,
    responses=AiChatResponseSerializer,
)
class AiChatView(APIView):
    """Role-aware Gemini AI assistant endpoint for CRM questions."""

    permission_classes = (IsActiveUser,)

    def post(self, request):
        serializer = AiChatRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = ask_gemini(
            request.user,
            serializer.validated_data["messages"],
            page_context=serializer.validated_data.get("page_context") or {},
        )
        return Response(result)
