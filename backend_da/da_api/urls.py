from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    ClassSessionView, StudentSignUpView, ExerciseListView,
    ExerciseDetailView, ExerciseSubmitView, MachineDataWordsView,
    MachineDataOptionsView, GenerateInviteCodeView, JoinTeamExerciseView,
    TeamMembersView, CurrentExerciseView, ScoresView,
    ValidateWordView, SurveyView, FeedbackView,
    SurveyCompletionCheckView, UserDetailView, UserScoresView,
    CustomPasswordResetView, CustomPasswordResetConfirmView, InstructorSignUpView,
    GradeCallbackView, CustomTokenObtainPairView, TopIndividualScoresView,
)
from .refactored_views import instructor_views, session_views, exercise_views


urlpatterns = [
    # JWT Authentication URLs
    path('auth/token/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('auth/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),

    # Auth
    path('student-sign-up/', StudentSignUpView.as_view(), name='student-sign-up'),
    path('instructor-sign-up/', InstructorSignUpView.as_view(), name='instructor-sign-up'),

    # Functionality Endpoints
    path('validate-word/', ValidateWordView.as_view(), name='validate-word'),
    path('class-session/', ClassSessionView.as_view(), name='class-session-list'),  # For GET and POST
    path('class-session/<str:invite_code>/', ClassSessionView.as_view(), name='class-session-update'),  # For GET and PATCH
    path('student-session/<str:encoded_student_session_id>/exercises/', ExerciseListView.as_view(), name='exercise-list'),
    path('machine-data/words/', MachineDataWordsView.as_view(), name='machine_data_words'),
    path('machine-data/options/', MachineDataOptionsView.as_view(), name='machine_data_options'),
    path('exercises/<str:encoded_exercise_id>/', ExerciseDetailView.as_view(), name='exercise-detail'),
    path('exercises/<str:encoded_exercise_id>/submit/', ExerciseSubmitView.as_view(), name='exercise-submit'),
    path('exercise/<str:encoded_exercise_id>/generate-invite-code/', GenerateInviteCodeView.as_view(), name='generate_invite_code'),
    path('exercise/<str:encoded_exercise_id>/team-members/', TeamMembersView.as_view(), name='team-members'),
    path('exercise/join-team/', JoinTeamExerciseView.as_view(), name='join_team_exercise'),
    path('current-exercise/<int:class_session_id>/', CurrentExerciseView.as_view(), name='current-exercise-by-id'),
    path('current-exercise/invite-code/<str:invite_code>/', CurrentExerciseView.as_view(), name='current-exercise-by-invite'),    path('survey/', SurveyView.as_view(), name='get_survey_questions'),  # GET: Fetch survey questions
    path('survey/', SurveyView.as_view(), name='submit_survey_answers'),
    path('survey/completion-check/', SurveyCompletionCheckView.as_view(), name='survey-completion-check'),
    path('feedback/', FeedbackView.as_view(), name='get_feedback_questions'),
    path('feedback/', FeedbackView.as_view(), name='submit_feedback_answers'),
    path('user/details/', UserDetailView.as_view(), name='user-details'),
    path('scores/<int:class_session_id>/', ScoresView.as_view(), name='scores'),
    path('user-scores/<int:class_session_id>/', UserScoresView.as_view(), name='user-scores'),
    path('password_reset/', CustomPasswordResetView.as_view(), name='password_reset'),
    path('password_reset_confirm/<uidb64>/<token>/', CustomPasswordResetConfirmView.as_view(), name='password_reset_confirm'),
    path('grade_callback/', GradeCallbackView.as_view(), name='grade_callback'),
    path('top-individual-scores/', TopIndividualScoresView.as_view(), name='top-individual-scores'),

    path('v2/instructor/', instructor_views.InstructorView.as_view(), name='refactored-instructor'),
    path('v2/student_session/', session_views.StudentSessionView.as_view(), name='refactored-session'),
    path('v2/exercise/', exercise_views.ExerciseView.as_view(), name='refactored-exercise'),
]
