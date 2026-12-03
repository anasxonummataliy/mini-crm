from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken

from apps.users.models import User


class UserBriefSerializer(serializers.ModelSerializer):
    """Lightweight user representation for nested fields and assignee lists."""

    class Meta:
        model = User
        fields = ("id", "first_name", "last_name", "email", "role")
        read_only_fields = fields


class UserSerializer(serializers.ModelSerializer):
    """Public profile representation of a user."""

    class Meta:
        model = User
        fields = (
            "id",
            "first_name",
            "last_name",
            "email",
            "phone",
            "role",
            "is_active",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "role", "is_active", "created_at", "updated_at")


class MeUpdateSerializer(serializers.ModelSerializer):
    """Allow authenticated users to update only their own personal details."""

    class Meta:
        model = User
        fields = ("first_name", "last_name", "phone")


class ChangePasswordSerializer(serializers.Serializer):
    """Validate current password and update to a new hashed password."""

    current_password = serializers.CharField(write_only=True, required=True)
    new_password = serializers.CharField(
        write_only=True,
        required=True,
        validators=[validate_password],
    )

    def validate_current_password(self, value: str) -> str:
        user = self.context["request"].user
        if not user.check_password(value):
            raise serializers.ValidationError("Joriy parol noto'g'ri.")
        return value

    def save(self, **kwargs):
        user = self.context["request"].user
        user.set_password(self.validated_data["new_password"])
        user.save(update_fields=["password", "updated_at"])
        return user


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Authenticate active users via email/password and include user payload."""

    def validate(self, attrs):
        email = attrs.get(self.username_field)
        password = attrs.get("password")

        existing_user = User.objects.filter(email__iexact=email).first()
        if existing_user and not existing_user.is_active:
            raise serializers.ValidationError(
                {"detail": "Foydalanuvchi hisobi faolsizlantirilgan."}
            )

        user = authenticate(
            request=self.context.get("request"),
            email=email,
            password=password,
        )
        if not user:
            raise serializers.ValidationError(
                {"detail": "Email yoki parol noto'g'ri."}
            )

        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data


class LogoutSerializer(serializers.Serializer):
    """Blacklist a refresh token on logout."""

    refresh = serializers.CharField()

    def validate(self, attrs):
        self.token = attrs["refresh"]
        return attrs

    def save(self, **kwargs):
        try:
            RefreshToken(self.token).blacklist()
        except Exception as exc:
            raise serializers.ValidationError({"refresh": "Token yaroqsiz."}) from exc


class UserAdminCreateUpdateSerializer(serializers.ModelSerializer):
    """Admin-only serializer for creating and managing users and roles."""

    password = serializers.CharField(
        write_only=True,
        required=False,
        validators=[validate_password],
        style={"input_type": "password"},
    )

    class Meta:
        model = User
        fields = (
            "id",
            "first_name",
            "last_name",
            "email",
            "phone",
            "role",
            "is_active",
            "password",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")

    def validate(self, attrs):
        if self.instance is None and not attrs.get("password"):
            raise serializers.ValidationError(
                {"password": "Yangi foydalanuvchi uchun parol majburiy."}
            )
        return attrs

    def create(self, validated_data):
        password = validated_data.pop("password")
        return User.objects.create_user(password=password, **validated_data)

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
        instance.save()
        return instance
