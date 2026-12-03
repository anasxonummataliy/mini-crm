from rest_framework.permissions import BasePermission


class IsCommentAuthor(BasePermission):
    """Allow modification or deletion only by the comment's author."""

    def has_object_permission(self, request, view, obj) -> bool:
        return obj.user_id == request.user.id
