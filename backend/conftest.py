import pytest
from rest_framework.test import APIClient

from apps.users.models import User


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def make_user(db):
    def _make_user(
        email,
        password="StrongPassword123!",
        role=User.Role.EMPLOYEE,
        first_name="Test",
        last_name="User",
        is_active=True,
        phone="+998901234567",
    ):
        return User.objects.create_user(
            email=email,
            password=password,
            role=role,
            first_name=first_name,
            last_name=last_name,
            is_active=is_active,
            phone=phone,
        )

    return _make_user


@pytest.fixture
def admin_user(make_user):
    return make_user(email="admin@webtexno.uz", role=User.Role.ADMIN, first_name="Admin")


@pytest.fixture
def manager_user(make_user):
    return make_user(email="manager@webtexno.uz", role=User.Role.MANAGER, first_name="Manager")


@pytest.fixture
def other_manager_user(make_user):
    return make_user(email="manager2@webtexno.uz", role=User.Role.MANAGER, first_name="Manager2")


@pytest.fixture
def employee_user(make_user):
    return make_user(email="employee@webtexno.uz", role=User.Role.EMPLOYEE, first_name="Employee")


@pytest.fixture
def other_employee_user(make_user):
    return make_user(email="employee2@webtexno.uz", role=User.Role.EMPLOYEE, first_name="Employee2")
