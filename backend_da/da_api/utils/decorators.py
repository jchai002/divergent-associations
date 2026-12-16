# utils/decorators.py

from django.conf import settings
from functools import wraps
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status
from .jwt_utils import get_user_from_jwt

def dev_allow_anonymous(view_func):
    """
    Decorator to allow access to the view in development mode without authentication.
    If DEBUG is False, enforces authentication.
    """
    @wraps(view_func)
    def _wrapped_view(self, request, *args, **kwargs):
        # Allow unauthenticated access if in development mode
        if settings.DEBUG:
            return view_func(self, request, *args, **kwargs)

        # Otherwise, enforce that the user is authenticated
        if not request.user.is_authenticated:
            raise PermissionDenied("Authentication is required.")

        return view_func(self, request, *args, **kwargs)

    return _wrapped_view



def bypass_permissions(view_class):
    """Decorator to override permission classes with AllowAny for development."""
    view_class.permission_classes = [AllowAny]
    return view_class


def role_required(allowed_roles):
    """Decorator to allow access only to specified roles."""
    def decorator(view_func):
        @wraps(view_func)
        def _wrapped_view(self, request, *args, **kwargs):
            if not request.user.is_authenticated:
                return Response({'error': 'Authentication required'}, status=status.HTTP_401_UNAUTHORIZED)

            # Try to get role from JWT token first to reduce DB lookups
            auth_header = request.META.get('HTTP_AUTHORIZATION', '')
            if auth_header.startswith('Bearer '):
                user_info = get_user_from_jwt(auth_header)
                if user_info and 'role' in user_info and user_info['role'] in allowed_roles:
                    return view_func(self, request, *args, **kwargs)

            # Fallback to database lookup if JWT extraction fails
            user_role = request.user.profile.role
            if user_role not in allowed_roles:
                return Response({'error': 'Permission denied'}, status=status.HTTP_403_FORBIDDEN)

            return view_func(self, request, *args, **kwargs)
        return _wrapped_view
    return decorator
