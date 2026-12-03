from drf_spectacular.utils import extend_schema
from rest_framework import status, viewsets
from rest_framework.response import Response

from apps.clients.models import Client
from apps.clients.serializers import ClientSerializer
from apps.common.permissions import IsAdminOrManager


@extend_schema(tags=["Clients"])
class ClientViewSet(viewsets.ModelViewSet):
    serializer_class = ClientSerializer
    permission_classes = (IsAdminOrManager,)
    search_fields = ("full_name", "phone", "email", "company_name")
    ordering_fields = ("created_at", "updated_at", "full_name", "company_name")
    filterset_fields = ("company_name",)

    def get_queryset(self):
        qs = Client.objects.select_related("created_by").filter(is_deleted=False)
        user = self.request.user
        if user.role == "admin":
            return qs
        return qs.filter(created_by=user)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def destroy(self, request, *args, **kwargs):
        client = self.get_object()
        client.is_deleted = True
        client.save(update_fields=["is_deleted", "updated_at"])
        return Response(status=status.HTTP_204_NO_CONTENT)
