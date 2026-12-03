import django_filters
from django.utils import timezone

from apps.tasks.models import Task


class TaskFilter(django_filters.FilterSet):
    due_date = django_filters.DateFilter(field_name="due_date", lookup_expr="date")
    due_date_after = django_filters.DateTimeFilter(field_name="due_date", lookup_expr="gte")
    due_date_before = django_filters.DateTimeFilter(field_name="due_date", lookup_expr="lte")
    overdue = django_filters.BooleanFilter(method="filter_overdue")

    class Meta:
        model = Task
        fields = ("status", "priority", "assigned_to", "client", "due_date")

    def filter_overdue(self, queryset, name, value):
        now = timezone.now()
        active_statuses = [Task.Status.NEW, Task.Status.IN_PROGRESS]
        if value:
            return queryset.filter(due_date__lt=now, status__in=active_statuses)
        return queryset.exclude(due_date__lt=now, status__in=active_statuses)
