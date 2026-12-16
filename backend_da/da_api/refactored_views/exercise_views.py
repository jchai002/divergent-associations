"""
这个文件主要是管理 exercise 相关的views
为了避免所有的view都写在一起backend_da/da_api/refactored_views.py，代码很长，很难维护
但是还是有 exercise 的代码在backend_da/da_api/refactored_views.py里
"""
from rest_framework import status, serializers
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from da_api.models import Exercise, ExerciseWord
from da_api.serializers import ExerciseWordSerializer


class ExerciseSerializer(serializers.ModelSerializer):
    exercise_type_display = serializers.CharField(source='get_exercise_type_display', read_only=True)
    words = serializers.SerializerMethodField()
    chosen_ai_inputs = serializers.SerializerMethodField()

    class Meta:
        model = Exercise
        fields = [
            'id',
            'exercise_type',
            'exercise_type_display',
            'score',
            'completed_at',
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

class ExerciseView(APIView):
    permission_classes = [AllowAny]

    def get(self, request: Request):
        student_session_id = request.query_params.get('student_session_id')
        if student_session_id is None:
            return Response(status=status.HTTP_400_BAD_REQUEST)

        exercises = Exercise.objects.filter(student_session__id=student_session_id)

        serializer = ExerciseSerializer(exercises, many=True)

        return Response(serializer.data)
