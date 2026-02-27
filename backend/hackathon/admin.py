from django.contrib import admin
from .models import (
    Employee,
    EmployeeMaster,
    BankDetails,
    ComplianceDetails,
    CTCHistory,
    OnboardingChecklist,
)


@admin.register(Employee)
class EmployeeAdmin(admin.ModelAdmin):
    list_display = ('emp_id', 'first_name', 'middle_name', 'last_name', 'start_date', 'end_date')
    search_fields = ('emp_id', 'first_name', 'middle_name', 'last_name')
    ordering = ('emp_id',)


class BankDetailsInline(admin.StackedInline):
    model = BankDetails
    extra = 0
    fields = ('bank_name', 'account_number', 'ifsc_code', 'branch')


class ComplianceDetailsInline(admin.StackedInline):
    model = ComplianceDetails
    extra = 0
    fields = ('pan_number', 'aadhaar_number', 'uan_number', 'pf_number')


class CTCHistoryInline(admin.TabularInline):
    model = CTCHistory
    extra = 0
    fields = ('ctc_amount', 'effective_from', 'end_of_ctc')
    ordering = ('effective_from',)


class OnboardingChecklistInline(admin.StackedInline):
    model = OnboardingChecklist
    extra = 0
    max_num = 1
    fields = (
        'pan_submitted',
        'aadhaar_submitted',
        'bank_details_submitted',
        'offer_letter_signed',
        'certificates_submitted',
        'completion_percentage',
    )
    readonly_fields = ('completion_percentage',)


@admin.register(EmployeeMaster)
class EmployeeMasterAdmin(admin.ModelAdmin):
    list_display = ('emp_id', 'first_name', 'last_name', 'status')
    search_fields = ('emp_id', 'first_name', 'middle_name', 'last_name')
    ordering = ('emp_id',)
    fieldsets = (
        ('Personal Details', {
            'fields': ('emp_id', 'first_name', 'middle_name', 'last_name', 'start_date', 'end_date'),
        }),
    )
    readonly_fields = ('emp_id',)
    inlines = [BankDetailsInline, ComplianceDetailsInline, CTCHistoryInline, OnboardingChecklistInline]


@admin.register(BankDetails)
class BankDetailsAdmin(admin.ModelAdmin):
    list_display = ('employee', 'bank_name', 'account_number', 'ifsc_code', 'branch')
    search_fields = ('employee__emp_id', 'bank_name', 'account_number', 'ifsc_code', 'branch')
    autocomplete_fields = ('employee',)
    fieldsets = (
        ('Employee', {'fields': ('employee',)}),
        ('Bank Details', {'fields': ('bank_name', 'account_number', 'ifsc_code', 'branch')}),
    )


@admin.register(ComplianceDetails)
class ComplianceDetailsAdmin(admin.ModelAdmin):
    list_display = ('employee', 'pan_number', 'aadhaar_number', 'uan_number', 'pf_number')
    search_fields = ('employee__emp_id', 'pan_number', 'aadhaar_number', 'uan_number', 'pf_number')
    autocomplete_fields = ('employee',)
    fieldsets = (
        ('Employee', {'fields': ('employee',)}),
        ('Compliance Details', {'fields': ('pan_number', 'aadhaar_number', 'uan_number', 'pf_number')}),
    )


@admin.register(CTCHistory)
class CTCHistoryAdmin(admin.ModelAdmin):
    list_display = ('employee', 'ctc_amount', 'effective_from')
    list_filter = ('effective_from',)
    search_fields = ('employee__emp_id',)
    autocomplete_fields = ('employee',)
    ordering = ('effective_from',)
    fieldsets = (
        ('Employee', {'fields': ('employee',)}),
        ('CTC Revision', {'fields': ('ctc_amount', 'effective_from', 'end_of_ctc')}),
    )


@admin.register(OnboardingChecklist)
class OnboardingChecklistAdmin(admin.ModelAdmin):
    list_display = (
        'employee',
        'pan_submitted',
        'aadhaar_submitted',
        'bank_details_submitted',
        'offer_letter_signed',
        'certificates_submitted',
        'completion_percentage',
    )
    search_fields = ('employee__emp_id', 'employee__first_name', 'employee__last_name')
    autocomplete_fields = ('employee',)
    readonly_fields = ('completion_percentage',)
