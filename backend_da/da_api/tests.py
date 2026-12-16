import secrets
from django.contrib.auth.models import User
from django.core.cache import cache
from django.test import TestCase, override_settings
from rest_framework.test import APIClient
from .models import ClassSession, StudentSession, UserProfile


@override_settings(ALLOWED_HOSTS=['testserver'])
class LocalFlowTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.password = secrets.token_urlsafe(18)
        cache.clear()
        response = self.client.post('/api/instructor-sign-up/', {
            'instructor': {'email': 'teacher@example.com', 'first_name': 'Local',
                           'last_name': 'Teacher', 'student_session_limit': 1},
            'password': self.password,
        }, format='json')
        self.assertEqual(response.status_code, 201)
        self.instructor_token = response.data['access']
        self.session = ClassSession.objects.get()
        self.student_payload = {
            'student': {'email': 'student@example.com', 'first_name': 'Local', 'last_name': 'Student'},
            'invite_code': self.session.invite_code, 'password': self.password,
        }

    def test_instructor_class_and_student_flow(self):
        self.client.credentials(HTTP_AUTHORIZATION='Bearer ' + self.instructor_token)
        response = self.client.get('/api/class-session/')
        self.assertEqual(response.status_code, 200)
        self.client.credentials()
        response = self.client.post('/api/student-sign-up/', self.student_payload, format='json')
        self.assertEqual(response.status_code, 201)
        self.client.credentials(HTTP_AUTHORIZATION='Bearer ' + response.data['access'])
        self.assertEqual(self.client.get('/api/user/details/').status_code, 200)
        session_id = response.data['sessions'][0]['student_session']['id']
        self.assertEqual(self.client.get(f'/api/student-session/{session_id}/exercises/').status_code, 200)
        self.assertEqual(self.client.get('/api/machine-data/options/?language=en').status_code, 200)
        self.client.credentials()
        # Returning students can rejoin even when the class is at its account limit.
        self.assertEqual(self.client.post('/api/student-sign-up/', self.student_payload, format='json').status_code, 201)
        self.assertEqual(StudentSession.objects.count(), 1)

    def test_cached_login_cannot_bypass_password_or_disabled_account(self):
        payload = {'username': 'teacher@example.com', 'password': self.password}
        self.assertEqual(self.client.post('/api/auth/token/', payload).status_code, 200)
        payload['password'] = secrets.token_urlsafe(18)
        self.assertEqual(self.client.post('/api/auth/token/', payload).status_code, 401)
        user = User.objects.get(username='teacher@example.com')
        user.is_active = False
        user.save()
        payload['password'] = self.password
        self.assertEqual(self.client.post('/api/auth/token/', payload).status_code, 401)

    def test_student_signup_cannot_reset_existing_password(self):
        self.assertEqual(self.client.post('/api/student-sign-up/', self.student_payload, format='json').status_code, 201)
        self.student_payload['password'] = secrets.token_urlsafe(18)
        self.assertEqual(self.client.post('/api/student-sign-up/', self.student_payload, format='json').status_code, 401)
        self.assertTrue(User.objects.get(username='student@example.com').check_password(self.password))

    def test_duplicate_instructor_cannot_reset_password(self):
        response = self.client.post('/api/instructor-sign-up/', {
            'instructor': {'email': 'teacher@example.com', 'first_name': 'Other', 'last_name': 'Teacher'},
            'password': secrets.token_urlsafe(18),
        }, format='json')
        self.assertEqual(response.status_code, 401)
        self.assertTrue(User.objects.get(username='teacher@example.com').check_password(self.password))

    def test_malformed_signup_is_rejected(self):
        for endpoint in ['student-sign-up', 'instructor-sign-up']:
            self.assertEqual(self.client.post('/api/' + endpoint + '/', {}, format='json').status_code, 400)
