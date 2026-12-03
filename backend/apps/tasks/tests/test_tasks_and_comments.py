from datetime import timedelta

import pytest
from django.urls import reverse
from django.utils import timezone
from rest_framework import status

from apps.clients.models import Client
from apps.tasks.models import Task, TaskComment


@pytest.mark.django_db
class TestTaskAndCommentEndpoints:
    def test_task_creation_rules_and_permissions(
        self, api_client, admin_user, manager_user, other_manager_user, employee_user, make_user
    ):
        active_client = Client.objects.create(
            full_name="Active Client",
            phone="+998901234567",
            created_by=manager_user,
        )
        deleted_client = Client.objects.create(
            full_name="Deleted Client",
            phone="+998901234568",
            created_by=manager_user,
            is_deleted=True,
        )
        other_client = Client.objects.create(
            full_name="Other Manager Client",
            phone="+998901234569",
            created_by=other_manager_user,
        )
        inactive_emp = make_user(email="dead@webtexno.uz", is_active=False)

        url = reverse("task-list")

        # Employee cannot create task
        api_client.force_authenticate(user=employee_user)
        assert (
            api_client.post(
                url,
                {"title": "Emp Task", "client": str(active_client.id)},
                format="json",
            ).status_code
            == status.HTTP_403_FORBIDDEN
        )

        # Manager cannot attach deleted client
        api_client.force_authenticate(user=manager_user)
        del_res = api_client.post(
            url,
            {"title": "Bad Task", "client": str(deleted_client.id)},
            format="json",
        )
        assert del_res.status_code == status.HTTP_400_BAD_REQUEST

        # Manager cannot attach another manager's client
        other_res = api_client.post(
            url,
            {"title": "Other Task", "client": str(other_client.id)},
            format="json",
        )
        assert other_res.status_code == status.HTTP_400_BAD_REQUEST

        # Cannot assign to inactive user
        inactive_res = api_client.post(
            url,
            {
                "title": "Inactive Assignee",
                "client": str(active_client.id),
                "assigned_to": str(inactive_emp.id),
            },
            format="json",
        )
        assert inactive_res.status_code == status.HTTP_400_BAD_REQUEST

        # Valid creation by manager
        ok_res = api_client.post(
            url,
            {
                "title": "Landing Page",
                "description": "Build landing page",
                "client": str(active_client.id),
                "assigned_to": str(employee_user.id),
                "priority": "High",
                "due_date": (timezone.now() - timedelta(days=1)).isoformat(),
            },
            format="json",
        )
        assert ok_res.status_code == status.HTTP_201_CREATED
        assert ok_res.data["is_overdue"] is True
        assert ok_res.data["status"] == "New"

    def test_employee_visibility_and_status_update_only(
        self, api_client, manager_user, employee_user, other_employee_user
    ):
        client = Client.objects.create(
            full_name="Client A",
            phone="+998901234567",
            created_by=manager_user,
        )
        t1 = Task.objects.create(
            title="Task 1",
            client=client,
            assigned_to=employee_user,
            created_by=manager_user,
        )
        t2 = Task.objects.create(
            title="Task 2",
            client=client,
            assigned_to=other_employee_user,
            created_by=manager_user,
        )

        api_client.force_authenticate(user=employee_user)

        # Employee sees only t1
        list_res = api_client.get(reverse("task-list"))
        assert list_res.status_code == status.HTTP_200_OK
        assert list_res.data["count"] == 1
        assert list_res.data["results"][0]["id"] == str(t1.id)

        # Employee cannot edit task fields via PATCH /tasks/{id}/
        assert (
            api_client.patch(
                reverse("task-detail", kwargs={"pk": t1.id}),
                {"title": "Hacked"},
                format="json",
            ).status_code
            == status.HTTP_403_FORBIDDEN
        )

        # Employee cannot assign task
        assert (
            api_client.patch(
                reverse("task-assign", kwargs={"pk": t1.id}),
                {"assigned_to": str(other_employee_user.id)},
                format="json",
            ).status_code
            == status.HTTP_403_FORBIDDEN
        )

        # Employee CAN update status on own task
        status_res = api_client.patch(
            reverse("task-update-status", kwargs={"pk": t1.id}),
            {"status": "In Progress"},
            format="json",
        )
        assert status_res.status_code == status.HTTP_200_OK
        assert status_res.data["status"] == "In Progress"

        # Employee CANNOT update status on t2
        assert (
            api_client.patch(
                reverse("task-update-status", kwargs={"pk": t2.id}),
                {"status": "Completed"},
                format="json",
            ).status_code
            == status.HTTP_404_NOT_FOUND
        )

    def test_task_filtering_and_overdue(self, api_client, admin_user, manager_user, employee_user):
        client = Client.objects.create(
            full_name="Client Filter",
            phone="+998901234567",
            created_by=manager_user,
        )
        Task.objects.create(
            title="Overdue Task",
            client=client,
            assigned_to=employee_user,
            created_by=manager_user,
            status=Task.Status.NEW,
            priority=Task.Priority.URGENT,
            due_date=timezone.now() - timedelta(days=2),
        )
        Task.objects.create(
            title="Completed Past Task",
            client=client,
            assigned_to=employee_user,
            created_by=manager_user,
            status=Task.Status.COMPLETED,
            priority=Task.Priority.LOW,
            due_date=timezone.now() - timedelta(days=2),
        )

        api_client.force_authenticate(user=admin_user)
        overdue_res = api_client.get(reverse("task-list"), {"overdue": "true"})
        assert overdue_res.data["count"] == 1
        assert overdue_res.data["results"][0]["title"] == "Overdue Task"

        urgent_res = api_client.get(reverse("task-list"), {"priority": "Urgent"})
        assert urgent_res.data["count"] == 1

    def test_comments_access_and_author_only_edit_delete(
        self, api_client, admin_user, manager_user, employee_user, other_employee_user
    ):
        client = Client.objects.create(
            full_name="Client Comment",
            phone="+998901234567",
            created_by=manager_user,
        )
        task = Task.objects.create(
            title="Comment Task",
            client=client,
            assigned_to=employee_user,
            created_by=manager_user,
        )
        comments_url = reverse("task-comments", kwargs={"task_id": task.id})

        # Unassigned employee cannot view or post comments
        api_client.force_authenticate(user=other_employee_user)
        assert api_client.get(comments_url).status_code == status.HTTP_403_FORBIDDEN
        assert (
            api_client.post(comments_url, {"comment": "Hi"}, format="json").status_code
            == status.HTTP_403_FORBIDDEN
        )

        # Assigned employee posts comment
        api_client.force_authenticate(user=employee_user)
        post_res = api_client.post(
            comments_url, {"comment": "Ish boshlandi"}, format="json"
        )
        assert post_res.status_code == status.HTTP_201_CREATED
        comment_id = post_res.data["id"]

        comment_detail_url = reverse("comment-detail", kwargs={"pk": comment_id})

        # Admin and Manager CANNOT edit/delete someone else's comment (faqat muallif)
        api_client.force_authenticate(user=admin_user)
        assert (
            api_client.patch(
                comment_detail_url, {"comment": "Admin edit"}, format="json"
            ).status_code
            == status.HTTP_403_FORBIDDEN
        )
        assert api_client.delete(comment_detail_url).status_code == status.HTTP_403_FORBIDDEN

        # Author CAN edit and delete
        api_client.force_authenticate(user=employee_user)
        patch_res = api_client.patch(
            comment_detail_url, {"comment": "Tahrirlandi"}, format="json"
        )
        assert patch_res.status_code == status.HTTP_200_OK
        assert patch_res.data["comment"] == "Tahrirlandi"

        del_res = api_client.delete(comment_detail_url)
        assert del_res.status_code == status.HTTP_204_NO_CONTENT
        assert not TaskComment.objects.filter(pk=comment_id).exists()
