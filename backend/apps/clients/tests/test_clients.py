import pytest
from django.urls import reverse
from rest_framework import status

from apps.clients.models import Client


@pytest.mark.django_db
class TestClientEndpoints:
    def test_employee_cannot_access_clients(self, api_client, employee_user):
        api_client.force_authenticate(user=employee_user)
        assert api_client.get(reverse("client-list")).status_code == status.HTTP_403_FORBIDDEN
        assert (
            api_client.post(
                reverse("client-list"),
                {"full_name": "Test Client", "phone": "+998901234567"},
                format="json",
            ).status_code
            == status.HTTP_403_FORBIDDEN
        )

    def test_manager_sees_only_own_clients_and_admin_sees_all(
        self, api_client, admin_user, manager_user, other_manager_user
    ):
        c1 = Client.objects.create(
            full_name="Mijoz Bir",
            company_name="Alpha LLC",
            phone="+998901111111",
            email="alpha@example.com",
            created_by=manager_user,
        )
        c2 = Client.objects.create(
            full_name="Mijoz Ikki",
            company_name="Beta LLC",
            phone="+998902222222",
            email="beta@example.com",
            created_by=other_manager_user,
        )

        # Manager sees only c1
        api_client.force_authenticate(user=manager_user)
        res_mgr = api_client.get(reverse("client-list"))
        assert res_mgr.status_code == status.HTTP_200_OK
        ids_mgr = [item["id"] for item in res_mgr.data["results"]]
        assert str(c1.id) in ids_mgr
        assert str(c2.id) not in ids_mgr

        # Manager cannot access c2 detail
        assert (
            api_client.get(reverse("client-detail", kwargs={"pk": c2.id})).status_code
            == status.HTTP_404_NOT_FOUND
        )

        # Admin sees both
        api_client.force_authenticate(user=admin_user)
        res_admin = api_client.get(reverse("client-list"))
        assert res_admin.status_code == status.HTTP_200_OK
        assert res_admin.data["count"] == 2

    def test_client_search_ordering_and_soft_delete(self, api_client, manager_user):
        api_client.force_authenticate(user=manager_user)
        create_res = api_client.post(
            reverse("client-list"),
            {
                "full_name": "Dilshod Toshmatov",
                "company_name": "Webtexno Partner",
                "phone": "+998998887766",
                "email": "dilshod@partner.uz",
            },
            format="json",
        )
        assert create_res.status_code == status.HTTP_201_CREATED
        client_id = create_res.data["id"]

        # Search by company_name and phone
        search_res = api_client.get(reverse("client-list"), {"search": "Webtexno"})
        assert search_res.data["count"] == 1

        phone_res = api_client.get(reverse("client-list"), {"search": "8887766"})
        assert phone_res.data["count"] == 1

        # Soft delete
        del_res = api_client.delete(reverse("client-detail", kwargs={"pk": client_id}))
        assert del_res.status_code == status.HTTP_204_NO_CONTENT
        assert Client.objects.get(pk=client_id).is_deleted is True

        # Hidden from list
        after_res = api_client.get(reverse("client-list"))
        assert after_res.data["count"] == 0
