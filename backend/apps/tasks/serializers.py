from rest_framework import serializers

from apps.clients.models import Client
from apps.clients.serializers import ClientBriefSerializer
from apps.tasks.models import Task, TaskComment
from apps.users.models import User
from apps.users.serializers import UserBriefSerializer


class TaskReadSerializer(serializers.ModelSerializer):
    client = ClientBriefSerializer(read_only=True)
    assigned_to = UserBriefSerializer(read_only=True)
    created_by = UserBriefSerializer(read_only=True)
    is_overdue = serializers.BooleanField(read_only=True)

    class Meta:
        model = Task
        fields = (
            "id",
            "title",
            "description",
            "client",
            "assigned_to",
            "created_by",
            "status",
            "priority",
            "due_date",
            "is_overdue",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields


class TaskWriteSerializer(serializers.ModelSerializer):
    client = serializers.PrimaryKeyRelatedField(queryset=Client.objects.all())
    assigned_to = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all(),
        required=False,
        allow_null=True,
    )

    class Meta:
        model = Task
        fields = (
            "id",
            "title",
            "description",
            "client",
            "assigned_to",
            "status",
            "priority",
            "due_date",
        )
        read_only_fields = ("id",)

    def validate_client(self, value):
        if value.is_deleted:
            raise serializers.ValidationError(
                "O'chirilgan mijozga topshiriq biriktirib bo'lmaydi."
            )
        request = self.context.get("request")
        if request and request.user.role == "manager" and value.created_by_id != request.user.id:
            raise serializers.ValidationError(
                "Faqat o'zingiz yaratgan mijozga topshiriq biriktira olasiz."
            )
        return value

    def validate_assigned_to(self, value):
        if value is not None and not value.is_active:
            raise serializers.ValidationError(
                "Faolsizlantirilgan foydalanuvchiga topshiriq biriktirib bo'lmaydi."
            )
        return value

    def to_representation(self, instance):
        return TaskReadSerializer(instance, context=self.context).data


class TaskStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Task
        fields = ("status",)

    def to_representation(self, instance):
        return TaskReadSerializer(instance, context=self.context).data


class TaskAssignSerializer(serializers.ModelSerializer):
    assigned_to = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all(),
        allow_null=True,
    )

    class Meta:
        model = Task
        fields = ("assigned_to",)

    def validate_assigned_to(self, value):
        if value is not None and not value.is_active:
            raise serializers.ValidationError(
                "Faolsizlantirilgan foydalanuvchiga topshiriq biriktirib bo'lmaydi."
            )
        return value

    def to_representation(self, instance):
        return TaskReadSerializer(instance, context=self.context).data


class TaskCommentSerializer(serializers.ModelSerializer):
    user = UserBriefSerializer(read_only=True)

    class Meta:
        model = TaskComment
        fields = ("id", "task", "user", "comment", "created_at", "updated_at")
        read_only_fields = ("id", "task", "user", "created_at", "updated_at")
