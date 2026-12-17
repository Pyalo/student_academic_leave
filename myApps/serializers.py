from rest_framework import serializers
from .models import LeaveApplication


class LeaveApplicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = LeaveApplication

        fields = [
            'id',
            'student_name',
            'registration_number',
            'leave_type',
            'start_date',
            'end_date',
            'reason',
            'supporting_document',
            'status',
            'date_applied',
        ]

        read_only_fields = [
            'id',
            'student_name',
            'registration_number',
            'status',
            'date_applied',
        ]

    def validate(self, data):

        start_date = data.get('start_date')
        end_date = data.get('end_date')

        if start_date and end_date:
            if end_date < start_date:
                raise serializers.ValidationError({
                    'end_date': 'End date cannot be before start date.'
                })

        return data

    def validate_student_name(self, value):
        if not value.strip():
            raise serializers.ValidationError(
                'Student name cannot be empty.'
            )
        return value.strip()

    def validate_registration_number(self, value):
        if not value.strip():
            raise serializers.ValidationError(
                'Registration number cannot be empty.'
            )
        return value.strip()

    def validate_supporting_document(self, value):
        if value:
            max_size = 5 * 1024 * 1024

            if value.size > max_size:
                raise serializers.ValidationError(
                    'File size must not exceed 5 MB.'
                )

            allowed_extensions = ['.pdf', '.jpg', '.jpeg', '.png']

            import os
            extension = os.path.splitext(value.name)[1].lower()

            if extension not in allowed_extensions:
                raise serializers.ValidationError(
                    'Only PDF, JPG and PNG files are allowed.'
                )

        return value
