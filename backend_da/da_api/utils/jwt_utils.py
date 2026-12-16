import jwt
from django.conf import settings
from rest_framework_simplejwt.tokens import AccessToken

def get_user_from_jwt(token_str):
    """
    Decode a JWT token without database lookups.
    Returns user info directly from the token payload.

    Args:
        token_str: The JWT token string (without 'Bearer ' prefix)

    Returns:
        dict: User info from the token payload, or None if token is invalid
    """
    try:
        # Remove Bearer prefix if present
        if token_str.startswith('Bearer '):
            token_str = token_str.split(' ')[1]

        # Decode the token
        payload = jwt.decode(
            token_str,
            settings.SECRET_KEY,
            algorithms=["HS256"]
        )

        # Extract user info from payload
        user_info = {
            'user_id': payload.get('user_id'),
            'username': payload.get('username'),
            'role': payload.get('role', None),
        }

        return user_info
    except jwt.ExpiredSignatureError:
        return None
    except (jwt.InvalidTokenError, ValueError, AttributeError):
        return None
