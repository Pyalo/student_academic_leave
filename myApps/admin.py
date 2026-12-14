from django.contrib import admin
from .models import LeaveApplication


@admin.register(LeaveApplication)
class LeaveApplicationAdmin(admin.ModelAdmin):
    list_display = (
        'student_name',
        'registration_number',
        'user',
        'leave_type',
        'start_date',
        'end_date',
        'status',
        'date_applied',
    )

    list_filter = (
        'leave_type',
        'status',
        'date_applied',
    )

    search_fields = (
        'student_name',
        'registration_number',
    )

    readonly_fields = ('date_applied',)

    list_per_page = 20
