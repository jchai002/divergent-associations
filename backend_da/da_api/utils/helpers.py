import string
from django.apps import apps

def encode_id(num: int, padding: str = "DA") -> str:
    """Encode an integer by adding padding as a prefix."""
    return f"{padding}{num}"


def decode_id(encoded: str, padding: str = "DA") -> int:
    """Decode by removing the padding and returning the integer."""
    if not encoded.startswith(padding):
        raise ValueError(f"Encoded string does not start with the expected padding: {padding}")
    return int(encoded[len(padding):])


def get_model_class(language):
    """Return the appropriate model class based on the language."""
    if language == "ch":
        return apps.get_model('da_api', 'ChineseMachineData')
    elif language == "en":
        return apps.get_model('da_api', 'EnglishMachineData')
    else:
        return None
