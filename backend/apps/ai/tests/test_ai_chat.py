import json
from unittest.mock import MagicMock, patch

import pytest
from django.urls import reverse
from rest_framework import status

from apps.clients.models import Client
from apps.tasks.models import Task


@pytest.mark.django_db
class TestAiChatEndpoint:
    def test_ai_chat_requires_authentication(self, api_client):
        res = api_client.post(
            reverse("ai-chat"),
            {"messages": [{"role": "user", "content": "Salom"}]},
            format="json",
        )
        assert res.status_code == status.HTTP_401_UNAUTHORIZED

    def test_ai_chat_fallback_when_no_api_key(
        self, api_client, settings, manager_user, employee_user
    ):
        settings.GEMINI_API_KEY = ""
        client = Client.objects.create(
            full_name="Test Client", phone="+998901234567", created_by=manager_user
        )
        Task.objects.create(
            title="Employee Task",
            client=client,
            assigned_to=employee_user,
            created_by=manager_user,
        )

        api_client.force_authenticate(user=employee_user)
        res = api_client.post(
            reverse("ai-chat"),
            {
                "messages": [{"role": "user", "content": "Sayt holatini tahlil qil"}],
                "page_context": {"path": "/tasks", "ui_snapshot": "Kanban ko'rinishi"},
            },
            format="json",
        )
        assert res.status_code == status.HTTP_200_OK
        assert res.data["using_gemini"] is False
        assert "Jami topshiriqlar: 1 ta" in res.data["reply"]
        assert "Topshiriqlar" in res.data["reply"]

    def test_ai_chat_calls_gemini_when_api_key_set(
        self, api_client, settings, admin_user
    ):
        settings.GEMINI_API_KEY = "fake-test-key"
        settings.GEMINI_MODEL = "gemini-2.5-flash"

        mock_resp = MagicMock()
        mock_resp.read.return_value = json.dumps(
            {
                "candidates": [
                    {
                        "content": {
                            "parts": [{"text": "Bugun 2 ta muhim topshiriq bor."}]
                        }
                    }
                ]
            }
        ).encode("utf-8")
        mock_resp.__enter__.return_value = mock_resp

        api_client.force_authenticate(user=admin_user)
        with patch("apps.ai.services.urllib.request.urlopen", return_value=mock_resp):
            res = api_client.post(
                reverse("ai-chat"),
                {"messages": [{"role": "user", "content": "Bugungi reja"}]},
                format="json",
            )

        assert res.status_code == status.HTTP_200_OK
        assert res.data["using_gemini"] is True
        assert res.data["model"] == "gemini-2.5-flash"
        assert res.data["reply"] == "Bugun 2 ta muhim topshiriq bor."
