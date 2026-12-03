from django.db.models import Count

from apps.clients.models import Client
from apps.tasks.models import Task
from apps.tasks.serializers import TaskReadSerializer
from apps.users.models import User


def _count_by_choices(queryset, field_name: str, choices_enum) -> dict[str, int]:
    """Aggregate counts for all enum choices, defaulting missing choices to 0."""
    raw_counts = dict(queryset.values_list(field_name).annotate(count=Count("id")))
    return {choice.value: raw_counts.get(choice.value, 0) for choice in choices_enum}


def get_dashboard_summary(user: User) -> dict:
    """Compute role-scoped summary metrics for clients, tasks, and (for admin) users."""
    tasks_qs = Task.objects.for_user(user)
    clients_count = Client.objects.for_user(user).count()

    payload = {
        "role": user.role,
        "clients_count": clients_count,
        "tasks_total": tasks_qs.count(),
        "tasks_overdue": tasks_qs.overdue().count(),
        "tasks_by_status": _count_by_choices(tasks_qs, "status", Task.Status),
        "tasks_by_priority": _count_by_choices(tasks_qs, "priority", Task.Priority),
    }

    if user.is_admin:
        payload["users"] = {
            "total": User.objects.count(),
            "active": User.objects.filter(is_active=True).count(),
        }

    return payload


def get_dashboard_tasks(user: User, limit: int = 10) -> dict:
    """Return recent and overdue task lists scoped to the user's role."""
    tasks_qs = (
        Task.objects.select_related("client", "assigned_to", "created_by")
        .for_user(user)
    )
    recent_tasks = tasks_qs.order_by("-created_at")[:limit]
    overdue_tasks = tasks_qs.overdue().order_by("due_date")[:limit]

    return {
        "recent_tasks": TaskReadSerializer(recent_tasks, many=True).data,
        "overdue_tasks": TaskReadSerializer(overdue_tasks, many=True).data,
    }
