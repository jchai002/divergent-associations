# da_api/models.py
import uuid
from django.conf import settings
from django.contrib.contenttypes.fields import GenericForeignKey
from django.contrib.contenttypes.models import ContentType
from django.contrib.auth.models import User
from django.db import models
from django.utils import timezone
from .utils.helpers import encode_id, decode_id
from .utils.constants import USER_ROLES, EXERCISE_TYPES, DEFAULT_EXERCISE_TYPE, EXERCISE_TYPES_WITH_FEEDBACK
from django.conf import settings
import random
from django.db.models import Max
import logging

logger = logging.getLogger(__name__)

def remove_confusing_chars(code, required_length):
    """
    Remove easily confused characters (O, 0, 1, I, l) from the code and ensure the returned string has the required length.

    """
    confusing_chars = {'O', '0', '1', 'I', 'l'}
    result = ''.join(c for c in code if c not in confusing_chars)
    # If result is too short, keep adding characters until we reach required length
    while len(result) < required_length:
        additional_code = uuid.uuid4().hex.upper()
        result += ''.join(c for c in additional_code if c not in confusing_chars)
    return result[:required_length]

class InstructorAuthorizationCode(models.Model):
    code = models.CharField(max_length=10, unique=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    is_used = models.BooleanField(default=False)
    used_by = models.OneToOneField(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name="used_auth_code"
    )

    def generate_code(self):
        """Generate a unique 10-character authorization code."""
        unique = False
        while not unique:
            new_code = uuid.uuid4().hex[:15].upper()
            new_code = remove_confusing_chars(new_code, 10)
            if not InstructorAuthorizationCode.objects.filter(code=new_code).exists():
                self.code = new_code
                unique = True

    def site_link(self):
        """Generate a clickable link to use in the admin."""
        if self.code:
            link = f"{settings.SITE_BASE_URL}/instructor/create?auth_code={self.code}"
            return link
        return "No Code Available"
    site_link.short_description = "Site Link"

    def save(self, *args, **kwargs):
        if not self.code:
            self.generate_code()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Authorization Code: {self.code} (Used: {self.is_used})"

class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    role = models.CharField(max_length=20, choices=USER_ROLES)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.get_role_display()}"


class Instructor(models.Model):
    profile = models.OneToOneField(UserProfile, on_delete=models.CASCADE, related_name="instructor_profile", null=True, blank=True)
    student_session_limit = models.PositiveIntegerField(default=1)  # Default limit
    created_session_limit = models.PositiveIntegerField(default=1)  # Default limit for created sessions
    is_trial_instructor = models.BooleanField(default=False)
    organization_id = models.BigIntegerField(null=True)

    time_removed = models.DateTimeField(null=True, blank=True)

    def total_student_sessions(self):
        """Calculate the total number of student sessions associated with the instructor."""
        return StudentSession.objects.filter(class_session__instructor=self).count()

    def can_create_class_session(self):
        """Check if the instructor can create a new class session based on the student no."""
        return self.total_student_sessions() < self.student_session_limit

    def can_create_new_class_session(self):
        """Check if the instructor can create a new class session based on the admin limit."""
        return ClassSession.objects.filter(instructor=self).count() < self.created_session_limit

    def __str__(self):
        if self.profile and self.profile.user:
            name = f"{self.profile.user.first_name} {self.profile.user.last_name}".strip()
            return name or self.profile.user.username
        return "Unnamed Instructor"


class Student(models.Model):
    profile = models.OneToOneField(
        UserProfile, on_delete=models.CASCADE, related_name="student_profile"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    is_trial_student = models.BooleanField(default=False)  # Default to False for new records

    def __str__(self):
        return self.profile.user.username

    def has_survey_response(self):
        """
        Check if the student has an associated survey response or if it's a test account.
        For test accounts, always return True.
        """
        # if self.is_test_account:
        #     return True
        return hasattr(self, 'survey_response') and self.survey_response is not None



class ClassSession(models.Model):
    instructor = models.ForeignKey(Instructor, on_delete=models.CASCADE, related_name="class_sessions", null=True)
    invite_code = models.CharField(max_length=10, unique=True, blank=True, db_index=True)
    active_exercise = models.CharField(max_length=30, choices=EXERCISE_TYPES_WITH_FEEDBACK, default=DEFAULT_EXERCISE_TYPE, null=True)  # New column
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Session {self.invite_code} by {self.instructor.profile.user.get_full_name()}"

    def generate_invite_code(self):
        """Generate a unique 6-character invite code for class sessions."""
        unique = False
        while not unique:
            code = uuid.uuid4().hex[:10].upper()
            code = remove_confusing_chars(code, 6)
            if not ClassSession.objects.filter(invite_code=code).exists():
                self.invite_code = code
                self.save()
                unique = True


class StudentSession(models.Model):
    class_session = models.ForeignKey(ClassSession, on_delete=models.CASCADE, related_name="student_sessions")
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="student_sessions")
    started_at = models.DateTimeField(auto_now_add=True)

    def create_initial_exercises(self):
        """Creates six predefined exercises for the student session with initial words."""
        for exercise_type, _ in EXERCISE_TYPES:
            exercise = Exercise.objects.create(
                student_session=self,
                exercise_type=exercise_type
            )

    def save(self, *args, **kwargs):
        """Override save to enforce session limits."""
        instructor = self.class_session.instructor

        if not instructor.can_create_class_session():
            raise ValueError("Student session limit reached for this instructor.")

        is_new = self._state.adding  # Check if this is a new instance
        super().save(*args, **kwargs)

        if is_new:
            self.create_initial_exercises()  # Create exercises for new sessions

    @property
    def scores(self):
        # Get all exercises for this session in a single query
        exercises = Exercise.objects.filter(student_session=self).values('exercise_type', 'score')

        # Create a dictionary using dictionary comprehension
        return {
            exercise['exercise_type']: exercise['score']
            for exercise in exercises
        }

    @property
    def encoded_id(self):
        """Return an obfuscated version of the student session ID."""
        return encode_id(self.id, 'DASES')

    @staticmethod
    def get_by_encoded_id(encoded_id):
        """Retrieve a StudentSession by its encoded ID."""
        decoded_id = decode_id(encoded_id, 'DASES')
        return StudentSession.objects.get(id=decoded_id)

    def __str__(self):
        return f"Session ID {self.id}, for {self.student.profile.user.first_name} in {self.class_session.invite_code}"

    class Meta:
        ordering = ['-started_at']

class Word(models.Model):
    word = models.CharField(max_length=50,unique=True)

    def __str__(self):
        return self.word

class Exercise(models.Model):
    student_session = models.ForeignKey(StudentSession, on_delete=models.CASCADE, related_name="exercises")
    exercise_type = models.CharField(max_length=30, choices=EXERCISE_TYPES)
    score = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    matrix = models.TextField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    facilitator_exercise = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True, related_name='team_member_exercises')
    invite_code = models.CharField(max_length=8, unique=True, blank=True, null=True, db_index=True)
    grading_request_id = models.CharField(max_length=80, unique=True, blank=True, null=True, db_index=True)
    language = models.CharField(max_length=10, null=True, blank=True)
    words = models.ManyToManyField(Word, through='ExerciseWord', related_name='exercises')
    machine_data_words = models.TextField(null=True, blank=True)  # Store as a string
    chosen_model_name = models.CharField(max_length=50, null=True, blank=True)
    chosen_temperature = models.FloatField(null=True, blank=True)
    chosen_prompt_name = models.CharField(max_length=50, null=True, blank=True)
    chosen_prompt_task = models.CharField(max_length=50, null=True, blank=True)
    total_completed_time= models.FloatField(null=True, blank=True)  # Store as a float (in seconds)

    def get_student_words(self):
        """Retrieve words submitted by the student for the exercise using the ExerciseWord join table."""
        exercise_words = self.exercise_words.all().order_by('order')
        if not exercise_words.exists():
            return "[]"

        words = [ew.word.word for ew in exercise_words]
        return f"[{', '.join(words)}]"

    def get_machine_words(self):
        """Retrieve machine words from the related machine data."""
        if not self.machine_data_words:
            return "[]"

        words = [word for word in self.machine_data_words.split(',') if word]

        return f"[{', '.join(words)}]" if words else "[]"

    def generate_invite_code(self):
        """Generate a unique invite code for team exercises."""
        if not self.invite_code:
            unique = False
            while not unique:
                code = uuid.uuid4().hex[:12].upper()
                code = remove_confusing_chars(code, 8)
                if not Exercise.objects.filter(invite_code=code).exists():
                    self.invite_code = code
                    self.save()
                    unique = True

    def facilitator_name(self):
        """Retrieve the name of the facilitator associated with this exercise."""
        if self.facilitator_exercise:
            # Access the StudentSession of the facilitator exercise
            facilitator_session = self.facilitator_exercise.student_session

            # Access the Student associated with the facilitator's StudentSession
            facilitator_student = facilitator_session.student

            # Return the full name of the Student's linked UserProfile's User
            if facilitator_student and facilitator_student.profile and facilitator_student.profile.user:
                return f"{facilitator_student.profile.user.username}"
            else:
                return "No Facilitator Name Available"
        else:
            return "Self Facilitated"

    def get_team_members(self):
        """Retrieve all team members associated with the same facilitator exercise, including the facilitator themselves."""
        facilitator = self.facilitator_exercise if self.facilitator_exercise else self

        team_exercises = Exercise.objects.filter(
            facilitator_exercise=facilitator
        ).select_related('student_session__student__profile__user')

        team_exercises = list(team_exercises)

        if facilitator not in team_exercises:
            team_exercises.append(facilitator)

        return team_exercises

    @staticmethod
    def get_top_individual_scores(limit=5):
        """获取 individual 类型练习的前 N 名成绩"""
        return Exercise.objects.filter(
            exercise_type='individual',
            score__isnull=False
        ).order_by('-score')[:limit]

    @staticmethod
    def get_top_individual_scores_with_students(limit=5):
        """获取 individual 类型练习的前 N 名成绩，包含学生邮箱信息"""
        return Exercise.objects.filter(
            exercise_type='individual',
            score__isnull=False
        ).select_related(
            'student_session__student__profile__user'
        ).order_by('-score')[:limit]

    def update_team_member_results(self):
        for team_member_exercise in self.team_member_exercises.all():
            update_fields = ['completed_at']

            if self.total_completed_time is not None:
                team_member_exercise.total_completed_time = self.total_completed_time
                update_fields.append('total_completed_time')

            # Only update fields that are not None
            if self.score is not None:
                team_member_exercise.score = self.score
                update_fields.append('score')

            if self.matrix is not None:
                team_member_exercise.matrix = self.matrix
                update_fields.append('matrix')

            if self.chosen_model_name is not None:
                team_member_exercise.chosen_model_name = self.chosen_model_name
                update_fields.append('chosen_model_name')

            if self.chosen_temperature is not None:
                team_member_exercise.chosen_temperature = self.chosen_temperature
                update_fields.append('chosen_temperature')

            if self.chosen_prompt_name is not None:
                team_member_exercise.chosen_prompt_name = self.chosen_prompt_name
                update_fields.append('chosen_prompt_name')

            if self.chosen_prompt_task is not None:
                team_member_exercise.chosen_prompt_task = self.chosen_prompt_task
                update_fields.append('chosen_prompt_task')


            # Check if words need to be updated
            facilitator_words = self.exercise_words.all()
            if facilitator_words.exists():
                # Clear existing words if necessary
                team_member_exercise.exercise_words.all().delete()

                # Create new ExerciseWord objects with the same order
                new_exercise_words = [
                    ExerciseWord(
                        exercise=team_member_exercise,
                        word=ew.word,
                        order=ew.order
                    ) for ew in facilitator_words
                ]

                # Bulk create for efficiency
                ExerciseWord.objects.bulk_create(new_exercise_words)
                #update_fields.append('words')  # Mark that words were updated

            if self.machine_data_words is not None:
                team_member_exercise.machine_data_words = self.machine_data_words
                update_fields.append('machine_data_words')

            team_member_exercise.completed_at = timezone.now()
            team_member_exercise.save(update_fields=update_fields)

    @property
    def encoded_id(self):
        """Return an obfuscated version of the exercise ID."""
        return encode_id(self.id, 'DAEX')

    @property
    def effective_exercise(self):
        """Return facilitator exercise if available, otherwise return self."""
        return self.facilitator_exercise or self

    @staticmethod
    def get_by_encoded_id(encoded_id):
        decoded_id = None
        try:
            decoded_id = decode_id(encoded_id, 'DAEX')
            logger.debug(f"Decoded ID: {decoded_id}")
            return Exercise.objects.get(id=decoded_id)
        except ValueError:
            logger.error(f"Invalid encoded ID: {encoded_id}")
            raise Exercise.DoesNotExist
        except Exercise.DoesNotExist:
            logger.error(f"Exercise with decoded ID {decoded_id} does not exist.")
            raise

    class Meta:
        ordering = ['exercise_type']

class ExerciseWord(models.Model):
    exercise = models.ForeignKey(Exercise, on_delete=models.CASCADE, related_name="exercise_words")
    word = models.ForeignKey(Word, on_delete=models.CASCADE, related_name="exercise_words")
    order = models.PositiveIntegerField()

    class Meta:
        unique_together = ('exercise', 'word')  # Ensure a word can only be associated with an exercise once
        ordering = ['exercise', 'order']  # Default ordering by exercise and order

    def __str__(self):
        return f"Word '{self.word.word}' in {self.exercise} (Order: {self.order})"


class BaseMachineData(models.Model):
    model_name = models.CharField(max_length=50)
    temperature = models.FloatField()
    prompt_name = models.CharField(max_length=50)
    prompt_task = models.CharField(max_length=50)
    noun_0 = models.CharField(max_length=50)
    noun_1 = models.CharField(max_length=50)
    noun_2 = models.CharField(max_length=50)
    noun_3 = models.CharField(max_length=50)
    noun_4 = models.CharField(max_length=50)
    noun_5 = models.CharField(max_length=50)
    noun_6 = models.CharField(max_length=50)
    noun_7 = models.CharField(max_length=50)
    noun_8 = models.CharField(max_length=50)
    noun_9 = models.CharField(max_length=50)
    dat = models.FloatField()

    @classmethod
    def get_random_row(cls):
        """Returns a pseudo-random row using the fastest lookup method possible."""
        max_id = cls.objects.aggregate(Max("id"))["id__max"]

        if not max_id:
            return None  # Return None if no records exist

        selected_row = None

        # Step 1: Try to get a random row using the Random ID Lookup method (5 attempts)
        for _ in range(5):
            random_id = random.randint(1, max_id)
            selected_row = cls.objects.filter(id__gte=random_id).first()
            if selected_row:
                break  # Exit if a row is found

        # Step 2: Fallback to a random row from the first 500 rows if needed
        if not selected_row:
            first_500_rows = cls.objects.all()[:500]  # Get the first 500 rows
            if first_500_rows.exists():
                selected_row = random.choice(first_500_rows)  # Choose a random row from this subset

        # Step 3: Fallback to a truly random row if needed
        if not selected_row:
            selected_row = cls.objects.order_by("?").first()

        return selected_row

class EnglishMachineData(BaseMachineData):
    index = models.CharField(max_length=50, null=True, blank=True)

class ChineseMachineData(BaseMachineData):
    index = models.CharField(max_length=50, null=True, blank=True)

class SurveyResponse(models.Model):
    STUDENT_CHOICES = {
        "gender": [
            ("man", "Man"),
            ("woman", "Woman"),
            ("other", "Other"),
            ("prefer_not_to_say", "Prefer not to say"),
        ],
        "race_ethnicity": [
            ("asian", "Asian"),
            ("black", "Black"),
            ("latino_hispanic", "Latino / Hispanic"),
            ("middle_eastern", "Middle Eastern"),
            ("white", "White"),
            ("other", "Other"),
            ("prefer_not_to_say", "Prefer not to say"),
        ],
        "english_comfort": [
            ("native", "A native English speaker"),
            ("fluent", "Not a native English speaker but fluent in English"),
            ("moderate", "Moderately comfortable with English"),
            ("uncomfortable", "Uncomfortable with English"),
            ("prefer_not_to_say", "Prefer not to say"),
        ],
        "education": [
            ("associate", "Associate's degree"),
            ("bachelor", "Bachelor's degree"),
            ("master", "Master's degree"),
            ("doctor", "Doctor's degree"),
            ("other", "Other"),
            ("prefer_not_to_say", "Prefer not to say"),
        ],
        "major": [
            ("stem", "Science, Technology, Engineering, Math (STEM)"),
            ("business", "Business"),
            ("arts_humanities", "Arts and Humanities"),
            ("social_sciences", "Social Sciences"),
            ("health_agriculture", "Health Education Services and Agricultural Sciences"),
            ("other", "Other"),
            ("prefer_not_to_say", "Prefer not to say"),
        ],
        "age": [
            ("under_18", "Under 18"),
            ("18_24", "18-24"),
            ("25_34", "25-34"),
            ("35_44", "35-44"),
            ("45_54", "45-54"),
            ("55_64", "55-64"),
            ("65_or_above", "65 or Above"),
            ("prefer_not_to_say", "Prefer not to say"),
        ]
    }

    student = models.OneToOneField(
        "Student", on_delete=models.CASCADE, related_name="survey_response"
    )
    gender = models.CharField(max_length=50, choices=STUDENT_CHOICES["gender"])
    race_ethnicity = models.CharField(
        max_length=50, choices=STUDENT_CHOICES["race_ethnicity"]
    )
    age = models.CharField(max_length=50, choices=STUDENT_CHOICES["age"])
    english_comfort = models.CharField(
        max_length=50, choices=STUDENT_CHOICES["english_comfort"]
    )
    education = models.CharField(max_length=50, choices=STUDENT_CHOICES["education"])
    major=models.CharField(max_length=50, choices=STUDENT_CHOICES["major"], blank=True, null=True)
    consent = models.BooleanField()
    newsletter = models.BooleanField(default=False)
    language = models.CharField(max_length=50, blank=True, null=True)

    def __str__(self):
        return f"SurveyResponse for {self.student.profile.user.username}"

    def formatted_survey(self):
            """Return formatted survey responses for display in admin and export."""
            survey_details = [
                f"Gender: {self.get_gender_display()}",
                f"Race/Ethnicity: {self.get_race_ethnicity_display()}",
                f"Age: {self.get_age_display()}",
                f"English Comfort: {self.get_english_comfort_display()}",
                f"Education: {self.get_education_display()}",
                f"Major: {self.get_major_display() if self.major else 'Not specified'}",
                f"Consent: {'Yes' if self.consent else 'No'}",
                f"Newsletter: {'Yes' if self.newsletter else 'No'}",
                f"Language: {self.language or 'Not specified'}",
            ]
            return "\n".join(survey_details)

    @classmethod
    def get_questions(cls):
        """Return survey questions and choices as a JSON-ready dictionary."""
        return {
            "questions": [
                {
                    "key": "gender",
                    "type": "choice",
                    "options": cls.STUDENT_CHOICES["gender"],
                },
                {
                    "key": "race_ethnicity",
                    "type": "choice",
                    "options": cls.STUDENT_CHOICES["race_ethnicity"],
                },
                {
                    "key": "age",
                    "type": "choice",
                    "options": cls.STUDENT_CHOICES["age"],

                },
                {
                    "key": "english_comfort",
                    "type": "choice",
                    "options": cls.STUDENT_CHOICES["english_comfort"],
                },
                {
                    "key": "education",
                    "type": "choice",
                    "options": cls.STUDENT_CHOICES["education"],
                },
                {
                    "key": "major",
                    "type": "choice",
                    "options": cls.STUDENT_CHOICES["major"],
                },
                {
                    "key": "consent",
                    "type": "boolean",
                },
                {
                    "key": "newsletter",
                    "type": "boolean",
                },
            ]
        }

    @classmethod
    def save_response(cls, student, data):
        """Save the survey response for a student."""
        response, created = cls.objects.update_or_create(
            student=student,
            defaults={
                "gender": data.get("gender"),
                "race_ethnicity": data.get("race_ethnicity"),
                "age": data.get("age"),
                "english_comfort": data.get("english_comfort"),
                "education": data.get("education"),
                "major": data.get("major"),
                "consent": data.get("consent"),
                "newsletter": data.get("newsletter", False),
                "language": data.get("language"),
            },
        )
        return response

class FeedbackResponse(models.Model):
    EXERCISE_CHOICES = [
        ("individual", "Individual"),
        ("ai", "AI"),
        ("coached_ai", "Coached AI"),
        ("team", "Team"),
        ("augmented_pair", "Augmented Pair"),
        ("augmented_team", "Augmented Team"),
    ]

    SATISFACTION_CHOICES = [
        ("very_unsatisfied", "Very Unsatisfied"),
        ("unsatisfied", "Unsatisfied"),
        ("neutral", "Neutral"),
        ("satisfied", "Satisfied"),
        ("very_satisfied", "Very Satisfied"),
    ]

    RELEVANCE_CHOICES = [
        ("very_irrelevant", "Very Irrelevant"),
        ("irrelevant", "Irrelevant"),
        ("neutral", "Neutral"),
        ("relevant", "Relevant"),
        ("very_relevant", "Very Relevant"),
    ]

    INTEREST_CHOICES = [
        ("very_uninterested", "Very Uninterested"),
        ("uninterested", "Uninterested"),
        ("neutral", "Neutral"),
        ("interested", "Interested"),
        ("very_interested", "Very Interested"),
    ]

    RECOMMENDATION_CHOICES = [
        ("very_unlikely", "Very Unlikely"),
        ("unlikely", "Unlikely"),
        ("neutral", "Neutral"),
        ("likely", "Likely"),
        ("very_likely", "Very Likely"),
    ]

    INSTRUCTION_CLARITY_CHOICES = [
        ("very_unclear", "Very Unclear"),
        ("unclear", "Unclear"),
        ("neutral", "Neutral"),
        ("clear", "Clear"),
        ("very_clear", "Very Clear"),
    ]

    PLATFORM_SIMPLICITY_CHOICES = [
        ("very_difficult", "Very Difficult"),
        ("difficult", "Difficult"),
        ("neutral", "Neutral"),
        ("simple", "Simple"),
        ("very_simple", "Very Simple"),
    ]

    PLATFORM_SMOOTHNESS_CHOICES = [
        ("very_unsmooth", "Very Unsmooth / Buggy"),
        ("unsmooth", "Unsmooth / Buggy"),
        ("neutral", "Neutral"),
        ("smooth", "Smooth"),
        ("very_smooth", "Very Smooth"),
    ]

    PLATFORM_SPEED_CHOICES = [
        ("very_slow", "Very Slow"),
        ("slow", "Slow"),
        ("neutral", "Neutral"),
        ("fast", "Fast"),
        ("very_fast", "Very Fast"),
    ]

    AI_LIKING_CHOICES = [
        ("a_lot_less", "A Lot Less"),
        ("less", "Less"),
        ("neutral", "Neutral"),
        ("more", "More"),
        ("a_lot_more", "A Lot More"),
    ]

    student = models.OneToOneField(
        "Student", on_delete=models.CASCADE, related_name="feedback_response"
    )
    most_favorite_exercise = models.CharField(
        max_length=50, choices=EXERCISE_CHOICES
    )
    most_favorite_reason = models.TextField(blank=True, null=True)
    least_favorite_exercise = models.CharField(
        max_length=50, choices=EXERCISE_CHOICES
    )
    least_favorite_reason = models.TextField(blank=True, null=True)
    ai_liking = models.CharField(max_length=50, choices=AI_LIKING_CHOICES)
    ai_liking_reason = models.TextField(blank=True, null=True)
    satisfaction = models.CharField(max_length=50, choices=SATISFACTION_CHOICES)
    relevance = models.CharField(max_length=50, choices=RELEVANCE_CHOICES)
    interest = models.CharField(max_length=50, choices=INTEREST_CHOICES)
    recommendation = models.CharField(max_length=50, choices=RECOMMENDATION_CHOICES)
    instruction_clarity = models.CharField(
        max_length=50, choices=INSTRUCTION_CLARITY_CHOICES
    )
    platform_simplicity = models.CharField(
        max_length=50, choices=PLATFORM_SIMPLICITY_CHOICES
    )
    platform_smoothness = models.CharField(
        max_length=50, choices=PLATFORM_SMOOTHNESS_CHOICES
    )
    platform_speed = models.CharField(max_length=50, choices=PLATFORM_SPEED_CHOICES)
    sitting_with_friends = models.BooleanField(default=False)
    additional_comments = models.TextField(blank=True, null=True)

    def __str__(self):
        return f"FeedbackResponse for {self.student.profile.user.username}"

    def formatted_feedback(self):
        """Return formatted feedback for display in admin and export."""
        feedback_details = [
            f"Most Favorite Exercise: {self.get_most_favorite_exercise_display()}",
            f"Most Favorite Reason: {self.most_favorite_reason}",
            f"Least Favorite Exercise: {self.get_least_favorite_exercise_display()}",
            f"Least Favorite Reason: {self.least_favorite_reason}",
            f"AI Liking: {self.get_ai_liking_display()}",
            f"AI Liking Reason: {self.ai_liking_reason}",
            f"Satisfaction: {self.get_satisfaction_display()}",
            f"Relevance: {self.get_relevance_display()}",
            f"Interest: {self.get_interest_display()}",
            f"Recommendation: {self.get_recommendation_display()}",
            f"Instruction Clarity: {self.get_instruction_clarity_display()}",
            f"Platform Simplicity: {self.get_platform_simplicity_display()}",
            f"Platform Smoothness: {self.get_platform_smoothness_display()}",
            f"Platform Speed: {self.get_platform_speed_display()}",
            f"Sitting With Friends: {'Yes' if self.sitting_with_friends else 'No'}",
            f"Additional Comments: {self.additional_comments}",
        ]
        return "\n".join(feedback_details)

    @classmethod
    def get_questions(cls):
        """Return feedback questions and choices as a JSON-ready dictionary."""
        return {
            "questions": [
                {
                    "key": "most_favorite_exercise",
                    "type": "choice",
                    "options": cls.EXERCISE_CHOICES,
                },
                {
                    "key": "most_favorite_reason",
                    "type": "text",
                },
                {
                    "key": "least_favorite_exercise",
                    "type": "choice",
                    "options": cls.EXERCISE_CHOICES,
                },
                {
                    "key": "least_favorite_reason",
                    "type": "text",
                },
                {
                    "key": "ai_liking",
                    "type": "choice",
                    "options": cls.AI_LIKING_CHOICES,
                },
                {
                    "key": "ai_liking_reason",
                    "type": "text",
                },
                {
                    "key": "satisfaction",
                    "type": "choice",
                    "options": cls.SATISFACTION_CHOICES,
                },
                {
                    "key": "relevance",
                    "type": "choice",
                    "options": cls.RELEVANCE_CHOICES,
                },
                {
                    "key": "interest",
                    "type": "choice",
                    "options": cls.INTEREST_CHOICES,
                },
                {
                    "key": "recommendation",
                    "type": "choice",
                    "options": cls.RECOMMENDATION_CHOICES,
                },
                {
                    "key": "instruction_clarity",
                    "type": "choice",
                    "options": cls.INSTRUCTION_CLARITY_CHOICES,
                },
                {
                    "key": "platform_simplicity",
                    "type": "choice",
                    "options": cls.PLATFORM_SIMPLICITY_CHOICES,
                },
                {
                    "key": "platform_smoothness",
                    "type": "choice",
                    "options": cls.PLATFORM_SMOOTHNESS_CHOICES,
                },
                {
                    "key": "platform_speed",
                    "type": "choice",
                    "options": cls.PLATFORM_SPEED_CHOICES,
                },
                {
                    "key": "sitting_with_friends",
                    "type": "boolean",
                },
                {
                    "key": "additional_comments",
                    "type": "text",
                },
            ]
        }

    @classmethod
    def save_response(cls, student, data):
        """Save the feedback response for a student."""
        response, created = cls.objects.update_or_create(
            student=student,
            defaults={
                "most_favorite_exercise": data.get("most_favorite_exercise"),
                "most_favorite_reason": data.get("most_favorite_reason"),
                "least_favorite_exercise": data.get("least_favorite_exercise"),
                "least_favorite_reason": data.get("least_favorite_reason"),
                "ai_liking": data.get("ai_liking"),
                "ai_liking_reason": data.get("ai_liking_reason"),
                "satisfaction": data.get("satisfaction"),
                "relevance": data.get("relevance"),
                "interest": data.get("interest"),
                "recommendation": data.get("recommendation"),
                "instruction_clarity": data.get("instruction_clarity"),
                "platform_simplicity": data.get("platform_simplicity"),
                "platform_smoothness": data.get("platform_smoothness"),
                "platform_speed": data.get("platform_speed"),
                "sitting_with_friends": str(data.get("sitting_with_friends", False)).lower() in ("true", "1", "yes"),
                "additional_comments": data.get("additional_comments"),
            },
        )
        return response
