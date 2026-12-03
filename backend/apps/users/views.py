from drf_spectacular.utils import extend_schema
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from apps.common.permissions import IsActiveUser, IsAdmin, IsAdminOrManager
from apps.users.models import User
from apps.users.serializers import (
    ChangePasswordSerializer,
    CustomTokenObtainPairSerializer,
    LogoutSerializer,
    MeUpdateSerializer,
    UserAdminCreateUpdateSerializer,
    UserBriefSerializer,
    UserSerializer,
)


@extend_schema(tags=["Auth"])
class LoginView(TokenObtainPairView):
    """Authenticate active user with email and password and return JWT pair."""

    serializer_class = CustomTokenObtainPairSerializer
    permission_classes = (AllowAny,)


@extend_schema(tags=["Auth"])
class CustomTokenRefreshView(TokenRefreshView):
    """Refresh an access token using a valid refresh token."""

    permission_classes = (AllowAny,)


@extend_schema(tags=["Auth"], request=LogoutSerializer, responses={200: None})
class LogoutView(APIView):
    """Blacklist the provided refresh token on logout."""

    permission_classes = (IsActiveUser,)

    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {"detail": "Tizimdan muvaffaqiyatli chiqildi."},
            status=status.HTTP_200_OK,
        )


@extend_schema(tags=["Auth"])
class MeView(APIView):
    """Retrieve or partially update the currently authenticated user's profile."""

    permission_classes = (IsActiveUser,)

    @extend_schema(responses=UserSerializer)
    def get(self, request):
        return Response(UserSerializer(request.user).data)

    @extend_schema(request=MeUpdateSerializer, responses=UserSerializer)
    def patch(self, request):
        serializer = MeUpdateSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(UserSerializer(request.user).data)


@extend_schema(tags=["Auth"], request=ChangePasswordSerializer, responses={200: None})
class ChangePasswordView(APIView):
    """Allow an authenticated active user to change their own password."""

    permission_classes = (IsActiveUser,)

    def post(self, request):
        serializer = ChangePasswordSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {"detail": "Parol muvaffaqiyatli yangilandi."},
            status=status.HTTP_200_OK,
        )


@extend_schema(tags=["Users"])
class UserViewSet(viewsets.ModelViewSet):
    """Admin-only CRUD and activation/deactivation management for users."""

    queryset = User.objects.all().order_by("-created_at")
    serializer_class = UserAdminCreateUpdateSerializer
    permission_classes = (IsAdmin,)
    filterset_fields = ("role", "is_active")
    search_fields = ("first_name", "last_name", "email", "phone")
    ordering_fields = ("created_at", "first_name", "last_name", "email", "role")

    @staticmethod
    def _set_active_status(target_user: User, actor: User, is_active: bool) -> User:
        if not is_active and target_user == actor:
            raise ValidationError({"detail": "O'zingizni faolsizlantira olmaysiz."})
        target_user.is_active = is_active
        target_user.save(update_fields=["is_active", "updated_at"])
        return target_user

    def destroy(self, request, *args, **kwargs):
        self._set_active_status(self.get_object(), request.user, is_active=False)
        return Response(status=status.HTTP_204_NO_CONTENT)

    @extend_schema(request=None, responses=UserSerializer)
    @action(detail=True, methods=["post"])
    def deactivate(self, request, pk=None):
        user = self._set_active_status(self.get_object(), request.user, is_active=False)
        return Response(UserSerializer(user).data)

    @extend_schema(request=None, responses=UserSerializer)
    @action(detail=True, methods=["post"])
    def activate(self, request, pk=None):
        user = self._set_active_status(self.get_object(), request.user, is_active=True)
        return Response(UserSerializer(user).data)

    @extend_schema(responses=UserBriefSerializer(many=True))
    @action(
        detail=False,
        methods=["get"],
        permission_classes=[IsAdminOrManager],
        pagination_class=None,
    )
    def assignees(self, request):
        """List active users available for task assignment (Admin & Manager)."""
        active_users = User.objects.filter(is_active=True).order_by("first_name", "last_name")
        return Response(UserBriefSerializer(active_users, many=True).data)
