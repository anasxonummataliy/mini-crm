from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.clients.models import Client
from apps.tasks.models import Task, TaskComment
from apps.users.models import User


class Command(BaseCommand):
    help = "Seed rich demo/mock data for users, clients, tasks, and comments."

    def add_arguments(self, parser):
        parser.add_argument(
            "--reset",
            action="store_true",
            help="Clear existing CRM data (tasks, comments, clients) before seeding.",
        )

    def handle(self, *args, **options):
        demo_password = "password123"

        if options.get("reset"):
            TaskComment.objects.all().delete()
            Task.objects.all().delete()
            Client.objects.all().delete()

        # 1. Users (8 users across all roles + 1 deactivated user)
        users_spec = [
            {
                "email": "admin@webtexno.uz",
                "first_name": "Shoxrux",
                "last_name": "Xudoynazarov",
                "phone": "+998 90 123 45 67",
                "role": User.Role.ADMIN,
                "is_staff": True,
                "is_superuser": True,
                "is_active": True,
            },
            {
                "email": "manager@webtexno.uz",
                "first_name": "Azizbek",
                "last_name": "Karimov",
                "phone": "+998 93 456 78 90",
                "role": User.Role.MANAGER,
                "is_active": True,
            },
            {
                "email": "malika@webtexno.uz",
                "first_name": "Malika",
                "last_name": "Rustamova",
                "phone": "+998 97 701 22 33",
                "role": User.Role.MANAGER,
                "is_active": True,
            },
            {
                "email": "employee@webtexno.uz",
                "first_name": "Jasur",
                "last_name": "Toshmatov",
                "phone": "+998 99 888 11 22",
                "role": User.Role.EMPLOYEE,
                "is_active": True,
            },
            {
                "email": "dilnoza@webtexno.uz",
                "first_name": "Dilnoza",
                "last_name": "Alimova",
                "phone": "+998 91 333 44 55",
                "role": User.Role.EMPLOYEE,
                "is_active": True,
            },
            {
                "email": "jamshid@webtexno.uz",
                "first_name": "Jamshid",
                "last_name": "Qodirov",
                "phone": "+998 95 222 33 44",
                "role": User.Role.EMPLOYEE,
                "is_active": True,
            },
            {
                "email": "kamola@webtexno.uz",
                "first_name": "Kamola",
                "last_name": "Ismoilova",
                "phone": "+998 90 500 10 20",
                "role": User.Role.EMPLOYEE,
                "is_active": True,
            },
            {
                "email": "bobur@webtexno.uz",
                "first_name": "Bobur",
                "last_name": "Rahimov",
                "phone": "+998 94 555 66 77",
                "role": User.Role.EMPLOYEE,
                "is_active": False,
            },
        ]

        user_map: dict[str, User] = {}
        for spec in users_spec:
            email = spec["email"]
            defaults = {k: v for k, v in spec.items() if k != "email"}
            user_obj, _ = User.objects.get_or_create(email=email, defaults=defaults)
            if not user_obj.check_password(demo_password):
                user_obj.set_password(demo_password)
                user_obj.save(update_fields=["password"])
            user_map[email] = user_obj

        admin = user_map["admin@webtexno.uz"]
        mgr1 = user_map["manager@webtexno.uz"]
        mgr2 = user_map["malika@webtexno.uz"]
        emp1 = user_map["employee@webtexno.uz"]
        emp2 = user_map["dilnoza@webtexno.uz"]
        emp3 = user_map["jamshid@webtexno.uz"]
        emp4 = user_map["kamola@webtexno.uz"]

        # 2. Clients (14 active + 1 soft-deleted for pagination & permission tests)
        clients_spec = [
            ("Sardorbek Usmonov", "Toshkent Logistika MChJ", "+998 90 911 22 33", "sardor@toshlogistika.uz", "Toshkent sh., Chilonzor tumani", "Omborxona va yuk tashish avtomatizatsiyasi.", mgr1, False),
            ("Nodira Saidova", "Samarqand Tekstil Group", "+998 93 321 54 76", "n.saidova@samtekstil.uz", "Samarqand sh., Registon ko'chasi 42", "Eksport buyurtmalari va CRM integratsiyasi.", mgr1, False),
            ("Farrux Mamatov", "Buxoro Savdo Markazi", "+998 97 210 98 76", "farrux@buxorosavdo.uz", "Buxoro sh., I. Karimov ko'chasi 104", "Onlayn do'kon va to'lov shlyuzlari.", admin, False),
            ("Zilola Xasanova", "Farg'ona Meva Export", "+998 91 654 32 10", "zilola@ferganaexport.uz", "Farg'ona sh., Al-Farg'oniy 29", "Xalqaro hamkorlar va shartnomalar nazorati.", mgr1, False),
            ("Rustamjon Aliyev", "Navoiy Agro Klaster", "+998 99 404 50 60", "info@navoiyagro.uz", "Navoiy vil., Karmana tumani", "Qishloq xo'jaligi mahsulotlari hisoboti.", mgr2, False),
            ("Otabek Nurmatov", "Andijon Avto Servis", "+998 94 777 88 99", "otabek@andijonavto.uz", "Andijon sh., Bobur shoh ko'chasi 77", "Mijozlar navbati va servis tarixi tizimi.", mgr2, False),
            ("Madina Karimova", "Namangan Qurilish Invest", "+998 90 312 45 88", "madina@namqurilish.uz", "Namangan sh., Navoiy ko'chasi 14", "Kvartiralar sotuvi va shartnoma CRM.", mgr1, False),
            ("Bekzod Rajabov", "Xorazm Turizm Portal", "+998 93 808 90 10", "bekzod@xivatour.uz", "Urganch sh., Al-Xorazmiy 5", "Mehmonxona va gid bron qilish platformasi.", mgr1, False),
            ("Shohruh Mirzayev", "Qashqadaryo Neft Servis", "+998 99 711 22 00", "shohruh@qashneft.uz", "Qarshi sh., Mustaqillik 19", "Texnik xizmat ko'rsatish jadvallari.", admin, False),
            ("Gulnora Rahimova", "Jizzax Elektronika", "+998 91 445 66 77", "gulnora@jizzaxtech.uz", "Jizzax sh., Sharof Rashidov 33", "Kafolat talonlari va servis markazi.", mgr1, False),
            ("Umidjon Tursunov", "Sirdaryo Don Mahsulotlari", "+998 95 600 12 34", "umid@sirdon.uz", "Guliston sh., Tinchlik 11", "Ombor kirimi va chiqimi nazorati.", mgr2, False),
            ("Sevara Abdullayeva", "Surxondaryo Tibbiyot Markazi", "+998 97 512 34 56", "sevara@surxonmed.uz", "Termiz sh., At-Termiziy 8", "Bemorlar qabuli va SMS xabarnomalar.", mgr1, False),
            ("Temur Berdiyev", "Nukus IT Akademiya", "+998 90 778 99 00", "temur@nukusit.uz", "Nukus sh., Berdax 21", "O'quvchilar va to'lovlar hisoboti.", admin, False),
            ("Lola Nazarova", "Webtexno Hamkorlik", "+998 93 111 00 99", "lola@webtexno-partner.uz", "Toshkent sh., Yunusobod 88", "Dizayn tizimi va korporativ hamkorlik.", mgr1, False),
            ("Arxiv Mijoz (O'chirilgan)", "Yopilgan Kompaniya MChJ", "+998 90 000 00 00", "archive@example.uz", "Toshkent", "Yumshoq o'chirilgan mijoz namunasi.", mgr1, True),
        ]

        client_map: dict[str, Client] = {}
        for full_name, company, phone, email, addr, desc, owner, is_del in clients_spec:
            client_obj, _ = Client.objects.get_or_create(
                full_name=full_name,
                defaults={
                    "company_name": company,
                    "phone": phone,
                    "email": email,
                    "address": addr,
                    "description": desc,
                    "created_by": owner,
                    "is_deleted": is_del,
                },
            )
            client_map[full_name] = client_obj

        # 3. Tasks (18 tasks covering all statuses, priorities, overdue, and pagination)
        now = timezone.now()
        tasks_spec = [
            ("API hujjatlarini Swagger orqali yakunlash", "Barcha endpointlar uchun OpenAPI sxemalarini tekshirish.", "Sardorbek Usmonov", emp1, mgr1, Task.Status.IN_PROGRESS, Task.Priority.URGENT, -2),
            ("CRM dizayn maketini tasdiqlatish", "Mijozga Figma maketini taqdim etish va tasdiqlatish.", "Nodira Saidova", emp1, mgr1, Task.Status.NEW, Task.Priority.HIGH, 3),
            ("Payme va Click integratsiyasi", "Test muhitida to'lov shlyuzlarini sozlash.", "Farrux Mamatov", emp1, admin, Task.Status.COMPLETED, Task.Priority.MEDIUM, -1),
            ("Shartnoma PDF eksport modulini tuzatish", "Shriftlar va QR-kod joylashuvini to'g'rilash.", "Zilola Xasanova", emp1, mgr1, Task.Status.NEW, Task.Priority.URGENT, -1),
            ("Kvartira bron qilish taqvimini ulash", "Oylik va haftalik ko'rinishlarni qo'shish.", "Madina Karimova", emp1, mgr1, Task.Status.IN_PROGRESS, Task.Priority.HIGH, 5),
            ("Turizm portali uchun ko'p tilli tarjima", "UZ, RU, EN matnlarini JSON faylga chiqarish.", "Bekzod Rajabov", emp1, mgr1, Task.Status.CANCELLED, Task.Priority.LOW, 2),
            ("Tibbiyot markazi SMS shlyuzini sinash", "Eskiz.uz API orqali tasdiqlash xabarlarini yuborish.", "Sevara Abdullayeva", emp1, mgr1, Task.Status.COMPLETED, Task.Priority.MEDIUM, -4),
            ("Navoiy Agro bazasini PostgreSQL ga ko'chirish", "Eski Excel jadvallarini tozalab import qilish.", "Rustamjon Aliyev", emp2, mgr2, Task.Status.COMPLETED, Task.Priority.HIGH, -3),
            ("Avto servis navbat monitori UI", "Katta ekran uchun real-time navbat jadvali.", "Otabek Nurmatov", emp2, mgr2, Task.Status.IN_PROGRESS, Task.Priority.MEDIUM, 4),
            ("Kafolat talonlari QR skaneri", "Mobil kameradan seriya raqamini o'qish.", "Gulnora Rahimova", emp2, mgr1, Task.Status.NEW, Task.Priority.HIGH, -3),
            ("Sirdaryo Don ombor hisoboti eksporti", "Excel va CSV yuklab olish tugmalarini qo'shish.", "Umidjon Tursunov", emp3, mgr2, Task.Status.NEW, Task.Priority.MEDIUM, 6),
            ("Neft servis texnik ko'rik ogohlantirishlari", "Muddati yaqinlashgan texnikalar uchun email eslatma.", "Shohruh Mirzayev", emp3, admin, Task.Status.IN_PROGRESS, Task.Priority.URGENT, -1),
            ("Nukus IT Akademiya to'lov grafigi", "Oylik to'lovlar bo'yicha qarzdorlik filtri.", "Temur Berdiyev", emp4, admin, Task.Status.NEW, Task.Priority.LOW, 7),
            ("Webtexno dizayn tizimi rang tokenlari", "Dark va Light rejim uchun CSS o'zgaruvchilar.", "Lola Nazarova", emp4, mgr1, Task.Status.COMPLETED, Task.Priority.MEDIUM, -5),
            ("Logistika GPS treker webhook ulash", "Real vaqtda yuk mashinalari koordinatasini saqlash.", "Sardorbek Usmonov", emp2, mgr1, Task.Status.IN_PROGRESS, Task.Priority.URGENT, 1),
            ("Samarqand Tekstil buyurtma statuslari", "Ishlab chiqarish bosqichlari bo'yicha Kanban.", "Nodira Saidova", emp3, mgr1, Task.Status.NEW, Task.Priority.HIGH, 2),
            ("Buxoro Savdo ombor qoldig'i sinxronizatsiyasi", "1C tizimi bilan kunlik sinxronizatsiya.", "Farrux Mamatov", emp4, admin, Task.Status.CANCELLED, Task.Priority.LOW, -2),
            ("Yangi mijoz uchun boshlang'ich tahlil", "Texnik topshiriq yig'ish (hali xodimga biriktirilmagan).", "Lola Nazarova", None, mgr1, Task.Status.NEW, Task.Priority.MEDIUM, 4),
        ]

        task_map: dict[str, Task] = {}
        for title, desc, client_name, assignee, creator, st, prio, due_offset in tasks_spec:
            task_obj, _ = Task.objects.get_or_create(
                title=title,
                defaults={
                    "description": desc,
                    "client": client_map[client_name],
                    "assigned_to": assignee,
                    "created_by": creator,
                    "status": st,
                    "priority": prio,
                    "due_date": now + timedelta(days=due_offset),
                },
            )
            task_map[title] = task_obj

        # 4. TaskComments (realistic multi-author comments)
        comments_spec = [
            ("API hujjatlarini Swagger orqali yakunlash", emp1, "Swagger endpointlari tekshirildi, faqat filter parametrlari qoldi."),
            ("API hujjatlarini Swagger orqali yakunlash", mgr1, "Bugun kechgacha tugatish muhim, mijoz kutmoqda."),
            ("API hujjatlarini Swagger orqali yakunlash", admin, "Redoc ko'rinishini ham tekshirib qo'yinglar."),
            ("CRM dizayn maketini tasdiqlatish", mgr1, "Mijozga Figma havolasi yuborildi."),
            ("CRM dizayn maketini tasdiqlatish", emp1, "Mobil 375px ko'rinish bo'yicha bir nechta tuzatish kiritdim."),
            ("Shartnoma PDF eksport modulini tuzatish", emp1, "DejaVuSans shriftini uladik, kirill va lotin to'g'ri chiqyapti."),
            ("Kvartira bron qilish taqvimini ulash", mgr1, "Ranglar kodlanishini statusga moslang."),
            ("Neft servis texnik ko'rik ogohlantirishlari", emp3, "SMTP sozlamalari test qilindi, xabarlar yetib bormoqda."),
            ("Logistika GPS treker webhook ulash", emp2, "Webhook payload formati hujjatlashtirildi."),
        ]

        for task_title, author, text in comments_spec:
            task_obj = task_map.get(task_title)
            if task_obj:
                TaskComment.objects.get_or_create(
                    task=task_obj,
                    user=author,
                    comment=text,
                )

        self.stdout.write(
            self.style.SUCCESS(
                f"Mock data tayyor: {User.objects.count()} user, "
                f"{Client.objects.filter(is_deleted=False).count()} mijoz, "
                f"{Task.objects.count()} topshiriq, "
                f"{TaskComment.objects.count()} izoh."
            )
        )
