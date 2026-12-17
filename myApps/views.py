
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.contrib.auth import authenticate

from rest_framework import viewsets, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.authtoken.models import Token

from .models import LeaveApplication
from .serializers import LeaveApplicationSerializer
from .auth_serializers import StudentRegistrationSerializer


class StudentRegistrationView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = StudentRegistrationSerializer(
            data=request.data
        )

        if serializer.is_valid():
            user = serializer.save()
            token, created = Token.objects.get_or_create(user=user)

            return Response({
                'message': 'Registration successful.',
                'token': token.key,
                'registration_number': user.username,
                'student_name': user.first_name,
            }, status=status.HTTP_201_CREATED)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class StudentLoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        registration_number = request.data.get(
            'registration_number', ''
        ).strip()

        password = request.data.get('password', '')

        user = authenticate(
            request,
            username=registration_number,
            password=password
        )

        if user is not None:
            token, created = Token.objects.get_or_create(user=user)

            return Response({
                'message': 'Login successful.',
                'token': token.key,
                'registration_number': user.username,
                'student_name': user.first_name,
            })

        return Response({
            'error': 'Invalid registration number or password.'
        }, status=status.HTTP_401_UNAUTHORIZED)


class LeaveApplicationViewSet(viewsets.ModelViewSet):
    serializer_class = LeaveApplicationSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        return LeaveApplication.objects.filter(
            user=self.request.user
        ).order_by('-date_applied')

    def perform_create(self, serializer):
        serializer.save(
            user=self.request.user,
            student_name=self.request.user.first_name,
            registration_number=self.request.user.username
        )
