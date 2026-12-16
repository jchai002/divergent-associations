"""
这个文件主要是管理 instructor 相关的views
为了避免所有的view都写在一起backend_da/da_api/refactored_views.py，代码很长，很难维护
但是还是有 instructor 的代码在backend_da/da_api/refactored_views.py里
"""
from django.utils import timezone
from django.db.models import Q

from rest_framework import status, serializers
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from da_api.models import Instructor, StudentSession, ClassSession


class InstructorSerializer(serializers.ModelSerializer):
    first_name = serializers.SerializerMethodField()
    last_name = serializers.SerializerMethodField()
    email = serializers.EmailField(source="profile.user.email", read_only=True)
    student_sessions_count = serializers.SerializerMethodField()
    time_created = serializers.SerializerMethodField()
    class Meta:
        model = Instructor
        fields = ['id', 'first_name', 'last_name', 'email', 'student_sessions_count', 'is_trial_instructor', 'time_created']

    def get_first_name(self, obj):
        return obj.profile.user.first_name if obj.profile and obj.profile.user else None

    def get_last_name(self, obj):
        return obj.profile.user.last_name if obj.profile and obj.profile.user else None

    def get_student_sessions_count(self, obj):
        # Count the related student sessions
        class_sessions = ClassSession.objects.filter(instructor=obj)
        return StudentSession.objects.filter(class_session__in=class_sessions).count()

    def get_time_created(self, obj):
        return obj.profile.created_at


class InstructorView(APIView):
    permission_classes = [AllowAny]

    def get(self, request: Request):
        organization_id = request.query_params.get('organization_id')
        page = int(request.query_params.get('page'))
        search_params = request.query_params.get('search_params')
        if organization_id is None:
            return Response(status=status.HTTP_400_BAD_REQUEST)

        instructors = Instructor.objects.filter(
            organization_id=organization_id,
            time_removed__isnull=True
        ).filter(
            Q(profile__user__username__icontains=search_params) |
            Q(profile__user__email__icontains=search_params) |
            Q(profile__user__first_name__icontains=search_params) |
            Q(profile__user__last_name__icontains=search_params)
        )

        total_cnt = instructors.count()

        data = instructors[(page-1)*10:page*10]

        serializer = InstructorSerializer(data, many=True)

        return Response({
            "total_count": total_cnt,
            "instructors": serializer.data
        }, status=status.HTTP_200_OK)

    def delete(self, request: Request):
        try:
            instructor = Instructor.objects.get(pk=request.data['instructor_id'])
        except Instructor.DoesNotExist:
            return Response(data={"message": "user does not exists"}, status=status.HTTP_400_BAD_REQUEST)

        instructor.time_removed= timezone.now()
        instructor.save()
        return Response({"message": "delete success"}, status=status.HTTP_200_OK)
