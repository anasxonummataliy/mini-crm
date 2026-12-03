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

PAGE_LABELS = {
    "/dashboard": "Dashboard (umumiy statistika va grafiklar)",
    "/tasks": "Topshiriqlar (Kanban va jadval)",
    "/clients": "Mijozlar bazasi",
    "/users": "Xodimlar boshqaruvi",
    "/profile": "Foydalanuvchi profili",
}


def build_crm_context(user: User, page_context: dict | None = None) -> dict:
    """Gather role-scoped CRM + current page snapshot for AI analysis."""
    now = timezone.now()
    tasks_qs = get_accessible_tasks_queryset(user).order_by("-created_at")

    if user.role == "admin":
        clients_qs = Client.objects.filter(is_deleted=False)
        users_stats = {
            "total": User.objects.count(),
            "active": User.objects.filter(is_active=True).count(),
        }
    elif user.role == "manager":
        clients_qs = Client.objects.filter(is_deleted=False, created_by=user)
        users_stats = None
    else:
        clients_qs = Client.objects.none()
        users_stats = None

    status_counts_raw = dict(
        tasks_qs.order_by().values_list("status").annotate(count=Count("id"))
    )
    priority_counts_raw = dict(
        tasks_qs.order_by().values_list("priority").annotate(count=Count("id"))
    )

    overdue_qs = tasks_qs.filter(
        due_date__lt=now,
        status__in=[Task.Status.NEW, Task.Status.IN_PROGRESS],
    ).order_by("due_date")

    summary = {
        "role": user.role,
        "clients_count": clients_qs.count(),
        "tasks_total": tasks_qs.count(),
        "tasks_overdue": overdue_qs.count(),
        "tasks_by_status": {
            choice.value: status_counts_raw.get(choice.value, 0)
            for choice in Task.Status
        },
        "tasks_by_priority": {
            choice.value: priority_counts_raw.get(choice.value, 0)
            for choice in Task.Priority
        },
    }
    if users_stats is not None:
        summary["users"] = users_stats

    all_tasks = list(tasks_qs[:25])
    assignee_load: dict[str, int] = {}
    for task in all_tasks:
        if task.status in (Task.Status.NEW, Task.Status.IN_PROGRESS):
            name = task.assigned_to.full_name if task.assigned_to else "Biriktirilmagan"
            assignee_load[name] = assignee_load.get(name, 0) + 1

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
        for t in all_tasks
    ]

    clients = [
        {
            "full_name": c.full_name,
            "company_name": c.company_name,
            "phone": c.phone,
        }
        for c in clients_qs[:15]
    ]

    safe_page = page_context if isinstance(page_context, dict) else {}
    raw_path = str(safe_page.get("path") or "")[:120]
    normalized_path = "/" + raw_path.strip("/").split("/")[0] if raw_path.strip("/") else ""
    page_info = {
        "path": raw_path or None,
        "section": PAGE_LABELS.get(normalized_path, raw_path or "CRM"),
        "ui_snapshot": safe_page.get("ui_snapshot"),
    }

    return {
        "current_user": {
            "full_name": user.full_name,
            "role": user.role,
        },
        "current_page": page_info,
        "summary": summary,
        "active_workload_by_assignee": assignee_load,
        "tasks": recent_tasks,
        "clients": clients,
    }


def _format_task_line(t: dict) -> str:
    due = f" (muddat: {t['due_date']})" if t.get("due_date") else ""
    return f"• {t['title']} — {t['client']} | {t['assigned_to']} | {t['priority']}{due}"


def _build_local_fallback_reply(user: User, context: dict, last_question: str) -> str:
    """Analyze the current CRM & page snapshot for user questions when offline/fallback."""
    q = last_question.lower()
    summary = context["summary"]
    tasks = context["tasks"]
    clients = context["clients"]
    page = context.get("current_page") or {}
    by_status = summary["tasks_by_status"]
    total = summary["tasks_total"]
    completed = by_status.get("Completed", 0)
    in_progress = by_status.get("In Progress", 0)
    new_count = by_status.get("New", 0)
    completion_pct = round((completed / total) * 100) if total else 0

    overdue_tasks = [t for t in tasks if t["is_overdue"]]
    urgent_tasks = [
        t
        for t in tasks
        if t["priority"] in ("Urgent", "High")
        and t["status"] not in ("Completed", "Cancelled")
    ]
    active_tasks = [
        t for t in tasks if t["status"] in ("New", "In Progress")
    ]

    if any(k in q for k in ("muddat", "kechik", "overdue")):
        if not overdue_tasks:
            return (
                f"Ajoyib holat, {user.first_name}! Hozircha muddati o‘tgan faol topshiriq yo‘q.\n"
                f"Jarayondagi topshiriqlar: {in_progress} ta, yangi topshiriqlar: {new_count} ta."
            )
        lines = [
            f"Muddati o‘tgan topshiriqlar tahlili ({len(overdue_tasks)} ta):",
            *[_format_task_line(t) for t in overdue_tasks[:6]],
            "\nTavsiya: Avval 'Urgent' va eng eski muddatli vazifalarni bugun yopishga e'tibor qarating.",
        ]
        return "\n".join(lines)

    if any(k in q for k in ("shoshilinch", "reja", "muhim", "bugun", "asosiy")):
        top_list = urgent_tasks or active_tasks
        if not top_list:
            return (
                f"Hozirda ochiq topshiriqlar yo‘q (jami {total} ta topshiriqdan {completed} tasi yakunlangan)."
            )
        lines = [
            "Bugungi ustuvor ishlar rejasi:",
            *[_format_task_line(t) for t in top_list[:6]],
            f"\nJami faol vazifalar: {new_count + in_progress} ta (shundan jarayonda: {in_progress} ta).",
        ]
        return "\n".join(lines)

    if any(k in q for k in ("xodim", "yuklama", "kim", "mas'ul", "jamoa")):
        workload = context.get("active_workload_by_assignee") or {}
        if not workload:
            return "Hozircha faol topshiriqlar yuklamasi bo‘yicha ma'lumot topilmadi."
        sorted_load = sorted(workload.items(), key=lambda item: item[1], reverse=True)
        lines = ["Joriy faol topshiriqlar taqsimoti:"]
        for person, count in sorted_load[:8]:
            lines.append(f"• {person}: {count} ta faol topshiriq")
        if summary.get("users"):
            lines.append(
                f"\nTizim foydalanuvchilari: {summary['users']['active']}/{summary['users']['total']} nafar faol."
            )
        return "\n".join(lines)

    if any(k in q for k in ("mijoz", "klient", "kompaniya")):
        if not clients:
            related_clients = sorted({t["client"] for t in tasks if t.get("client")})
            if related_clients:
                return (
                    f"Siz biriktirilgan topshiriqlar bo‘yicha mijozlar ({len(related_clients)} ta):\n"
                    + "\n".join(f"• {name}" for name in related_clients[:8])
                )
            return "Sizning rolingiz doirasida mijozlar ro‘yxati mavjud emas."
        lines = [f"CRM mijozlar holati (jami {summary['clients_count']} ta faol mijoz):"]
        for c in clients[:6]:
            company = f" ({c['company_name']})" if c.get("company_name") else ""
            lines.append(f"• {c['full_name']}{company} — {c['phone']}")
        return "\n".join(lines)

    page_line = (
        f"Joriy sahifa: {page.get('section')}\n" if page.get("section") else ""
    )
    ui_note = ""
    if isinstance(page.get("ui_snapshot"), str) and page["ui_snapshot"].strip():
        ui_note = f"\nSahifadagi holat: {page['ui_snapshot'][:220]}"

    lines = [
        f"CRM holat tahlili ({user.first_name}, {user.role}):",
        f"{page_line}• Jami topshiriqlar: {total} ta (Yakunlanish ko‘rsatkichi: {completion_pct}%)",
        f"• Yangi: {new_count} | Jarayonda: {in_progress} | Yakunlangan: {completed} | Bekor qilingan: {by_status.get('Cancelled', 0)}",
        f"• Muddati o‘tgan (Overdue): {summary['tasks_overdue']} ta | Mijozlar: {summary['clients_count']} ta",
    ]
    if overdue_tasks:
        lines.append(
            "• Diqqat talab vazifalar: "
            + ", ".join(t["title"] for t in overdue_tasks[:3])
        )
    elif urgent_tasks:
        lines.append(
            "• Ustuvor vazifalar: " + ", ".join(t["title"] for t in urgent_tasks[:3])
        )
    if ui_note:
        lines.append(ui_note)
    lines.append(
        "\nEslatma: To‘liq Gemini AI suhbati uchun `.env` ga `GEMINI_API_KEY` qo‘shish mumkin."
    )
    return "\n".join(lines)


def ask_gemini(
    user: User,
    messages: list[dict[str, str]],
    page_context: dict | None = None,
) -> dict:
    """Send conversation + role-scoped CRM & page context to Gemini API."""
    api_key = getattr(settings, "GEMINI_API_KEY", "") or os.environ.get(
        "GEMINI_API_KEY", ""
    )
    model = getattr(settings, "GEMINI_MODEL", "") or os.environ.get(
        "GEMINI_MODEL", "gemini-2.5-flash"
    )

    context = build_crm_context(user, page_context=page_context)
    last_question = messages[-1]["content"] if messages else ""

    if not api_key:
        return {
            "reply": _build_local_fallback_reply(user, context, last_question),
            "model": "crm-site-analyzer",
            "using_gemini": False,
        }

    system_instruction = (
        "Sen Webtexno Mini CRM tizimining aqlli AI yordamchisisisan. "
        "Faqat o'zbek tilida, aniq, tahliliy va amaliy javob ber. "
        "Foydalanuvchi hozir qaysi sahifada turganini (current_page) ham inobatga olib, "
        "faqat unga ruxsat etilgan quyidagi CRM ma'lumotlari va sahifa holati asosida tahlil qil; "
        "mavjud bo'lmagan ma'lumotlarni to'qib chiqarma.\n\n"
        f"CRM va sahifa konteksti (JSON):\n{json.dumps(context, ensure_ascii=False)}"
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
