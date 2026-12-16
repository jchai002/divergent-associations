import os
import secrets
import requests
import json
import random

base_url = os.getenv("SITE_BASE_URL", "http://localhost:8000").rstrip("/") + "/"
# base_url = "http://localhost:8000/"
def create_instructor_account( first_name, last_name, email, password, student_session_limit, created_session_limit, is_trial_instructor):
    url = f"{base_url}/api/instructor-sign-up/"

    payload = {
        # "authorization_code": auth_code,
        "instructor": {
            "first_name": first_name,
            "last_name": last_name,
            "email": email,
            "student_session_limit": student_session_limit,
            "created_session_limit": created_session_limit,
            "is_trial_instructor": is_trial_instructor
        },
        "password": password
    }

    headers = {
        "Content-Type": "application/json"
    }
    response = requests.post(url, json=payload, headers=headers, timeout=30)

    if response.status_code == 201:
        return response.json()
    else:
        print(f"Error: {response.status_code}")
        print(response.json())
        return None

def generate_random_fake_code_email():
    # Generate 10-character random code with letters and numbers
    import string
    random_code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=10))
    return random_code

def generate_random_password():
    import string
    password=secrets.token_urlsafe(18)
    return password
