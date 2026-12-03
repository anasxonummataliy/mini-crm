from datetime import timedelta

import pytest
from django.urls import reverse
from django.utils import timezone
from rest_framework import status

from apps.clients.models import Client
from apps.tasks.models import Task


@pytest.mark.django_db
class TestDashboardAndDocsEndpoints:
    def test_dashboard_summary_and_tasks_by_role(
        self, api_client, admin_user, manager_user, other_manager_user, employee_user
    ):
        c1 = Client.objects.create(
            full_name="C1", phone="+998901111111", created_by=manager_user
        )
        c2 = Client.objects.create(
            full_name="C2", phone="+998902222222", created_by=other_manager_user
        )

        Task.objects.create(
            title="M1 Overdue",
            client=c1,
            assigned_to=employee_user,
            created_by=manager_user,
            status=Task.Status.NEW,
            due_date=timezone.now() - timedelta(days=1),
        )
        Task.objects.create(
            title="M2 Task",
            client=c2,
            assigned_to=None,
            created_by=other_manager_user,
            status=Task.Status.COMPLETED,
        )

        summary_url = reverse("dashboard-summary")
        tasks_url = reverse("dashboard-tasks")

        # Admin sees all (2 clients, 2 tasks, 1 overdue, users stats)
        api_client.force_authenticate(user=admin_user)
        res_admin = api_client.get(summary_url)
        assert res_admin.status_code == status.HTTP_200_OK
        assert res_admin.data["clients_count"] == 2
        assert res_admin.data["tasks_total"] == 2
        assert res_admin.data["tasks_overdue"] == 1
        assert "users" in res_admin.data

        # Manager sees only own (1 client, 1 task)
        api_client.force_authenticate(user=manager_user)
        res_mgr = api_client.get(summary_url)
        assert res_mgr.status_code == status.HTTP_200_OK
        assert res_mgr.data["clients_count"] == 1
        assert res_mgr.data["tasks_total"] == 1
        assert "users" not in res_mgr.data

        # Employee sees assigned tasks only, 0 clients
        api_client.force_authenticate(user=employee_user)
        res_emp = api_client.get(summary_url)
        assert res_emp.status_code == status.HTTP_200_OK
        assert res_emp.data["clients_count"] == 0
        assert res_emp.data["tasks_total"] == 1
        assert res_emp.data["tasks_overdue"] == 1

        res_emp_tasks = api_client.get(tasks_url)
        assert res_emp_tasks.status_code == status.HTTP_200_OK
        assert len(res_emp_tasks.data["recent_tasks"]) == 1
        assert len(res_emp_tasks.data["overdue_tasks"]) == 1

    def test_swagger_and_redoc_endpoints(self, api_client):
        assert api_client.get(reverse("schema")).status_code == status.HTTP_200_OK
        assert api_client.get(reverse("swagger-ui")).status_code == status.HTTP_200_OK
        assert api_client.get(reverse("redoc")).status_code == status.HTTP_200_OK
