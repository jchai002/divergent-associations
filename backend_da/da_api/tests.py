import secrets
import csv
from copy import deepcopy
from decimal import Decimal
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import Mock, patch

import requests
from django.contrib.auth.models import User
from django.core.cache import cache
from django.test import SimpleTestCase, TestCase, override_settings
from rest_framework.test import APIClient
from .models import (
    ClassSession, StudentSession, UserProfile, Instructor, Exercise,
    EnglishMachineData, ChineseMachineData, Word, ExerciseWord,
)
from . import external_api
from .management.commands.seed_eng import Command as SeedEnglish
from .management.commands.seed_chn import Command as SeedChinese


@override_settings(ALLOWED_HOSTS=['testserver'])
class AccountFlowFixture(TestCase):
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

class LocalFlowTests(AccountFlowFixture):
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


class ClassAuthorizationTests(AccountFlowFixture):
    def setUp(self):
        super().setUp()
        self.owner = User.objects.get(username='teacher@example.com')
        self.client.force_authenticate(self.owner)
        self.url = f'/api/class-session/{self.session.invite_code}/'

    def test_owner_can_select_and_clear_active_exercise(self):
        for value in ('individual', None):
            with self.subTest(active_exercise=value):
                response = self.client.patch(self.url, {'active_exercise': value}, format='json')
                self.assertEqual(response.status_code, 200)
                self.session.refresh_from_db()
                self.assertEqual(self.session.active_exercise, value)

    def test_other_instructor_cannot_change_class(self):
        user = User.objects.create_user('other@example.com', password=self.password)
        profile = UserProfile.objects.create(user=user, role='instructor')
        Instructor.objects.create(profile=profile)
        self.client.force_authenticate(user)
        response = self.client.patch(self.url, {'active_exercise': 'team'}, format='json')
        self.assertEqual(response.status_code, 403)
        self.session.refresh_from_db()
        self.assertIsNone(self.session.active_exercise)

    def test_other_instructor_cannot_read_class(self):
        user = User.objects.create_user('other@example.com', password=self.password)
        profile = UserProfile.objects.create(user=user, role='instructor')
        Instructor.objects.create(profile=profile)
        self.client.force_authenticate(user)
        self.assertEqual(self.client.get(self.url).status_code, 403)

    def test_anonymous_cannot_change_class(self):
        self.client.force_authenticate(user=None)
        response = self.client.patch(self.url, {'active_exercise': 'team'}, format='json')
        self.assertEqual(response.status_code, 401)
        self.session.refresh_from_db()
        self.assertIsNone(self.session.active_exercise)

    def test_student_cannot_change_class(self):
        self.client.force_authenticate(user=None)
        response = self.client.post('/api/student-sign-up/', self.student_payload, format='json')
        self.assertEqual(response.status_code, 201)
        self.client.credentials(HTTP_AUTHORIZATION='Bearer ' + response.data['access'])
        self.assertEqual(self.client.patch(self.url, {'active_exercise': 'team'}, format='json').status_code, 403)
        self.session.refresh_from_db()
        self.assertIsNone(self.session.active_exercise)

    def test_invalid_exercise_type_does_not_change_class(self):
        response = self.client.patch(self.url, {'active_exercise': 'not-an-exercise'}, format='json')
        self.assertEqual(response.status_code, 400)
        self.session.refresh_from_db()
        self.assertIsNone(self.session.active_exercise)


class SignupBoundaryTests(AccountFlowFixture):
    def test_unknown_invite_does_not_create_account(self):
        self.student_payload['invite_code'] = 'UNKNOWN'
        response = self.client.post('/api/student-sign-up/', self.student_payload, format='json')
        self.assertEqual(response.status_code, 404)
        self.assertFalse(User.objects.filter(username='student@example.com').exists())
        self.assertEqual(StudentSession.objects.count(), 0)

    def test_short_password_does_not_create_account(self):
        payloads = {
            'student': self.student_payload,
            'instructor': {'instructor': {'email': 'new@example.com', 'first_name': 'New', 'last_name': 'Teacher'}},
        }
        for role, payload in payloads.items():
            with self.subTest(role=role):
                payload = deepcopy(payload)
                payload['password'] = 'short'
                response = self.client.post(f'/api/{role}-sign-up/', payload, format='json')
                self.assertEqual(response.status_code, 400)
                self.assertEqual(User.objects.count(), 1)

    def test_full_class_does_not_create_second_student(self):
        self.assertEqual(self.client.post('/api/student-sign-up/', self.student_payload, format='json').status_code, 201)
        self.student_payload['student']['email'] = 'second@example.com'
        response = self.client.post('/api/student-sign-up/', self.student_payload, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertFalse(User.objects.filter(username='second@example.com').exists())
        self.assertEqual(StudentSession.objects.count(), 1)

    def test_disabled_student_cannot_rejoin(self):
        self.assertEqual(self.client.post('/api/student-sign-up/', self.student_payload, format='json').status_code, 201)
        user = User.objects.get(username='student@example.com')
        user.is_active = False
        user.save()
        response = self.client.post('/api/student-sign-up/', self.student_payload, format='json')
        self.assertEqual(response.status_code, 401)
        self.assertNotIn('access', response.data)
        self.assertEqual(StudentSession.objects.count(), 1)

    def test_instructor_email_cannot_register_as_student(self):
        self.student_payload['student']['email'] = 'teacher@example.com'
        self.assertEqual(self.client.post('/api/student-sign-up/', self.student_payload, format='json').status_code, 400)
        self.assertEqual(UserProfile.objects.get(user__username='teacher@example.com').role, 'instructor')
        self.assertEqual(StudentSession.objects.count(), 0)

    def test_class_creation_quota_does_not_create_extra_class(self):
        self.client.credentials(HTTP_AUTHORIZATION='Bearer ' + self.instructor_token)
        self.assertEqual(self.client.post('/api/class-session/', {}, format='json').status_code, 403)
        self.assertEqual(ClassSession.objects.count(), 1)


class PrivateSeedSafetyTests(TestCase):
    datasets = (
        ('da_api.management.commands.seed_eng', SeedEnglish, EnglishMachineData, 'machine_data_eng.csv'),
        ('da_api.management.commands.seed_chn', SeedChinese, ChineseMachineData, 'machine_data_chn.csv'),
    )

    def fixture_row(self, index='existing'):
        return dict(index=index, model_name='synthetic-test-model', temperature=0.5,
                    prompt_name='test', prompt_task='test', dat=1.0,
                    **{f'noun_{i}': f'synthetic-word-{i}' for i in range(10)})

    def test_missing_private_csv_preserves_existing_records(self):
        for module, command_class, model, filename in self.datasets:
            with self.subTest(language=model.__name__), TemporaryDirectory() as directory:
                row = model.objects.create(**self.fixture_row())
                # Relocate only the command's path resolution, never read private local CSVs.
                fake_script = Path(directory) / 'a/b/c/command.py'
                errors = StringIO()
                with patch(module + '.Path', return_value=fake_script):
                    command_class(stdout=StringIO(), stderr=errors).handle(limit=0)
                self.assertIn('File not found', errors.getvalue())
                self.assertTrue(model.objects.filter(pk=row.pk).exists())

    def test_unreadable_private_csv_preserves_existing_records(self):
        for module, command_class, model, filename in self.datasets:
            with self.subTest(language=model.__name__), TemporaryDirectory() as directory:
                row = model.objects.create(**self.fixture_row())
                folder = Path(directory) / 'csv'
                folder.mkdir()
                (folder / filename).touch()
                errors = StringIO()
                with patch(module + '.Path', return_value=Path(directory) / 'a/b/c/command.py'):
                    with patch('builtins.open', side_effect=PermissionError('synthetic permission failure')):
                        command_class(stdout=StringIO(), stderr=errors).handle(limit=0)
                self.assertIn('synthetic permission failure', errors.getvalue())
                self.assertTrue(model.objects.filter(pk=row.pk).exists())

    def test_synthetic_csv_loads_with_limit_for_both_languages(self):
        for module, command_class, model, filename in self.datasets:
            with self.subTest(language=model.__name__), TemporaryDirectory() as directory:
                model.objects.create(**self.fixture_row())
                folder = Path(directory) / 'csv'
                folder.mkdir()
                columns = [f'noun_{i}' for i in range(10)]
                metadata = ['index', 'model_name', 'temperature', 'prompt_name', 'prompt_task']
                fields = metadata + columns + ['dat']
                if model is ChineseMachineData:
                    fields = ['extra'] + columns + metadata + ['dat']
                with (folder / filename).open('w', newline='') as file:
                    writer = csv.DictWriter(file, fieldnames=fields)
                    writer.writeheader()
                    for index in ('synthetic-one', 'synthetic-two'):
                        row = self.fixture_row(index)
                        if model is ChineseMachineData:
                            row['extra'] = 0
                        writer.writerow(row)
                errors = StringIO()
                with patch(module + '.Path', return_value=Path(directory) / 'a/b/c/command.py'):
                    command_class(stdout=StringIO(), stderr=errors).handle(limit=1)
                self.assertEqual(errors.getvalue(), '')
                self.assertEqual(list(model.objects.values_list('index', flat=True)), ['synthetic-one'])


class ScoringAdapterTests(SimpleTestCase):
    def setUp(self):
        self.words = [f'synthetic-word-{i}' for i in range(10)]
        self.token = secrets.token_urlsafe(18)
        self.values = patch.multiple(external_api,
            RUGU_API_BASE_URL='https://scoring.example.invalid',
            LOCAL_API_BASE_URL='https://app.example.invalid/api',
            RUGU_AUTHORIZATION_TOKEN=self.token)
        self.values.start()
        self.addCleanup(self.values.stop)
        # All network entrypoints are mocked, including failure-path tests.
        self.get = self.enterContext(patch.object(external_api.requests, 'get'))
        self.post = self.enterContext(patch.object(external_api.requests, 'post'))

    def test_word_validation_maps_both_languages(self):
        self.get.return_value.json.return_value = {'valid': True}
        for language, mapped in [('en', 'en'), ('ch', 'zh-Hans')]:
            with self.subTest(language=language):
                self.assertEqual(external_api.is_valid_word('synthetic', language), {'valid': True})
                args, kwargs = self.get.call_args
                self.assertEqual(args[0], f'https://scoring.example.invalid/data-word-check/synthetic/?language={mapped}')
                self.assertEqual(kwargs['headers']['Authorization'], f'token {self.token}')
                self.assertEqual(kwargs['timeout'], 30)

    def test_word_validation_timeout_returns_failure(self):
        self.get.side_effect = requests.Timeout('synthetic timeout')
        self.assertIsNone(external_api.is_valid_word('synthetic'))

    def test_grading_sends_callback_customer_and_language(self):
        self.post.return_value.status_code = 200
        self.post.return_value.json.return_value = {'errorCode': 0, 'data': {'request_id': 'synthetic-request'}}
        with patch.dict('os.environ', {'RUGU_CUSTOMER_ID': 'synthetic-customer'}):
            result = external_api.grade_responses(self.words, 'ch')
        self.assertEqual(result['request_id'], 'synthetic-request')
        args, kwargs = self.post.call_args
        self.assertEqual(args[0], 'https://scoring.example.invalid/apis/')
        self.assertEqual(kwargs['json'], {
            'customer_id': 'synthetic-customer', 'method': 'Divergent',
            'callback_url': 'https://app.example.invalid/api/grade_callback/',
            'params': {'answers': self.words, 'language': 'zh-Hans'},
        })
        self.assertEqual(kwargs['headers']['Authorization'], f'token {self.token}')
        self.assertEqual(kwargs['timeout'], 30)

    def test_grading_timeout_returns_failure(self):
        self.post.side_effect = requests.Timeout('synthetic timeout')
        self.assertIsNone(external_api.grade_responses(self.words))

    def test_grading_http_and_service_rejections_return_failure(self):
        self.post.return_value.raise_for_status.side_effect = requests.HTTPError('synthetic rejection')
        self.assertIsNone(external_api.grade_responses(self.words))
        self.post.return_value.raise_for_status.side_effect = None
        self.post.return_value.status_code = 200
        self.post.return_value.json.return_value = {'errorCode': 1}
        self.assertIsNone(external_api.grade_responses(self.words))


class GradingFlowTests(AccountFlowFixture):
    def setUp(self):
        super().setUp()
        response = self.client.post('/api/student-sign-up/', self.student_payload, format='json')
        self.assertEqual(response.status_code, 201)
        self.client.credentials(HTTP_AUTHORIZATION='Bearer ' + response.data['access'])
        self.student_user = User.objects.get(username='student@example.com')
        self.exercise = Exercise.objects.get(exercise_type='individual')
        self.words = [f'synthetic-word-{i}' for i in range(10)]
        self.url = f'/api/exercises/{self.exercise.encoded_id}/submit/'
        self.grade = self.enterContext(patch('da_api.views.grade_responses', return_value={
            'request_id': 'synthetic-request', 'message': 'Grading initiated',
        }))

    def test_submission_saves_pending_request_and_word_order(self):
        response = self.client.post(self.url, {'words': self.words, 'timer': 12.5, 'language': 'ch'}, format='json')
        self.assertEqual(response.status_code, 200)
        self.grade.assert_called_once_with(self.words, 'ch')
        self.exercise.refresh_from_db()
        self.assertEqual(self.exercise.grading_request_id, 'synthetic-request')
        self.assertEqual(self.exercise.total_completed_time, 12.5)
        self.assertEqual(self.exercise.language, 'ch')
        self.assertIsNone(self.exercise.score)
        self.assertIsNone(self.exercise.completed_at)
        self.assertEqual(list(self.exercise.exercise_words.order_by('order').values_list('word__word', flat=True)), self.words)

    def test_wrong_word_count_never_calls_grading(self):
        for count in (0, 9, 11):
            with self.subTest(count=count):
                response = self.client.post(self.url, {'words': [f'word-{i}' for i in range(count)]}, format='json')
                self.assertEqual(response.status_code, 400)
        self.grade.assert_not_called()
        self.assertEqual(self.exercise.exercise_words.count(), 0)

    def test_service_failure_preserves_previous_words(self):
        word = Word.objects.create(word='previous-synthetic-word')
        ExerciseWord.objects.create(exercise=self.exercise, word=word, order=0)
        self.grade.return_value = None
        response = self.client.post(self.url, {'words': self.words}, format='json')
        self.assertEqual(response.status_code, 500)
        self.exercise.refresh_from_db()
        self.assertIsNone(self.exercise.grading_request_id)
        self.assertIsNone(self.exercise.completed_at)
        self.assertEqual(list(self.exercise.exercise_words.values_list('word__word', flat=True)), [word.word])

    def test_other_student_cannot_submit_exercise(self):
        other = User.objects.create_user('outsider@example.com', password=self.password)
        UserProfile.objects.create(user=other, role='student')
        self.client.force_authenticate(other)
        response = self.client.post(self.url, {'words': self.words}, format='json')
        self.assertEqual(response.status_code, 403)
        self.grade.assert_not_called()
        self.exercise.refresh_from_db()
        self.assertIsNone(self.exercise.grading_request_id)
        self.assertEqual(self.exercise.exercise_words.count(), 0)

    def test_callback_persists_result_and_completion(self):
        self.exercise.grading_request_id = 'synthetic-request'
        self.exercise.save()
        self.client.credentials()
        response = self.client.post('/api/grade_callback/', {
            'request_id': 'synthetic-request',
            'response_data': {'score': 42, 'matrix': '[[0,1],[1,0]]'},
        }, format='json')
        self.assertEqual(response.status_code, 200)
        self.exercise.refresh_from_db()
        self.assertEqual(self.exercise.score, Decimal('42.00'))
        self.assertEqual(self.exercise.matrix, '[[0,1],[1,0]]')
        self.assertIsNotNone(self.exercise.completed_at)

    def test_malformed_callback_does_not_complete_exercise(self):
        self.client.credentials()
        for payload in ({}, {'request_id': 'synthetic-request', 'response_data': {'score': 42}}):
            with self.subTest(payload=payload):
                response = self.client.post('/api/grade_callback/', payload, format='json')
                self.assertEqual(response.status_code, 400)
        self.exercise.refresh_from_db()
        self.assertIsNone(self.exercise.score)
        self.assertIsNone(self.exercise.completed_at)

    def test_unknown_callback_returns_not_found_without_real_waits(self):
        self.client.credentials()
        with patch('da_api.views.time.sleep') as sleep:
            response = self.client.post('/api/grade_callback/', {
                'request_id': 'unknown-synthetic-request',
                'response_data': {'score': 42, 'matrix': '[]'},
            }, format='json')
        self.assertEqual(response.status_code, 404)
        self.assertEqual(sleep.call_count, 2)
        self.exercise.refresh_from_db()
        self.assertIsNone(self.exercise.score)
