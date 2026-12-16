# da/serializers.py
from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Instructor, ClassSession, Student, StudentSession, Exercise, ExerciseWord
import logging

logger = logging.getLogger(__name__)

class InstructorSerializer(serializers.ModelSerializer):
    first_name = serializers.SerializerMethodField()
    last_name = serializers.SerializerMethodField()
    email = serializers.EmailField(source="profile.user.email", read_only=True)
    class Meta:
        model = Instructor
        fields = ['id', 'first_name', 'last_name', 'email', 'student_session_limit', 'is_trial_instructor']

    def get_first_name(self, obj):
        return obj.profile.user.first_name if obj.profile and obj.profile.user else None

    def get_last_name(self, obj):
        return obj.profile.user.last_name if obj.profile and obj.profile.user else None


class ClassSessionSerializer(serializers.ModelSerializer):
    instructor = InstructorSerializer(read_only=True)
    student_sessions_count = serializers.SerializerMethodField()
    students = serializers.SerializerMethodField()

    class Meta:
        model = ClassSession
        fields = ['id', 'instructor', 'invite_code', 'active_exercise', 'created_at', 'student_sessions_count', 'students']

    def get_student_sessions_count(self, obj):
        # Count the related student sessions
        return obj.student_sessions.count()

    def get_students(self, obj):
        # Fetch all students related to this class session through StudentSession
        students = Student.objects.filter(student_sessions__class_session=obj).distinct()
        return StudentSerializer(students, many=True).data


class StudentSerializer(serializers.ModelSerializer):
    first_name = serializers.SerializerMethodField()
    last_name = serializers.SerializerMethodField()
    sessions = serializers.SerializerMethodField()
    email = serializers.EmailField(source="profile.user.email", read_only=True)

    class Meta:
        model = Student
        fields = ['id', 'first_name', 'last_name', 'email', 'sessions', 'created_at','is_trial_student']

    def get_first_name(self, obj):
        return obj.profile.user.first_name if obj.profile and obj.profile.user else None

    def get_last_name(self, obj):
        return obj.profile.user.last_name if obj.profile and obj.profile.user else None

    def get_sessions(self, obj):
        sessions = obj.student_sessions.select_related('class_session__instructor__profile__user').all()
        return [
            {
                "student_session": {
                    "id": session.encoded_id,
                    "created_at": session.started_at,
                },
                "class_session": {
                    "id": session.class_session.id,
                    "instructor_name": f"{session.class_session.instructor.profile.user.first_name} {session.class_session.instructor.profile.user.last_name}",
                    "invite_code": session.class_session.invite_code,
                }
            }
            for session in sessions
        ]


class StudentSessionSerializer(serializers.ModelSerializer):
    class_session = ClassSessionSerializer(read_only=True)
    student = StudentSerializer(read_only=True)

    class Meta:
        model = StudentSession
        fields = ['id', 'class_session', 'student', 'started_at', 'scores']

    scores = serializers.SerializerMethodField()

    def get_scores(self, obj):
        # Return scores as a dictionary from the StudentSession model's scores property
        return obj.scores


class ExerciseWordSerializer(serializers.ModelSerializer):
    word = serializers.CharField(source='word.word')  # Get the actual word text

    class Meta:
        model = ExerciseWord
        fields = ['word', 'order']  # Include the word text and order fields

class ExerciseSerializer(serializers.ModelSerializer):
    words = serializers.SerializerMethodField()

    class Meta:
        model = Exercise
        fields = [
            'id',
            'student_session',
            'exercise_type',
            'score',
            'completed_at',
            'invite_code',
            'facilitator_exercise',
            'words',
            'matrix',
            'grading_request_id'
        ]

    def get_words(self, obj):
        """Serialize words related to the exercise."""
        exercise_words = ExerciseWord.objects.filter(exercise=obj).order_by('order')
        return ExerciseWordSerializer(exercise_words, many=True).data

class ExerciseSerializer(serializers.ModelSerializer):
    student_session = StudentSessionSerializer(read_only=True)
    exercise_type_display = serializers.CharField(source='get_exercise_type_display', read_only=True)
    words = serializers.SerializerMethodField()
    chosen_ai_inputs = serializers.SerializerMethodField()

    class Meta:
        model = Exercise
        fields = [
            'id',
            'student_session',
            'exercise_type',
            'exercise_type_display',
            'score',
            'completed_at',
            'invite_code',
            'facilitator_exercise',
            'words',
            'chosen_ai_inputs',
            'matrix',
            'grading_request_id'
        ]

    def get_words(self, obj):
        """Serialize words related to the exercise."""
        exercise_words = ExerciseWord.objects.filter(exercise=obj).order_by('order')
        return ExerciseWordSerializer(exercise_words, many=True).data

    def get_chosen_ai_inputs(self, obj):
        """Get an array of chosen fields for the exercise."""
        return {
            'chosen_model_name': obj.chosen_model_name,
            'chosen_temperature': obj.chosen_temperature,
            'chosen_prompt_name': obj.chosen_prompt_name,
            'chosen_prompt_task': obj.chosen_prompt_task,
        }
