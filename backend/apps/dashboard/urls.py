from django.urls import path

from apps.dashboard.views import DashboardSummaryView, DashboardTasksView

urlpatterns = [
    path("summary/", DashboardSummaryView.as_view(), name="dashboard-summary"),
    path("tasks/", DashboardTasksView.as_view(), name="dashboard-tasks"),
]
