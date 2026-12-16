import os
import requests
import logging
from django.conf import settings
import certifi
logger = logging.getLogger(__name__)

CERT_PATH = certifi.where()


LOCAL_API_BASE_URL = os.getenv('LOCAL_API_BASE_URL')
RUGU_AUTHORIZATION_TOKEN = os.getenv('RUGU_AUTHORIZATION_TOKEN')
RUGU_API_BASE_URL = os.getenv('RUGU_API_BASE_URL')

# Language Mapping
LANGUAGE_MAPPING = {
    "en": "en",          # English
    "ch": "zh-Hans",     # Simplified Chinese
    "zh-Hans": "zh-Hans" # Support for direct zh-Hans if passed
}

# Check Valid Word Function
def is_valid_word(word, language="en"):
    """Check if a word is valid via external API."""
    mapped_language = LANGUAGE_MAPPING.get(language)  # Default to 'en'
    url = f"{RUGU_API_BASE_URL}/data-word-check/{word}/?language={mapped_language}"
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"token {RUGU_AUTHORIZATION_TOKEN}",
    }
    try:
        response = requests.get(url, headers=headers, verify=CERT_PATH, timeout=30)
        response.raise_for_status()
        return response.json()
    except requests.RequestException as e:
        logger.error(f"Failed to validate word: {e}")
        return None

# Grade Responses Function
def grade_responses(answers, language="en"):
    """Send responses to the external API and wait for an async callback."""
    mapped_language = LANGUAGE_MAPPING.get(language)  # Default to 'en'
    url = f"{RUGU_API_BASE_URL}/apis/"
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"token {RUGU_AUTHORIZATION_TOKEN}",
    }

    callback_url = f"{LOCAL_API_BASE_URL}/grade_callback/"

    data = {
        "customer_id": os.getenv("RUGU_CUSTOMER_ID", "da"),
        "method": "Divergent",
        "callback_url": callback_url,  # Pass the callback URL
        "params": {
            "answers": answers,
            "language": mapped_language,
        },
    }

    try:
        response = requests.post(url, json=data, headers=headers, verify=CERT_PATH, timeout=30)
        response.raise_for_status()

        if response.status_code == 200 and response.json().get('errorCode') == 0:
            request_id = response.json()['data']['request_id']
            return {"request_id": request_id, "message": "Grading initiated, waiting for callback"}
        else:
            logger.error("Failed to get request ID or encountered an error in the response.")
            return None
    except requests.RequestException as e:
        logger.error(f"Request failed: {e}")
        return None
