from rest_framework import serializers

from apps.tasks.serializers import TaskReadSerializer


class UsersStatsSerializer(serializers.Serializer):
    total = serializers.IntegerField()
    active = serializers.IntegerField()


class DashboardSummarySerializer(serializers.Serializer):
    role = serializers.CharField()
    clients_count = serializers.IntegerField()
    tasks_total = serializers.IntegerField()
    tasks_overdue = serializers.IntegerField()
    tasks_by_status = serializers.DictField(child=serializers.IntegerField())
    tasks_by_priority = serializers.DictField(child=serializers.IntegerField())
    users = UsersStatsSerializer(required=False)


class DashboardTasksSerializer(serializers.Serializer):
    recent_tasks = TaskReadSerializer(many=True)
    overdue_tasks = TaskReadSerializer(many=True)
