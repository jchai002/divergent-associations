import csv
from django.contrib import admin
from django.contrib.auth.models import User
from django.db import models  # Add this import
from .models import (
    EnglishMachineData,
    ChineseMachineData,
    Instructor,
    Student,
    Exercise,
    ClassSession,
    UserProfile,
    StudentSession,
    SurveyResponse,
    FeedbackResponse,
    Word,
    InstructorAuthorizationCode,
)
from django.utils.html import format_html
from django.http import HttpResponse
from django.utils.translation import gettext_lazy as _


def export_exercise_csv(modeladmin, request, queryset):
    queryset = queryset.exclude(
        student_session__student__is_trial_student=True
    )
    response = HttpResponse(content_type='text/csv')
    response['Content-Disposition'] = 'attachment; filename="exercises.csv"'
    writer = csv.writer(response)


    headers = [
        'User ID', 'Student Name', 'Exercise ID', 'Exercise Type',
        'Exercise Facilitator', 'Team Members', 'Score', 'Completed At', 'Complete Used Time',
        'Student Words', 'Machine Words',
        'Student Feedback Response',
        'Survey Member 1', 'Survey Member 2',
        'Survey Member 3', 'Survey Member 4',"Survey Member 5"
    ]
    writer.writerow(headers)

    for exercise in queryset:
        try:
            student = exercise.student_session.student
            survey_response = student.survey_response.formatted_survey() if hasattr(student, 'survey_response') else "No Survey"
            feedback_response = student.feedback_response.formatted_feedback() if hasattr(student, 'feedback_response') else "No Feedback"


            team_members = [
                ex for ex in exercise.get_team_members()
                # if ex.id != exercise.id
            ]


            member_surveys = []
            for member_exercise in team_members[:5]:
                try:
                    member_student = member_exercise.student_session.student
                    survey = member_student.survey_response.formatted_survey() if hasattr(member_student, 'survey_response') else "No Survey"
                    member_surveys.append(survey)
                except Exception as e:
                    member_surveys.append(f"Error: {str(e)}")


            while len(member_surveys) < 4:
                member_surveys.append("")


            row_data = [
                student.profile.user.id,
                f"{student.profile.user.username}",
                exercise.id,
                exercise.get_exercise_type_display(),
                exercise.facilitator_name(),
                ', '.join([member.student_session.student.profile.user.username for member in team_members]),
                exercise.score,
                exercise.completed_at.strftime("%Y-%m-%d %H:%M:%S") if exercise.completed_at else "Not Completed",
                exercise.total_completed_time,
                exercise.get_student_words(),
                exercise.get_machine_words(),
                # f"[{survey_response}]",
                f"[{feedback_response}]"
            ]


            row_data.extend(member_surveys)

            writer.writerow(row_data)
        except Exception as e:
            print(f"Error exporting exercise {exercise.id}: {str(e)}")
            continue

    return response


export_exercise_csv.short_description = "Export Selected Exercises to CSV"

class FacilitatorTypeFilter(admin.SimpleListFilter):
    title = _('Facilitator Type')
    parameter_name = 'facilitator_type'

    def lookups(self, request, model_admin):
        return (
            ('self', _('Self Facilitated')),
            ('has_facilitator', _('Has Facilitator')),
        )

    def queryset(self, request, queryset):
        if self.value() == 'self':
            return queryset.filter(facilitator_exercise__isnull=True)
        if self.value() == 'has_facilitator':
            return queryset.filter(facilitator_exercise__isnull=False)

class TrialAccountFilter(admin.SimpleListFilter):
    title = _('Trial Account')
    parameter_name = 'trial_account'

    def lookups(self, request, model_admin):
        return (
            ('exclude_trial', _('Exclude Trial Accounts')),
            ('include_trial', _('Include Trial Accounts')),
        )

    def queryset(self, request, queryset):
        if self.value() == 'exclude_trial':
            return queryset.exclude(student_session__student__is_trial_student=True)
        if self.value() == 'include_trial':
            return queryset.filter(student_session__student__is_trial_student=True)
        return queryset

@admin.register(Exercise)
class ExerciseAdmin(admin.ModelAdmin):
    list_display = [
        'user_id', 'student_name', 'exercise_id', 'exercise_type',
        'exercise_facilitator', 'team_members', 'score', 'completed_at','total_completed_time',
        'student_words_display', 'machine_words_display'
    ]
    actions = [export_exercise_csv]
    list_filter = ['exercise_type', FacilitatorTypeFilter,TrialAccountFilter,'chosen_model_name', 'chosen_prompt_name']
    search_fields = ['chosen_model_name', 'chosen_prompt_name', 'invite_code']
    readonly_fields = ['completed_at', 'facilitator_name', 'exercise_id', 'user_id', 'exercise_type']

    def user_id(self, obj):
        return obj.student_session.student.profile.user.id

    def student_name(self, obj):
        student = obj.student_session.student
        return f"{student.profile.user.username}"

    def exercise_id(self, obj):
        return obj.id

    def exercise_type(self, obj):
        return obj.get_exercise_type_display()

    def exercise_facilitator(self, obj):
        return obj.facilitator_name()

    def team_members(self, obj):
        members = [
                f"{ex.student_session.student.profile.user.username}"
                for ex in obj.get_team_members()
            ]
        return ", ".join(members)
        # return ", ".join(obj.get_team_members())

    def completed_at(self, obj):
        return obj.completed_at.strftime("%Y-%m-%d %H:%M:%S") if obj.completed_at else "Not Completed"

    def student_words_display(self, obj):
        return obj.get_student_words()

    def machine_words_display(self, obj):
        return obj.get_machine_words()

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        return qs.prefetch_related('exercise_words')

@admin.register(InstructorAuthorizationCode)
class InstructorAuthorizationCodeAdmin(admin.ModelAdmin):
    list_display = ('code', 'is_used', 'used_by', 'created_at', 'site_link')
    readonly_fields = ('code','is_used', 'used_by', 'created_at', 'site_link')

class StudentSessionAdmin(admin.ModelAdmin):
    """
    Custom Admin class for StudentSession to display student name, creation date,
    words for each exercise type, and survey responses.
    """
    list_display = ['id', 'student_name', 'creation_date', 'survey_response']
    list_filter = ['class_session', 'started_at']
    search_fields = ['student__profile__user__first_name', 'student__profile__user__last_name']
    readonly_fields = ['started_at']

    def student_name(self, obj):
        """Display the student's full name."""
        if obj.student and obj.student.profile and obj.student.profile.user:
            return f"{obj.student.profile.user.first_name} {obj.student.profile.user.last_name}"
        return "Unnamed Student"

    student_name.short_description = "Student Name"

    def creation_date(self, obj):
        """Display the session creation date."""
        return obj.started_at.strftime("%Y-%m-%d %H:%M:%S")

    creation_date.short_description = "Creation Date"


    def survey_response(self, obj):
        """Display survey response details for the associated student."""
        survey = getattr(obj.student, 'survey_response', None)
        if not survey:
            return "No survey response"

        # Format survey response as key-value pairs
        response_details = [
            f"Age: {survey.age}",
            f"Gender: {dict(survey.STUDENT_CHOICES['gender']).get(survey.gender, survey.gender)}",
            f"Race/Ethnicity: {dict(survey.STUDENT_CHOICES['race_ethnicity']).get(survey.race_ethnicity, survey.race_ethnicity)}",
            f"English Comfort: {dict(survey.STUDENT_CHOICES['english_comfort']).get(survey.english_comfort, survey.english_comfort)}",
            f"Education: {dict(survey.STUDENT_CHOICES['education']).get(survey.education, survey.education)}",
            f"Major: {dict(survey.STUDENT_CHOICES['major']).get(survey.major, survey.major)}",
            f"Consent: {'Yes' if survey.consent else 'No'}",
            f"Language: {survey.language or 'Not specified'}",
        ]

        return format_html("<br>".join(response_details))

    survey_response.short_description = "Survey Response"
    survey_response.allow_tags = True

    def get_queryset(self, request):
        """Optimize queryset to prefetch related data."""
        queryset = super().get_queryset(request)
        return queryset.prefetch_related(
            'student__profile__user',
            'exercises__words'
            )

    # Dynamic method creation for each exercise type
    @classmethod
    def generate_exercise_type_methods(cls):
        from .utils.constants import EXERCISE_TYPES  # Import exercise types dynamically

        def get_words_by_exercise_type(obj, exercise_type):
            exercises = obj.exercises.filter(exercise_type=exercise_type)
            words = [word.word for exercise in exercises for word in exercise.words.all()]
            return ", ".join(words) if words else "No words"

        for exercise_type, label in EXERCISE_TYPES:
            # Define a method for each exercise type
            def exercise_words(self, obj, exercise_type=exercise_type):
                return get_words_by_exercise_type(obj, exercise_type)

            # Set the short description for admin display
            exercise_words.short_description = f"{label}"

            # Add the method to the class dynamically
            method_name = f"{exercise_type}_words"
            setattr(cls, method_name, exercise_words)

            # Add the method to list_display
            cls.list_display.append(method_name)

class InstructorAdmin(admin.ModelAdmin):
    list_display = ['profile', 'is_trial_instructor', 'student_session_limit', 'created_session_limit', 'total_student_sessions']
    list_filter = ['is_trial_instructor']
    actions = ['make_trial_instructor', 'make_regular_instructor']

    def make_trial_instructor(self, request, queryset):
        queryset.update(is_trial_instructor=True)
    make_trial_instructor.short_description = "Mark selected instructors as trial"

    def make_regular_instructor(self, request, queryset):
        queryset.update(is_trial_instructor=False)
    make_regular_instructor.short_description = "Mark selected instructors as regular"
# Call the method to generate dynamic fields
StudentSessionAdmin.generate_exercise_type_methods()
class AllFieldsAdmin(admin.ModelAdmin):
    """
    Generic Admin class to display all fields of a model in the admin interface.
    """
    def get_list_display(self, request):
        return [field.name for field in self.model._meta.fields]

    def get_search_fields(self, request):
        # Include text-based fields in search
        return [field.name for field in self.model._meta.fields if isinstance(field, models.CharField)]

    def get_list_filter(self, request):
        # Include boolean and choice fields in filters
        return [field.name for field in self.model._meta.fields if isinstance(field, (models.BooleanField, models.CharField))]

    def get_readonly_fields(self, request, obj=None):
        return [field.name for field in self.model._meta.fields if isinstance(field, models.DateTimeField)]

# Registering all models with the AllFieldsAdmin configuration
admin.site.register(UserProfile, AllFieldsAdmin)
admin.site.register(Instructor, AllFieldsAdmin)
admin.site.register(ClassSession, AllFieldsAdmin)
admin.site.register(Student, AllFieldsAdmin)
admin.site.register(StudentSession, StudentSessionAdmin) # custom fields
admin.site.register(Word, AllFieldsAdmin)
admin.site.register(EnglishMachineData, AllFieldsAdmin)
admin.site.register(ChineseMachineData, AllFieldsAdmin)
admin.site.register(SurveyResponse, AllFieldsAdmin)
admin.site.register(FeedbackResponse, AllFieldsAdmin)
