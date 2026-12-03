import json
import os
import urllib.error
import urllib.request

from django.conf import settings
from django.db.models import Count
from django.utils import timezone

from apps.clients.models import Client
from apps.tasks.models import Task
from apps.tasks.views import get_accessible_tasks_queryset
from apps.users.models import User


def build_crm_context(user: User) -> dict:
    """Gather role-scoped CRM snapshot so AI only sees data the user can access."""
    now = timezone.now()
    tasks_qs = get_accessible_tasks_queryset(user).order_by("-created_at")

    if user.role == "admin":
        clients_qs = Client.objects.filter(is_deleted=False)
    elif user.role == "manager":
        clients_qs = Client.objects.filter(is_deleted=False, created_by=user)
    else:
        clients_qs = Client.objects.none()

    status_counts_raw = dict(tasks_qs.values_list("status").annotate(count=Count("id")))
    priority_counts_raw = dict(tasks_qs.values_list("priority").annotate(count=Count("id")))

    overdue_count = tasks_qs.filter(
        due_date__lt=now,
        status__in=[Task.Status.NEW, Task.Status.IN_PROGRESS],
    ).count()

    summary = {
        "role": user.role,
        "clients_count": clients_qs.count(),
        "tasks_total": tasks_qs.count(),
        "tasks_overdue": overdue_count,
        "tasks_by_status": {
            choice.value: status_counts_raw.get(choice.value, 0)
            for choice in Task.Status
        },
        "tasks_by_priority": {
            choice.value: priority_counts_raw.get(choice.value, 0)
            for choice in Task.Priority
        },
    }

    recent_tasks = [
        {
            "title": t.title,
            "status": t.status,
            "priority": t.priority,
            "client": t.client.full_name,
            "assigned_to": t.assigned_to.full_name if t.assigned_to else "Biriktirilmagan",
            "due_date": t.due_date.strftime("%Y-%m-%d") if t.due_date else None,
            "is_overdue": t.is_overdue,
        }
        for t in tasks_qs[:12]
    ]

    clients = [
        {
            "full_name": c.full_name,
            "company_name": c.company_name,
            "phone": c.phone,
        }
        for c in clients_qs[:10]
    ]

    return {
        "current_user": {
            "full_name": user.full_name,
            "role": user.role,
        },
        "summary": summary,
        "tasks": recent_tasks,
        "clients": clients,
    }


def _build_local_fallback_reply(user: User, context: dict, last_question: str) -> str:
    """Generate a factual CRM summary when GEMINI_API_KEY is not configured."""
    summary = context["summary"]
    overdue_titles = [t["title"] for t in context["tasks"] if t["is_overdue"]]
    urgent_titles = [
        t["title"]
        for t in context["tasks"]
        if t["priority"] == "Urgent" and t["status"] not in ("Completed", "Cancelled")
    ]

    lines = [
        f"Assalomu alaykum, {user.first_name}! Hozirgi CRM holatingiz ({user.role}):",
        f"• Jami topshiriqlar: {summary['tasks_total']} ta",
        f"• Muddati o‘tgan (Overdue): {summary['tasks_overdue']} ta",
        f"• Mijozlar: {summary['clients_count']} ta",
    ]
    if overdue_titles:
        lines.append("• Muddati o‘tgan topshiriqlar: " + ", ".join(overdue_titles[:5]))
    if urgent_titles:
        lines.append("• Shoshilinch topshiriqlar: " + ", ".join(urgent_titles[:5]))

    lines.append(
        "\nEslatma: To‘liq Gemini AI javoblari uchun `.env` fayliga `GEMINI_API_KEY` ni qo‘shing."
    )
    return "\n".join(lines)


def ask_gemini(user: User, messages: list[dict[str, str]]) -> dict:
    """Send conversation + role-scoped CRM context to Gemini API."""
    api_key = getattr(settings, "GEMINI_API_KEY", "") or os.environ.get("GEMINI_API_KEY", "")
    model = getattr(settings, "GEMINI_MODEL", "") or os.environ.get(
        "GEMINI_MODEL", "gemini-2.5-flash"
    )

    context = build_crm_context(user)
    last_question = messages[-1]["content"] if messages else ""

    if not api_key:
        return {
            "reply": _build_local_fallback_reply(user, context, last_question),
            "model": "crm-local-fallback",
            "using_gemini": False,
        }

    system_instruction = (
        "Sen Webtexno Mini CRM tizimining rasmiy AI yordamchisisan. "
        "Faqat o'zbek tilida, aniq, lo'nda va amaliy javob ber. "
        "Foydalanuvchiga faqat unga ruxsat etilgan quyidagi CRM ma'lumotlari asosida yordam ber; "
        "mavjud bo'lmagan ma'lumotlarni to'qib chiqarma.\n\n"
        f"CRM kontekst (JSON):\n{json.dumps(context, ensure_ascii=False)}"
    )

    contents = [
        {
            "role": "model" if msg["role"] == "assistant" else "user",
            "parts": [{"text": msg["content"]}],
        }
        for msg in messages[-12:]
    ]

    payload = {
        "system_instruction": {"parts": [{"text": system_instruction}]},
        "contents": contents,
        "generationConfig": {
            "temperature": 0.4,
            "maxOutputTokens": 700,
        },
    }

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{model}:generateContent?key={api_key}"
    )
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            body = json.loads(resp.read().decode("utf-8"))
        candidates = body.get("candidates") or []
        parts = (candidates[0].get("content") or {}).get("parts") or [] if candidates else []
        reply_text = "".join(part.get("text", "") for part in parts).strip()
        if not reply_text:
            reply_text = _build_local_fallback_reply(user, context, last_question)
        return {
            "reply": reply_text,
            "model": model,
            "using_gemini": True,
        }
    except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, ValueError):
        return {
            "reply": _build_local_fallback_reply(user, context, last_question),
            "model": f"{model} (fallback)",
            "using_gemini": False,
        }
