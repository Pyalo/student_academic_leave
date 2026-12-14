
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers


class StudentRegistrationSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(write_only=True, max_length=100)
    registration_number = serializers.CharField(
        write_only=True,
        max_length=50
    )
    email = serializers.EmailField()
    password = serializers.CharField(
        write_only=True,
        validators=[validate_password],
        style={'input_type': 'password'}
    )

    class Meta:
        model = User
        fields = [
            'full_name',
            'registration_number',
            'email',
            'password',
        ]

    def validate_full_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError(
                'Full name is required.'
            )
        return value

    def validate_registration_number(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                'Registration number is required.'
            )

        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError(
                'This registration number is already registered.'
            )

        return value

    def validate_email(self, value):
        value = value.strip().lower()

        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                'This email address is already registered.'
            )

        return value

    def create(self, validated_data):
        full_name = validated_data.pop('full_name')
        registration_number = validated_data.pop(
            'registration_number'
        )

        return User.objects.create_user(
            username=registration_number,
            first_name=full_name,
            email=validated_data['email'],
            password=validated_data['password']
        )
