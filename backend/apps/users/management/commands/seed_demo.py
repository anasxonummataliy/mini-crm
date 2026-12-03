from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.clients.models import Client
from apps.tasks.models import Task, TaskComment
from apps.users.models import User


class Command(BaseCommand):
    help = "Seed demo users (admin, manager, employee), clients, tasks, and comments."

    def handle(self, *args, **options):
        demo_password = "password123"

        admin, _ = User.objects.get_or_create(
            email="admin@webtexno.uz",
            defaults={
                "first_name": "Shoxrux",
                "last_name": "Xudoynazarov",
                "phone": "+998 90 123 45 67",
                "role": User.Role.ADMIN,
                "is_staff": True,
                "is_superuser": True,
                "is_active": True,
            },
        )
        if not admin.check_password(demo_password):
            admin.set_password(demo_password)
            admin.save(update_fields=["password"])

        manager, _ = User.objects.get_or_create(
            email="manager@webtexno.uz",
            defaults={
                "first_name": "Azizbek",
                "last_name": "Karimov",
                "phone": "+998 93 456 78 90",
                "role": User.Role.MANAGER,
                "is_active": True,
            },
        )
        if not manager.check_password(demo_password):
            manager.set_password(demo_password)
            manager.save(update_fields=["password"])

        employee, _ = User.objects.get_or_create(
            email="employee@webtexno.uz",
            defaults={
                "first_name": "Jasur",
                "last_name": "Toshmatov",
                "phone": "+998 99 888 11 22",
                "role": User.Role.EMPLOYEE,
                "is_active": True,
            },
        )
        if not employee.check_password(demo_password):
            employee.set_password(demo_password)
            employee.save(update_fields=["password"])

        if not Client.objects.exists():
            c1 = Client.objects.create(
                full_name="Sardorbek Usmonov",
                company_name="Toshkent Logistika MChJ",
                phone="+998 90 911 22 33",
                email="sardor@toshlogistika.uz",
                address="Toshkent sh., Chilonzor tumani",
                description="Omborxona va logistika tizimi bo'yicha doimiy mijoz.",
                created_by=manager,
            )
            c2 = Client.objects.create(
                full_name="Nodira Saidova",
                company_name="Samarqand Tekstil Group",
                phone="+998 93 321 54 76",
                email="n.saidova@samtekstil.uz",
                address="Samarqand sh., Registon ko'chasi 42",
                description="CRM integratsiyasi va eksport portali.",
                created_by=manager,
            )
            c3 = Client.objects.create(
                full_name="Farrux Mamatov",
                company_name="Buxoro Savdo Markazi",
                phone="+998 97 210 98 76",
                email="farrux@buxorosavdo.uz",
                address="Buxoro sh., I. Karimov ko'chasi 104",
                description="Onlayn do'kon va to'lov tizimlari.",
                created_by=admin,
            )

            now = timezone.now()
            t1 = Task.objects.create(
                title="API hujjatlarini Swagger orqali yakunlash",
                description="Barcha endpointlar uchun OpenAPI sxemalarini tekshirish.",
                client=c1,
                assigned_to=employee,
                created_by=manager,
                status=Task.Status.IN_PROGRESS,
                priority=Task.Priority.URGENT,
                due_date=now - timedelta(days=2),
            )
            Task.objects.create(
                title="CRM dizayn maketini tasdiqlatish",
                description="Mijozga Figma maketini taqdim etish.",
                client=c2,
                assigned_to=employee,
                created_by=manager,
                status=Task.Status.NEW,
                priority=Task.Priority.HIGH,
                due_date=now + timedelta(days=3),
            )
            Task.objects.create(
                title="Payme va Click integratsiyasi",
                description="Test muhitida to'lov shlyuzlarini sozlash.",
                client=c3,
                assigned_to=employee,
                created_by=admin,
                status=Task.Status.COMPLETED,
                priority=Task.Priority.MEDIUM,
                due_date=now - timedelta(days=1),
            )
            TaskComment.objects.create(
                task=t1,
                user=employee,
                comment="Swagger endpointlari tekshirildi, faqat filter qismi qoldi.",
            )

        self.stdout.write(
            self.style.SUCCESS(
                "Demo foydalanuvchilar tayyor: admin@webtexno.uz, manager@webtexno.uz, employee@webtexno.uz (parol: password123)"
            )
        )

