from django.db import models


class Employee(models.Model):
    emp_id = models.AutoField(primary_key=True)
    first_name = models.CharField(max_length=100)
    middle_name = models.CharField(max_length=100, null=True, blank=True)
    last_name = models.CharField(max_length=100)
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)

    def __str__(self):
        return f"{self.first_name} {self.last_name}"

    class Meta:
        db_table = 'emp_master'
        # allow Django to manage this table and include it in migrations
        managed = True


class EmployeeMaster(Employee):
    class Meta:
        proxy = True
        verbose_name = 'Employee Master'
        verbose_name_plural = 'Employee Masters'

    @property
    def join_date(self):
        return self.start_date

    @property
    def status(self):
        return 'Exited' if self.end_date else 'Active'


class BankDetails(models.Model):
    employee = models.OneToOneField(
        Employee,
        on_delete=models.CASCADE,
        related_name='bank_details',
        db_constraint=False,
    )
    bank_name = models.CharField(max_length=100)
    account_number = models.CharField(max_length=20)
    ifsc_code = models.CharField(max_length=15)
    branch = models.CharField(max_length=100)

    class Meta:
        db_table = 'employee_bank_details'

    def save(self, *args, **kwargs):
        # Keep row id aligned with employee_id for easier traceability in SQL tools.
        if self.employee_id is not None:
            self.id = self.employee_id
        super().save(*args, **kwargs)


class ComplianceDetails(models.Model):
    employee = models.OneToOneField(
        Employee,
        on_delete=models.CASCADE,
        related_name='compliance_details',
        db_constraint=False,
    )
    pan_number = models.CharField(max_length=10)
    aadhaar_number = models.CharField(max_length=14)
    uan_number = models.CharField(max_length=15)
    pf_number = models.CharField(max_length=20)

    class Meta:
        db_table = 'employee_compliance_details'

    def save(self, *args, **kwargs):
        # Keep row id aligned with employee_id for easier traceability in SQL tools.
        if self.employee_id is not None:
            self.id = self.employee_id
        super().save(*args, **kwargs)


class CTCHistory(models.Model):
    employee = models.ForeignKey(
        Employee,
        on_delete=models.CASCADE,
        related_name='ctc_history',
        db_constraint=False,
    )
    ctc_amount = models.DecimalField(max_digits=10, decimal_places=2)
    effective_from = models.DateField()
    note = models.TextField(null=True, blank=True)
    end_of_ctc = models.DateField(null=True, blank=True)

    class Meta:
        db_table = 'employee_ctc_history'
        ordering = ['effective_from']


class EmployeeProfile(models.Model):
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    join_date = models.DateField()
    status = models.CharField(max_length=20)

    class Meta:
        db_table = 'employee'
        verbose_name = 'Employee Profile'
        verbose_name_plural = 'Employee Profiles'

    def __str__(self):
        return f"{self.id} - {self.first_name} {self.last_name}"


class BankDetailsProfile(models.Model):
    employee = models.OneToOneField(
        EmployeeProfile,
        on_delete=models.CASCADE,
        related_name='bank_details',
    )
    bank_name = models.CharField(max_length=100)
    account_number = models.CharField(max_length=20)
    ifsc = models.CharField(max_length=15)

    class Meta:
        db_table = 'bankdetails'
        verbose_name = 'Bank Details'
        verbose_name_plural = 'Bank Details'


class ComplianceDetailsProfile(models.Model):
    employee = models.OneToOneField(
        EmployeeProfile,
        on_delete=models.CASCADE,
        related_name='compliance_details',
    )
    pan = models.CharField(max_length=10)
    aadhaar = models.CharField(max_length=14)
    uan = models.CharField(max_length=15)

    class Meta:
        db_table = 'compliancedetails'
        verbose_name = 'Compliance Details'
        verbose_name_plural = 'Compliance Details'


class CTCDetailsProfile(models.Model):
    employee = models.ForeignKey(
        EmployeeProfile,
        on_delete=models.CASCADE,
        related_name='ctc_details',
    )
    ctc_amount = models.DecimalField(max_digits=10, decimal_places=2)
    effective_from = models.DateField()
    note = models.TextField()

    class Meta:
        db_table = 'ctcdetails'
        verbose_name = 'CTC Details'
        verbose_name_plural = 'CTC Details'
        ordering = ['effective_from']


class OnboardingChecklist(models.Model):
    employee = models.OneToOneField(
        Employee,
        on_delete=models.CASCADE,
        related_name='onboarding_checklist',
        db_constraint=False,
    )
    pan_submitted = models.BooleanField(default=False)
    aadhaar_submitted = models.BooleanField(default=False)
    bank_details_submitted = models.BooleanField(default=False)
    offer_letter_signed = models.BooleanField(default=False)
    certificates_submitted = models.BooleanField(default=False)
    completion_percentage = models.IntegerField(default=0)

    class Meta:
        db_table = 'employee_onboarding_checklist'
        verbose_name = 'Onboarding Checklist'
        verbose_name_plural = 'Onboarding Checklists'

    def _calculate_completion_percentage(self) -> int:
        checks = [
            self.pan_submitted,
            self.aadhaar_submitted,
            self.bank_details_submitted,
            self.offer_letter_signed,
            self.certificates_submitted,
        ]
        completed = sum(1 for item in checks if item)
        return int((completed / len(checks)) * 100)

    def save(self, *args, **kwargs):
        self.completion_percentage = self._calculate_completion_percentage()
        super().save(*args, **kwargs)
