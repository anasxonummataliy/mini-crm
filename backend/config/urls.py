from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)

urlpatterns = [
    path("admin/", admin.site.urls),
    # API v1
    path("api/v1/auth/", include("apps.users.auth_urls")),
    path("api/v1/users/", include("apps.users.urls")),
    path("api/v1/clients/", include("apps.clients.urls")),
    path("api/v1/tasks/", include("apps.tasks.urls")),
    path("api/v1/comments/", include("apps.tasks.comment_urls")),
    path("api/v1/dashboard/", include("apps.dashboard.urls")),
    path("api/v1/ai/", include("apps.ai.urls")),
    # OpenAPI / Swagger / Redoc
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
]
