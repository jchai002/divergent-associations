"""
这个文件主要是管理 class_session 相关的views
为了避免所有的view都写在一起backend_da/da_api/refactored_views.py，代码很长，很难维护
但是还是有 session 的代码在backend_da/da_api/refactored_views.py里
"""

from rest_framework import status, serializers
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from da_api.models import Instructor, StudentSession, ClassSession, Student

class StudentSerializer(serializers.ModelSerializer):
    first_name = serializers.SerializerMethodField()
    last_name = serializers.SerializerMethodField()
    email = serializers.EmailField(source="profile.user.email", read_only=True)

    class Meta:
        model = Student
        fields = ['id', 'first_name', 'last_name', 'email', 'created_at','is_trial_student']

    def get_first_name(self, obj):
        return obj.profile.user.first_name if obj.profile and obj.profile.user else None

    def get_last_name(self, obj):
        return obj.profile.user.last_name if obj.profile and obj.profile.user else None


class StudentSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentSession
        fields = ['id', 'started_at', 'scores', 'student', "invite_code"]

    student = StudentSerializer(read_only=True)
    scores = serializers.SerializerMethodField()
    invite_code = serializers.SerializerMethodField()

    def get_scores(self, obj):
        # Return scores as a dictionary from the StudentSession model's scores property
        return obj.scores

    def get_invite_code(self, obj):
        return obj.class_session.invite_code


class ClassSessionSerializer(serializers.ModelSerializer):
    student_sessions_count = serializers.SerializerMethodField()
    student_sessions = serializers.SerializerMethodField()

    class Meta:
        model = ClassSession
        fields = ['id', 'invite_code', 'active_exercise', 'created_at', 'student_sessions_count', "student_sessions"]

    def get_student_sessions_count(self, obj):
        # Count the related student sessions
        return obj.student_sessions.count()


    def get_student_sessions(self, obj):
        return StudentSessionSerializer(StudentSession.objects.filter(class_session=obj), many=True).data

class StudentSessionView(APIView):
    permission_classes = [AllowAny]

    def get(self, request: Request):
        instructor_id = request.query_params.get('instructor_id')
        page = int(request.query_params.get('page'))
        if instructor_id is None:
            return Response(status=status.HTTP_400_BAD_REQUEST)

        student_sessions = StudentSession.objects.filter(class_session__instructor__id=instructor_id)

        total_count = student_sessions.count()

        data = student_sessions[(page-1)*10:page*10]

        serializer = StudentSessionSerializer(data, many=True)

        return Response({
            "total_count": total_count,
            "student_sessions": serializer.data
        }, status=status.HTTP_200_OK)
