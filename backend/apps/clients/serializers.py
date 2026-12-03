from rest_framework import serializers

from apps.clients.models import Client
from apps.users.serializers import UserBriefSerializer


class ClientBriefSerializer(serializers.ModelSerializer):
    class Meta:
        model = Client
        fields = ("id", "full_name", "company_name", "phone")
        read_only_fields = fields


class ClientSerializer(serializers.ModelSerializer):
    created_by = UserBriefSerializer(read_only=True)

    class Meta:
        model = Client
        fields = (
            "id",
            "full_name",
            "company_name",
            "phone",
            "email",
            "address",
            "description",
            "created_by",
            "is_deleted",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_by", "is_deleted", "created_at", "updated_at")
