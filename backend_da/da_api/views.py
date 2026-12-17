# da/views.py
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView
from django.contrib.auth.models import User
from .models import UserProfile, ClassSession, Student, Exercise, Word, StudentSession, Instructor, SurveyResponse, FeedbackResponse, ExerciseWord
from .remote_rpc import get_organization_session_balance, consume_organization_session_balance
from .serializers import ClassSessionSerializer, ExerciseSerializer, StudentSerializer, InstructorSerializer
from django.shortcuts import get_object_or_404
from .utils.constants import ROLE_STUDENT, ROLE_INSTRUCTOR
from .utils.decorators import role_required
from .external_api import is_valid_word
from .utils.helpers import get_model_class
from .utils.constants import EXERCISE_TYPES
from django.contrib.auth.views import PasswordResetView, PasswordResetConfirmView
from django.http import JsonResponse
from .external_api import grade_responses
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from django.utils import timezone
import logging, random, time
from django.core.exceptions import ValidationError
from django.db import DatabaseError, models
from django.views.decorators.cache import cache_page
from django.core.cache import cache
logger = logging.getLogger(__name__)

class CustomTokenObtainPairView(TokenObtainPairView):
    """
    Custom JWT token view that includes the user's role in the token payload.
    This reduces the need for database lookups on subsequent requests.
    """
    def post(self, request, *args, **kwargs):
        username = request.data.get('username')
        password = request.data.get('password')

        response = super().post(request, *args, **kwargs)

        if response.status_code == 200:
            try:
                user = User.objects.get(username=username)
                profile = user.profile

                # Customize token payload with user role
                token = RefreshToken.for_user(user)
                token['role'] = profile.role
                token['username'] = user.username

                # Update response with custom token
                response.data['access'] = str(token.access_token)
                response.data['refresh'] = str(token)

            except (User.DoesNotExist, AttributeError):
                pass

        return response

class CustomPasswordResetView(PasswordResetView):
     # Prevent Django from trying to redirect
    def get_success_url(self):
        return None

    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        return JsonResponse({"message": "Password reset email sent successfully."})
class CustomPasswordResetConfirmView(PasswordResetConfirmView):
    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        return JsonResponse({"message": "Password reset successful."})


class InstructorSignUpView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        # authorization_code = request.data.get('authorization_code')
        instructor_data = request.data.get('instructor')
        if not isinstance(instructor_data, dict) or not all(instructor_data.get(key) for key in ('email', 'first_name', 'last_name')):
            return Response({'error': 'Email, first name and last name are required.'}, status=status.HTTP_400_BAD_REQUEST)
        password = request.data.get('password')
        student_session_limit = instructor_data.get('student_session_limit', 1)
        created_session_limit = instructor_data.get('created_session_limit', 1)
        is_trial_instructor = instructor_data.get('is_trial_instructor', False)
        # Validate authorization code
        # try:
        #     auth_code = InstructorAuthorizationCode.objects.get(code=authorization_code)
        # except InstructorAuthorizationCode.DoesNotExist:
        #     return Response(
        #         {'error': 'Invalid authorization code.'},
        #         status=status.HTTP_400_BAD_REQUEST
        #     )

        # if auth_code.is_used:
        #     return Response(
        #         {'error': 'Authorization code has already been used.'},
        #         status=status.HTTP_400_BAD_REQUEST
        #     )

        if not password or len(password) < 6:
            return Response(
                {'error': 'Password must be at least 6 characters long.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check if the User instance already exists
        user = User.objects.filter(username=instructor_data["email"]).first()
        if user and (not user.is_active or not user.check_password(password)):
            return Response({'error': 'Invalid credentials.'}, status=status.HTTP_401_UNAUTHORIZED)
        if user:
            # Check if the user is already linked to an instructor profile
            if user:
                return Response(
                    {'error': 'Instructor account already exists. Please login.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

        # Create or retrieve the User instance
        user, user_created = User.objects.get_or_create(
            username=instructor_data["email"],
            defaults={
                'email': instructor_data["email"],
                'first_name': instructor_data["first_name"],
                'last_name': instructor_data["last_name"]
            }
        )

        if user_created:
            user.set_password(password)
            user.save()

        # Create or retrieve the UserProfile instance with the 'instructor' role
        profile, _ = UserProfile.objects.get_or_create(
            user=user,
            defaults={'role': 'instructor'}
        )

        # Create or retrieve the Instructor instance
        instructor, _ = Instructor.objects.get_or_create(profile=profile)
        instructor.student_session_limit = student_session_limit
        instructor.created_session_limit = created_session_limit
        instructor.is_trial_instructor = is_trial_instructor
        instructor.organization_id = instructor_data.get('organization_id')
        instructor.save()

        # Mark the authorization code as used
        # auth_code.is_used = True
        # auth_code.used_by = user
        # auth_code.save()

        # Generate JWT tokens using SimpleJWT
        refresh = RefreshToken.for_user(user)

        # Serialize the instructor instance
        serialized_instructor = InstructorSerializer(instructor).data

        if instructor.can_create_new_class_session():
            class_session = ClassSession.objects.create(instructor=instructor)
            class_session.generate_invite_code()
            class_session_data = ClassSessionSerializer(class_session).data

        else:
            class_session_data = None



        # Return the serialized instructor data with tokens
        return Response(
            {
                **serialized_instructor,
                "refresh": str(refresh),
                "access": str(refresh.access_token),
            },
            status=status.HTTP_201_CREATED
        )

class ClassSessionView(APIView):
    def get(self, request, invite_code=None):
        """
        List all class sessions associated with the instructor
        or fetch details for a specific class session using invite code.
        """
        user = request.user
        try:
            instructor = user.profile.instructor_profile
        except Instructor.DoesNotExist:
            return Response(
                {"error": "User is not associated with any instructor profile."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if invite_code:
            # Fetch the specific class session by invite code
            class_session = get_object_or_404(ClassSession, invite_code=invite_code)

            # Ensure the class session belongs to the instructor
            if class_session.instructor != instructor:
                return Response(
                    {"error": "You do not have permission to view this class session."},
                    status=status.HTTP_403_FORBIDDEN,
                )

            return Response(
                {
                    "class_session": ClassSessionSerializer(class_session).data,
                    "invite_code": class_session.invite_code,
                },
                status=status.HTTP_200_OK,
            )

        # If no invite code provided, fetch all class sessions associated with the instructor
        class_sessions = ClassSession.objects.filter(instructor=instructor)
        serializer = ClassSessionSerializer(class_sessions, many=True)
        return Response(
            {"class_sessions": serializer.data},
            status=status.HTTP_200_OK,
        )

    @role_required([ROLE_INSTRUCTOR])
    def post(self, request):
        """Create a new class session and generate an invite code."""
        try:
            instructor = Instructor.objects.get(profile__user=request.user)
        except Instructor.DoesNotExist:
            return Response(
                {"error": "Instructor does not exist."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not instructor.can_create_new_class_session():
            return Response(
                {"error": "Instructor has reached the limit for creating new class sessions."},
                status=status.HTTP_403_FORBIDDEN,
            )

        # Create the class session
        class_session = ClassSession.objects.create(instructor=instructor)
        class_session.generate_invite_code()

        return Response(
            {
                "class_session": ClassSessionSerializer(class_session).data,
                "invite_code": class_session.invite_code,
            },
            status=status.HTTP_201_CREATED,
        )

    @role_required([ROLE_INSTRUCTOR])
    def patch(self, request, invite_code):
        """Update the active exercise type for a class session using invite code."""
        active_exercise = request.data.get("active_exercise")

        # Check if active_exercise is provided and is not valid
        if active_exercise is not None and active_exercise not in dict(ClassSession._meta.get_field('active_exercise').choices):
            return Response(
                {"error": "Invalid exercise type."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Fetch the class session using the invite code
        class_session = get_object_or_404(ClassSession, invite_code=invite_code)

        if class_session.instructor.profile.user_id != request.user.id:
            return Response({'error': 'You do not have permission to update this class session.'}, status=status.HTTP_403_FORBIDDEN)

        # Update the active exercise, allowing None to clear the field
        class_session.active_exercise = active_exercise if active_exercise is not None else None
        class_session.save()

        return Response(
            {"message": "Active exercise updated successfully.", "active_exercise": active_exercise},
            status=status.HTTP_200_OK
        )


class CurrentExerciseView(APIView):
    def get(self, request, class_session_id=None, invite_code=None):
        """
        Get the current active exercise for a class session.
        If class_session_id is provided, fetch the class session by ID.
        If invite_code is provided, fetch the class session by invite code.
        Otherwise, return an error.
        """
        if class_session_id:
            # Fetch class session by ID
            class_session = get_object_or_404(ClassSession, id=class_session_id)
        elif invite_code:
            # Fetch class session by invite code
            class_session = get_object_or_404(ClassSession, invite_code=invite_code)
        else:
            return Response(
                {"error": "Either class_session_id or invite_code is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {
                "active_exercise": class_session.active_exercise,
            },
            status=status.HTTP_200_OK,
        )

class StudentSignUpView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        invite_code = request.data.get('invite_code')
        student_data = request.data.get('student')
        if not isinstance(student_data, dict) or not all(student_data.get(key) for key in ('email', 'first_name', 'last_name')):
            return Response({'error': 'Email, first name and last name are required.'}, status=status.HTTP_400_BAD_REQUEST)
        password = request.data.get('password')

        if not password or len(password) < 6:
            return Response(
                {'error': 'Password must be at least 6 characters long.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        if User.objects.filter(username=student_data.get('email'), profile__role='instructor').exists():
            return Response(
                {'error': 'This email is already registered as an instructor.'},
                status=status.HTTP_400_BAD_REQUEST
            )


        class_session = get_object_or_404(ClassSession, invite_code=invite_code)
        instructor = class_session.instructor
        user = User.objects.filter(username=student_data.get('email')).first()
        if user and (not user.is_active or not user.check_password(password)):
            return Response({'error': 'Invalid credentials.'}, status=status.HTTP_401_UNAUTHORIZED)
        is_trial_student =  student_data.get('is_trial_student', False)

        if instructor.total_student_sessions() >= instructor.student_session_limit and not StudentSession.objects.filter(
            class_session=class_session, student__profile__user=user
        ).exists():
            return Response(
                {'error': 'The instructor has reached the maximum number of allowed student sessions.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # organization 的数量校验
        if instructor.organization_id:
            organization_session_balance = get_organization_session_balance(instructor.organization_id)
            if organization_session_balance.json() <= 0:
                return Response(
                    {'error': 'The instructor has reached the maximum number of allowed student sessions.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

        if user and hasattr(user, 'profile') and hasattr(user.profile, 'student_profile'):
            existing_student = user.profile.student_profile
            if existing_student.is_trial_student and not instructor.is_trial_instructor:
                existing_student.is_trial_student = False
                existing_student.save()
                is_trial_student = False
                logger.info(f"Converted trial student {user.email} to regular student")
            elif not existing_student.is_trial_student and instructor.is_trial_instructor:
                return Response(
                    {'error': 'This email address has been registered as a formal account. Please use a different email address for trial registration.'},
                    status=status.HTTP_400_BAD_REQUEST
                )
        else:
            is_trial_student = instructor.is_trial_instructor or student_data.get('is_test_account', False)



        user, user_created = User.objects.get_or_create(
            username=student_data["email"],
            defaults={
                'email': student_data["email"],
                'first_name': student_data["first_name"],
                'last_name': student_data["last_name"],
            }
        )

        if user_created:
            user.set_password(password)
            user.save()

        # Ensure UserProfile exists
        profile, _ = UserProfile.objects.get_or_create(user=user, defaults={'role': 'student'})

        student, _ = Student.objects.get_or_create(
            profile=profile,
            defaults={"is_trial_student": is_trial_student}
        )

        # Ensure student session is created
        student_session, new_created = StudentSession.objects.get_or_create(
            class_session=class_session,
            student=student
        )

        if new_created and instructor.organization_id is not None:
            # Ensure organization has consumed this session
            consume_organization_session_balance(instructor.organization_id)


        refresh = RefreshToken.for_user(user)
        serialized_student = StudentSerializer(student).data

        return Response(
            {
                **serialized_student,
                "refresh": str(refresh),
                "access": str(refresh.access_token),
            },
            status=status.HTTP_201_CREATED
        )


class ExerciseListView(APIView):
    def get(self, request, encoded_student_session_id):
        """List all exercises for a specific student session."""
        # Decode the student session ID
        student_session = StudentSession.get_by_encoded_id(encoded_student_session_id)

        # Verify ownership
        if student_session.student.profile.user != request.user:
            return Response({'error': 'Access denied.'}, status=status.HTTP_403_FORBIDDEN)

        # Map exercise types to their order index based on EXERCISE_TYPES
        exercise_type_order = {etype: index for index, (etype, _) in enumerate(EXERCISE_TYPES)}

        # Fetch and sort exercises by their order in EXERCISE_TYPES
        exercises = Exercise.objects.filter(student_session=student_session)
        sorted_exercises = sorted(
            exercises,
            key=lambda exercise: exercise_type_order.get(exercise.exercise_type, float('inf'))
        )
        exercise_data = [
            {"id": exercise.encoded_id, "exercise_type": exercise.exercise_type}
            for exercise in sorted_exercises
        ]
        return Response(exercise_data, status=status.HTTP_200_OK)

class LeaderBoardView(APIView):
    def get(self,request):
        """Get leaderboard of top 10 students based on average scores."""
        top_students = (
            Student.objects
            .filter(exercises__completed_at__isnull=False)
            .annotate(avg_score=models.Avg('exercises__score'))
            .order_by('-avg_score')[:10]
        )

        leaderboard = [
            {
                "student_name": f"{student.profile.user.first_name} {student.profile.user.last_name}",
                "average_score": round(student.avg_score, 2) if student.avg_score is not None else None
            }
            for student in top_students
        ]

        return Response(leaderboard, status=status.HTTP_200_OK)


class ExerciseDetailView(APIView):
    @role_required([ROLE_STUDENT])
    def get(self, request, encoded_exercise_id):
        """Retrieve a specific exercise by its encoded ID."""
        exercise = Exercise.get_by_encoded_id(encoded_exercise_id)
        # Verify ownership
        if exercise.student_session.student.profile.user != request.user:
            return Response({'error': 'Access denied.'}, status=status.HTTP_403_FORBIDDEN)

        serializer = ExerciseSerializer(exercise.effective_exercise)
        return Response(serializer.data, status=status.HTTP_200_OK)

class GenerateInviteCodeView(APIView):
    @role_required([ROLE_STUDENT])
    def post(self, request, encoded_exercise_id):
        """Generate an invite code for a facilitator's exercise."""
        exercise = Exercise.get_by_encoded_id(encoded_exercise_id)

        if exercise.exercise_type not in ['team', 'augmented_team']:
            return Response({'error': 'Only team exercises can generate invite codes.'}, status=status.HTTP_400_BAD_REQUEST)

        if not exercise.invite_code:
            exercise.generate_invite_code()

        return Response({'invite_code': exercise.invite_code}, status=status.HTTP_200_OK)

class JoinTeamExerciseView(APIView):
    @role_required([ROLE_STUDENT])
    def post(self, request):
        """Associate an existing exercise with a facilitator's exercise using an invite code."""
        if not request.user.is_authenticated:
            return Response({'error': 'Authentication required.'}, status=status.HTTP_401_UNAUTHORIZED)

        class_session_id = request.data.get("class_session_id")
        if not class_session_id:
            return Response({'error': 'Class session ID is required.'}, status=status.HTTP_400_BAD_REQUEST)

        invite_code = request.data.get("exercise_invite_code")
        if not invite_code:
            return Response({'error': 'Invite code is required.'}, status=status.HTTP_400_BAD_REQUEST)

        # Get the student session for the user in the specified class session
        try:
            student_session = StudentSession.objects.get(
                student=request.user.profile.student_profile,
                class_session_id=class_session_id
            )

        except StudentSession.DoesNotExist:
            return Response({'error': 'No session found for the student in the specified class session.'},
                          status=status.HTTP_404_NOT_FOUND)

        # Find the facilitator's exercise using the invite code
        try:
            facilitator_exercise = Exercise.objects.get(
                invite_code=invite_code,
                exercise_type__in=['team', 'augmented_team']
            )
        except Exercise.DoesNotExist:
            return Response({'error': 'Invalid invite code.'}, status=status.HTTP_404_NOT_FOUND)

        if facilitator_exercise.student_session.student.profile.user == request.user:
            return Response(
                {'error': 'You cannot join your own team as a facilitator. Please go back to the previous page and click VIEW TEAM MEMBERS button'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check if the student's class session matches the facilitator's class session
        if student_session.class_session != facilitator_exercise.student_session.class_session:
            return Response(
                {'error': 'You are trying to join a team in a different class session.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Associate with facilitator's exercise
        team_member_exercise = Exercise.objects.filter(
            student_session=student_session,
            exercise_type=facilitator_exercise.exercise_type,
            completed_at__isnull=True
        ).first()

        if not team_member_exercise:
            return Response({'error': 'No uncompleted exercise available to join.'},
                          status=status.HTTP_400_BAD_REQUEST)

        team_member_exercise.facilitator_exercise = facilitator_exercise
        team_member_exercise.save()

        facilitator_student = facilitator_exercise.student_session.student
        facilitator_user = facilitator_student.profile.user
        facilitator_name = f"{facilitator_user.first_name} {facilitator_user.last_name}"

        return Response({
            'message': 'Successfully joined the team exercise.',
            'facilitator_name': facilitator_name
        }, status=status.HTTP_200_OK)



class TeamMembersView(APIView):
    @role_required([ROLE_STUDENT])
    def get(self, request, encoded_exercise_id):
        """Get all team members who joined a specific facilitator's exercise."""
        facilitator_exercise = Exercise.get_by_encoded_id(encoded_exercise_id)
        team_members = facilitator_exercise.team_member_exercises.all().select_related('student_session__student')

        # Prepare the data to send to frontend
        members_data = [
            {
                "name": member.student_session.student.profile.user.first_name + ' ' + member.student_session.student.profile.user.last_name,
                "email": member.student_session.student.profile.user.email
            }
            for member in team_members
        ]

        return Response(members_data, status=status.HTTP_200_OK)

class ExerciseSubmitView(APIView):
    @role_required([ROLE_STUDENT])
    def post(self, request, encoded_exercise_id):
        exercise = Exercise.get_by_encoded_id(encoded_exercise_id)
        if exercise.student_session.student.profile.user_id != request.user.id:
            return Response({'error': 'Access denied.'}, status=status.HTTP_403_FORBIDDEN)
        language = request.data.get("language", "en")  # Default to English
        words = request.data.get("words", [])
        timer=request.data.get("timer", None)

        if len(words) != 10:
            return Response({'error': 'Exactly 10 words are required.'}, status=status.HTTP_400_BAD_REQUEST)

        # Call grading API
        grading_result = grade_responses(words, language)

        if grading_result and grading_result.get("request_id"):
            # Save request_id to exercise model
            exercise.total_completed_time=timer
            exercise.grading_request_id = grading_result["request_id"]
            exercise.language = language  # Save the language to the exercise
            exercise.save(update_fields=["grading_request_id", "language","total_completed_time"])  # Update the language field

            # Clear existing words for this exercise
            ExerciseWord.objects.filter(exercise=exercise).delete()

            # Loop through words and create Word and ExerciseWord instances
            for index, word_text in enumerate(words):
                # Get or create the Word instance
                word_obj, created = Word.objects.get_or_create(word=word_text)

                # Create the ExerciseWord relationship with order
                ExerciseWord.objects.create(
                    exercise=exercise,
                    word=word_obj,
                    order=index
                )

            return Response({
                "message": grading_result["message"],
                "request_id": grading_result["request_id"]
            }, status=status.HTTP_200_OK)

        return Response({'error': 'Failed to initiate grading'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)



@method_decorator(csrf_exempt, name="dispatch")
class GradeCallbackView(APIView):
    """Handles callback from the external grading API"""

    def post(self, request):
        try:
            data = request.data
            request_id = data.get("request_id")
            response_data = data.get("response_data", {})

            if not request_id or "score" not in response_data or "matrix" not in response_data:
                logger.error(f"Invalid callback data received: {data}")
                return Response({"error": "Invalid data"}, status=status.HTTP_400_BAD_REQUEST)

            score = response_data["score"]
            matrix = response_data["matrix"]

            # Implement retry with exponential backoff
            max_retries = 3
            base_delay = 1  # Base delay in seconds

            for attempt in range(max_retries):
                # Retrieve the exercise linked to the request_id
                exercise = Exercise.objects.filter(grading_request_id=request_id).first()

                if exercise:
                    # Exercise found, save the grading results
                    exercise.score = score
                    exercise.matrix = matrix
                    exercise.completed_at = timezone.now()
                    exercise.save()
                    exercise.update_team_member_results()


                    logger.info(f"Grading completed for exercise {exercise.id}. Score: {score}")
                    return Response({"message": "Grading processed successfully"}, status=status.HTTP_200_OK)
                if attempt < max_retries - 1:  # Don't sleep on the last attempt
                    # Calculate delay with exponential backoff and jitter
                    delay = (base_delay * (2 ** attempt)) + (random.random() * 0.1)
                    logger.info(f"Exercise not found for request_id: {request_id}, attempt {attempt + 1}/{max_retries}. Retrying in {delay:.2f} seconds...")
                    time.sleep(delay)

            # If we get here, all retries failed
            logger.error(f"Exercise not found for request_id: {request_id} after {max_retries} attempts")
            return Response({"error": "Exercise not found"}, status=status.HTTP_404_NOT_FOUND)

        except Exception as e:
            logger.error(f"Unexpected error in grade_callback: {e}", exc_info=True)
            return Response({"error": "Grading error"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@method_decorator(cache_page(60 * 15), name='get')  # Cache for 15 minutes
class MachineDataWordsView(APIView):
    def get(self, request):
        """Retrieve 10 words from MachineData based on query parameters."""
        language = request.query_params.get("language")  # Default to English
        model_name = request.query_params.get("model_name")
        temperature = request.query_params.get("temperature")
        prompt_name = request.query_params.get("prompt_name")
        prompt_task = request.query_params.get("prompt_task")
        exercise_id = request.query_params.get("exercise_id")
        logger.info(f"Received request with parameters: {request.query_params}")

        if not exercise_id:
            return Response({"error": "Exercise ID is required."}, status=status.HTTP_400_BAD_REQUEST)

        # Get the exercise instance
        try:
            exercise = Exercise.get_by_encoded_id(exercise_id)
        except Exercise.DoesNotExist:
            return Response({"error": "Invalid or non-existent exercise ID."}, status=status.HTTP_404_NOT_FOUND)

        # Get the corresponding model class for machine data
        model_class = get_model_class(language)
        if not model_class:
            return Response({'error': 'Invalid language parameter. Use "en" or "ch".'}, status=status.HTTP_400_BAD_REQUEST)

        # Filter dictionary to hold only provided parameters
        filter_params = {}
        if model_name:
            filter_params['model_name'] = model_name
        if temperature:
            try:
                filter_params['temperature'] = float(temperature)  # Convert temperature to float
            except ValueError:
                return Response({'error': 'Temperature must be a valid number.'}, status=status.HTTP_400_BAD_REQUEST)
        else:
            filter_params['temperature'] = 0.5
        if prompt_name:
            filter_params['prompt_name'] = prompt_name
        else:
            filter_params['prompt_name'] = 'baseline'
        if prompt_task:
            filter_params['prompt_task'] = prompt_task
        else:
            filter_params['prompt_task'] = 'baseline'

        # Retrieve a random record based on the provided filters
        machine_data = model_class.objects.filter(**filter_params).order_by('?').first()

        if not machine_data:
            machine_data = model_class.get_random_row()

        # Save the selected machine data words to the exercise as a comma-separated string
        words = [
            machine_data.noun_0, machine_data.noun_1, machine_data.noun_2,
            machine_data.noun_3, machine_data.noun_4, machine_data.noun_5,
            machine_data.noun_6, machine_data.noun_7, machine_data.noun_8,
            machine_data.noun_9
        ]
        exercise.machine_data_words = ', '.join(filter(None, words))  # Join words into a string

        if model_name:
            exercise.chosen_model_name = model_name
        else:
            exercise.chosen_model_name = machine_data.model_name

        # Use the user-selected temperature value if provided, otherwise use machine data's temperature
        if temperature:
            exercise.chosen_temperature = float(temperature)
        else:
            exercise.chosen_temperature = machine_data.temperature

        if prompt_name:
            exercise.chosen_prompt_name = prompt_name
        else:
            exercise.chosen_prompt_name = machine_data.prompt_name

        if prompt_task:
            exercise.chosen_prompt_task = prompt_task
        else:
            exercise.chosen_prompt_task = machine_data.prompt_task

        exercise.save()

        return Response({"words": words}, status=status.HTTP_200_OK)

@method_decorator(cache_page(60 * 15), name='get')  # Cache for 15 minutes
class MachineDataOptionsView(APIView):
    def get(self, request):
        """Retrieve unique values for each parameter, including nested prompt tasks for each prompt name."""
        language = request.query_params.get("language")  # Default to English

        # Get the corresponding model class
        model_class = get_model_class(language)
        if not model_class:
            return Response({'error': 'Invalid language parameter. Use "en" or "ch".'}, status=status.HTTP_400_BAD_REQUEST)

        # Fetch unique values for model_name and temperature
        model_names = model_class.objects.values_list('model_name', flat=True).distinct()
        temperatures = model_class.objects.values_list('temperature', flat=True).distinct()

        # Fetch prompt names with their associated prompt tasks
        prompt_name_tasks = {}
        for prompt_name in model_class.objects.values_list('prompt_name', flat=True).distinct():
            tasks = model_class.objects.filter(prompt_name=prompt_name).values_list('prompt_task', flat=True).distinct()
            prompt_name_tasks[prompt_name] = list(tasks)

        # Prepare the response data
        response_data = {
            "model_names": list(model_names),
            "temperatures": list(temperatures),
            "prompt_name_tasks": prompt_name_tasks
        }
        return Response(response_data)

class ValidateWordView(APIView):
    def post(self, request):
        word = request.data.get("word", "").strip()
        language = request.data.get("language", "en").strip()  # Default to "en" if not provided
        if not word:
            return Response({"error": "Word is required."}, status=status.HTTP_400_BAD_REQUEST)
        # Add custom validation logic here based on language
        is_valid = is_valid_word(word=word, language=language)
        if is_valid:
            return Response({"valid": True}, status=status.HTTP_200_OK)
        else:
            return Response({"valid": False}, status=status.HTTP_200_OK)

@method_decorator(cache_page(60 * 5), name='get')  # Cache for 5 minutes
class SurveyView(APIView):
    """
    Handle survey questions (GET) and responses (POST).
    """

    def get(self, request):
        """
        Fetch survey questions and options.
        """
        questions = SurveyResponse.get_questions()
        return Response(questions, status=status.HTTP_200_OK)

    def post(self, request):
        """
        Save survey responses for the logged-in user.
        """
        user = request.user

        # Ensure the user is associated with a Student object
        student = get_object_or_404(Student, profile__user=user)
        data = request.data

        try:
            response = SurveyResponse.save_response(student, data)
            return Response(
                {"message": "Survey response saved successfully."},
                status=status.HTTP_201_CREATED,
            )
        except ValidationError as e:
            return Response(
                {"error": str(e)}, status=status.HTTP_400_BAD_REQUEST
            )
        except DatabaseError as e:
            logger.error(f"Database error saving survey response: {e}", exc_info=True)
            return Response(
                {"error": "Database error occurred while saving your response."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        except Exception as e:
            logger.error(f"Unexpected error in survey response: {e}", exc_info=True)
            return Response(
                {"error": "An unexpected error occurred."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class SurveyCompletionCheckView(APIView):
    """
    Check if the current user has completed the survey.
    """

    def get(self, request):
        """
        Check if the logged-in user has completed the survey.
        """
        user = request.user

        # Ensure the user is associated with a Student object
        student = get_object_or_404(Student, profile__user=user)

        # Check if the survey exists
        has_survey_response = student.has_survey_response()

        return Response(
            {"has_survey_response": has_survey_response},
            status=status.HTTP_200_OK,
        )


class UserDetailView(APIView):
    def get(self, request):
        """
        Retrieve details of the logged-in user, whether a student or instructor.
        """
        user = request.user

        try:
            # Check if the user is associated with a student profile
            if hasattr(user.profile, 'student_profile'):
                student = user.profile.student_profile
                serializer = StudentSerializer(student)
                return Response(
                    {"role": ROLE_STUDENT, "details": serializer.data,"is_trial_student": student.is_trial_student},
                    status=status.HTTP_200_OK,
                )

            # Check if the user is associated with a instructor profile
            if hasattr(user.profile, 'instructor_profile'):
                instructor = user.profile.instructor_profile
                serializer = InstructorSerializer(instructor)
                return Response(
                    {"role": ROLE_INSTRUCTOR, "details": serializer.data, "is_trial_instructor": instructor.is_trial_instructor},
                    status=status.HTTP_200_OK,
                )

            # If the user has no associated profile
            return Response(
                {"error": "User does not have a student or instructor profile."},
                status=status.HTTP_404_NOT_FOUND,
            )

        except UserProfile.DoesNotExist:
            return Response(
                {"error": "User profile not found."},
                status=status.HTTP_400_BAD_REQUEST,
            )

class FeedbackView(APIView):
    """
    Handle feedback questions (GET) and responses (POST).
    """

    def get(self, request):
        """
        Fetch feedback questions and options.
        """
        questions = FeedbackResponse.get_questions()
        return Response(questions, status=status.HTTP_200_OK)

    def post(self, request):
        """
        Save feedback responses for the logged-in user.
        """
        user = request.user

        # Ensure the user is associated with a Student object
        student = get_object_or_404(Student, profile__user=user)
        data = request.data

        try:
            response = FeedbackResponse.save_response(student, data)
            return Response(
                {"message": "Feedback response saved successfully."},
                status=status.HTTP_201_CREATED,
            )
        except ValidationError as e:
            return Response(
                {"error": str(e)}, status=status.HTTP_400_BAD_REQUEST
            )
        except DatabaseError as e:
            logger.error(f"Database error saving feedback response: {e}", exc_info=True)
            return Response(
                {"error": "Database error occurred while saving your response."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        except Exception as e:
            logger.error(f"Unexpected error in feedback response: {e}", exc_info=True)
            return Response(
                {"error": "An unexpected error occurred."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class ScoresView(APIView):
    """
    API view to fetch scores for exercises.
    - Always includes `user_score` in the response.
    - Global functionality is preserved, and classSession ID is not required for global scores.
    """

    def get(self, request, class_session_id=None):
        # Parse query parameters
        global_scores = request.query_params.get("global", "false").lower() == "true"
        user_profile = request.user.profile

        # Validate role
        if user_profile.role not in [ROLE_STUDENT, ROLE_INSTRUCTOR]:
            return Response(
                {"error": "Unauthorized role."}, status=status.HTTP_403_FORBIDDEN
            )

        response_data = {}

        # Handle global scores
        if global_scores:
            for ex_type, _ in EXERCISE_TYPES:
                # Fetch global scores
                scores = Exercise.objects.filter(
                    exercise_type=ex_type
                ).exclude(score__isnull=True).values_list("score", flat=True)[:1000]

                # Fetch user score for the exercise type if the user is a student
                class_session = get_object_or_404(ClassSession, id=class_session_id)
                user_score = (
                    Exercise.objects.filter(
                        student_session__student=getattr(
                            user_profile, "student_profile", None
                        ),
                        student_session__class_session=class_session,
                        exercise_type=ex_type,
                    )
                    .exclude(score__isnull=True)
                    .values_list("score", flat=True)
                    .first()
                    if user_profile.role == ROLE_STUDENT
                    else None
                )

                response_data[ex_type] = {
                    "scores": list(scores),
                    "user_score": user_score,
                }

            return Response(response_data, status=status.HTTP_200_OK)

        # Handle class-specific scores
        if not class_session_id:
            return Response(
                {"error": "Class session ID is required for non-global scores."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        class_session = get_object_or_404(ClassSession, id=class_session_id)

        for ex_type, _ in EXERCISE_TYPES:
            # Fetch scores for the class session
            student_sessions = StudentSession.objects.filter(
                class_session=class_session
            )
            scores = Exercise.objects.filter(
                student_session__in=student_sessions, exercise_type=ex_type
            ).exclude(score__isnull=True).values_list("score", flat=True)

            # Fetch user score for the exercise type if the user is a student
            user_score = (
                Exercise.objects.filter(
                    student_session__student=getattr(
                        user_profile, "student_profile", None
                    ),
                    student_session__class_session=class_session,
                    exercise_type=ex_type,
                )
                .exclude(score__isnull=True)
                .values_list("score", flat=True)
                .first()
                if user_profile.role == ROLE_STUDENT
                else None
            )

            response_data[ex_type] = {
                "scores": list(scores),
                "user_score": user_score,
            }

        return Response(response_data, status=status.HTTP_200_OK)

class UserScoresView(APIView):
    """
    API view to get the current user's scores for all exercise types.
    If no score exists for a type, it returns null for that type.
    """

    @role_required([ROLE_STUDENT])
    def get(self, request, class_session_id):
        if not class_session_id:
            return Response(
                {"error": "Class session ID is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Fetch the class session by ID
        class_session = get_object_or_404(ClassSession, id=class_session_id)

        # Get the latest student session for the user in the given class session
        try:
            student_session = StudentSession.objects.filter(
                student=request.user.profile.student_profile,
                class_session=class_session
            ).order_by('-started_at').first()
        except StudentSession.DoesNotExist:
            return Response(
                {"error": "No student session found for the current user in this class session."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if not student_session:
            return Response(
                {"error": "No student session found for the current user in this class session."},
                status=status.HTTP_404_NOT_FOUND,
            )

        # Use the scores property from the StudentSession model
        scores = student_session.scores

        return Response(scores, status=status.HTTP_200_OK)


class TopIndividualScoresView(APIView):
    """获取 individual 类型练习的前 5 名成绩，返回学生邮箱"""

    def get(self, request):
        top_exercises = Exercise.get_top_individual_scores_with_students(5)

        leaderboard = [
            {
                "email": exercise.student_session.student.profile.user.email,
                "score": float(exercise.score),
                "completed_at": exercise.completed_at,
                "student_session_id": exercise.student_session.encoded_id
            }
            for exercise in top_exercises
        ]

        return Response(leaderboard, status=status.HTTP_200_OK)
