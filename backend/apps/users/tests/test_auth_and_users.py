import pytest
from django.urls import reverse
from rest_framework import status

from apps.users.models import User


@pytest.mark.django_db
class TestAuthEndpoints:
    def test_public_register_endpoint_is_disabled(self, api_client):
        response = api_client.post(
            "/api/v1/auth/register/",
            {
                "first_name": "Ali",
                "last_name": "Valiyev",
                "email": "ali@webtexno.uz",
                "password": "StrongPassword123!",
            },
            format="json",
        )
        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert not User.objects.filter(email="ali@webtexno.uz").exists()

    def test_login_success_and_invalid_credentials(self, api_client, employee_user):
        url = reverse("auth-login")
        response = api_client.post(
            url,
            {"email": employee_user.email, "password": "StrongPassword123!"},
            format="json",
        )
        assert response.status_code == status.HTTP_200_OK
        assert "access" in response.data
        assert "refresh" in response.data
        assert response.data["user"]["email"] == employee_user.email

        bad_response = api_client.post(
            url,
            {"email": employee_user.email, "password": "WrongPassword!"},
            format="json",
        )
        assert bad_response.status_code == status.HTTP_400_BAD_REQUEST

    def test_deactivated_user_cannot_login_or_access_api(self, api_client, make_user):
        user = make_user(email="inactive@webtexno.uz", is_active=True)
        login_url = reverse("auth-login")
        login_res = api_client.post(
            login_url,
            {"email": user.email, "password": "StrongPassword123!"},
            format="json",
        )
        assert login_res.status_code == status.HTTP_200_OK
        access = login_res.data["access"]

        # Deactivate user
        user.is_active = False
        user.save()

        # Existing token should be rejected
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        me_res = api_client.get(reverse("auth-me"))
        assert me_res.status_code == status.HTTP_401_UNAUTHORIZED

        # New login should fail
        api_client.credentials()
        relogin_res = api_client.post(
            login_url,
            {"email": user.email, "password": "StrongPassword123!"},
            format="json",
        )
        assert relogin_res.status_code == status.HTTP_400_BAD_REQUEST

    def test_token_refresh_and_logout_blacklist(self, api_client, employee_user):
        login_res = api_client.post(
            reverse("auth-login"),
            {"email": employee_user.email, "password": "StrongPassword123!"},
            format="json",
        )
        access = login_res.data["access"]
        refresh = login_res.data["refresh"]

        # Refresh works
        refresh_res = api_client.post(
            reverse("auth-token-refresh"),
            {"refresh": refresh},
            format="json",
        )
        assert refresh_res.status_code == status.HTTP_200_OK
        new_refresh = refresh_res.data["refresh"]

        # Logout blacklists refresh token
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        logout_res = api_client.post(
            reverse("auth-logout"),
            {"refresh": new_refresh},
            format="json",
        )
        assert logout_res.status_code == status.HTTP_200_OK

        # Reusing blacklisted refresh token fails
        reuse_res = api_client.post(
            reverse("auth-token-refresh"),
            {"refresh": new_refresh},
            format="json",
        )
        assert reuse_res.status_code == status.HTTP_401_UNAUTHORIZED

    def test_me_get_and_patch_cannot_change_role(self, api_client, employee_user):
        api_client.force_authenticate(user=employee_user)
        url = reverse("auth-me")

        res_get = api_client.get(url)
        assert res_get.status_code == status.HTTP_200_OK
        assert res_get.data["email"] == employee_user.email

        res_patch = api_client.patch(
            url,
            {"first_name": "Updated", "role": "admin"},
            format="json",
        )
        assert res_patch.status_code == status.HTTP_200_OK
        assert res_patch.data["first_name"] == "Updated"
        assert res_patch.data["role"] == User.Role.EMPLOYEE

    def test_change_password_for_authenticated_user(self, api_client, employee_user):
        api_client.force_authenticate(user=employee_user)
        url = reverse("auth-change-password")

        bad_res = api_client.post(
            url,
            {"current_password": "WrongPassword!", "new_password": "NewStrongPassword99!"},
            format="json",
        )
        assert bad_res.status_code == status.HTTP_400_BAD_REQUEST

        ok_res = api_client.post(
            url,
            {"current_password": "StrongPassword123!", "new_password": "NewStrongPassword99!"},
            format="json",
        )
        assert ok_res.status_code == status.HTTP_200_OK
        employee_user.refresh_from_db()
        assert employee_user.check_password("NewStrongPassword99!")


@pytest.mark.django_db
class TestUserManagementEndpoints:
    def test_only_admin_can_access_users(self, api_client, admin_user, manager_user, employee_user):
        url = reverse("user-list")

        api_client.force_authenticate(user=employee_user)
        assert api_client.get(url).status_code == status.HTTP_403_FORBIDDEN

        api_client.force_authenticate(user=manager_user)
        assert api_client.get(url).status_code == status.HTTP_403_FORBIDDEN

        api_client.force_authenticate(user=admin_user)
        assert api_client.get(url).status_code == status.HTTP_200_OK

    def test_admin_crud_and_deactivate_activate_user(self, api_client, admin_user):
        api_client.force_authenticate(user=admin_user)
        list_url = reverse("user-list")

        # Create
        create_res = api_client.post(
            list_url,
            {
                "first_name": "Sardor",
                "last_name": "Karimov",
                "email": "sardor@webtexno.uz",
                "phone": "+998901234500",
                "role": "manager",
                "password": "StrongPassword123!",
            },
            format="json",
        )
        assert create_res.status_code == status.HTTP_201_CREATED
        user_id = create_res.data["id"]
        assert create_res.data["role"] == "manager"

        # Update role
        detail_url = reverse("user-detail", kwargs={"pk": user_id})
        patch_res = api_client.patch(detail_url, {"role": "employee"}, format="json")
        assert patch_res.status_code == status.HTTP_200_OK
        assert patch_res.data["role"] == "employee"

        # Deactivate via action
        deactivate_res = api_client.post(reverse("user-deactivate", kwargs={"pk": user_id}))
        assert deactivate_res.status_code == status.HTTP_200_OK
        assert deactivate_res.data["is_active"] is False

        # Activate via action
        activate_res = api_client.post(reverse("user-activate", kwargs={"pk": user_id}))
        assert activate_res.status_code == status.HTTP_200_OK
        assert activate_res.data["is_active"] is True

        # Delete soft-deactivates
        delete_res = api_client.delete(detail_url)
        assert delete_res.status_code == status.HTTP_204_NO_CONTENT
        assert User.objects.get(pk=user_id).is_active is False
