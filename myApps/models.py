
from django.db import models
from django.core.exceptions import ValidationError
from django.conf import settings


class LeaveApplication(models.Model):

    LEAVE_TYPES = [
        ('Medical', 'Medical Leave'),
        ('Academic', 'Academic Leave'),
        ('Personal', 'Personal Leave'),
        ('Emergency', 'Emergency Leave'),
    ]

    STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('Approved', 'Approved'),
        ('Rejected', 'Rejected'),
    ]


    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='leave_applications',
        null=True,
        blank=True
    )

    student_name = models.CharField(max_length=100)
    registration_number = models.CharField(max_length=50)

    leave_type = models.CharField(
        max_length=20,
        choices=LEAVE_TYPES,
        default='Academic'
    )

    start_date = models.DateField()
    end_date = models.DateField()
    reason = models.TextField()

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='Pending'
    )
    supporting_document = models.FileField(
        upload_to='leave_documents/',
        blank=True,
        null=True
    )

    date_applied = models.DateTimeField(auto_now_add=True)

    def clean(self):
        if self.end_date and self.start_date:
            if self.end_date < self.start_date:
                raise ValidationError({
                    'end_date': 'End date cannot be before start date.'
                })

    def __str__(self):
        return f"{self.student_name} - {self.leave_type}"

    class Meta:
        ordering = ['-date_applied']
        verbose_name = 'Leave Application'
        verbose_name_plural = 'Leave Applications'
