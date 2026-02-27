from rest_framework import serializers
from .models import (
    Employee,
    BankDetails,
    ComplianceDetails,
    CTCHistory,
    OnboardingChecklist,
)


class EmployeeMasterSerializer(serializers.ModelSerializer):
    class Meta:
        model = Employee
        fields = ('emp_id', 'first_name', 'middle_name', 'last_name', 'start_date', 'end_date')


class BankDetailsSerializer(serializers.ModelSerializer):
    class Meta:
        model = BankDetails
        fields = ('employee', 'bank_name', 'account_number', 'ifsc_code', 'branch')


class ComplianceDetailsSerializer(serializers.ModelSerializer):
    class Meta:
        model = ComplianceDetails
        fields = ('employee', 'pan_number', 'aadhaar_number', 'uan_number', 'pf_number')


class CTCHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = CTCHistory
        fields = ('employee', 'ctc_amount', 'effective_from', 'end_of_ctc')


class UnifiedEmployeeProfileSerializer(serializers.Serializer):
    personal = serializers.DictField()
    bank = serializers.DictField(allow_null=True)
    compliance = serializers.DictField(allow_null=True)
    ctcHistory = serializers.ListField(child=serializers.DictField())


class EmployeeSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(source='emp_id', read_only=True)

    class Meta:
        model = Employee
        fields = ('id', 'first_name', 'last_name')


class BankProfileSerializer(serializers.ModelSerializer):
    employee = serializers.IntegerField(source='employee.emp_id', read_only=True)
    ifsc = serializers.CharField(source='ifsc_code')

    class Meta:
        model = BankDetails
        fields = ('employee', 'bank_name', 'account_number', 'ifsc', 'branch')


class ComplianceProfileSerializer(serializers.ModelSerializer):
    employee = serializers.IntegerField(source='employee.emp_id', read_only=True)
    pan = serializers.CharField(source='pan_number')
    aadhaar = serializers.CharField(source='aadhaar_number')
    uan = serializers.CharField(source='uan_number')
    pf = serializers.CharField(source='pf_number')

    class Meta:
        model = ComplianceDetails
        fields = ('employee', 'pan', 'aadhaar', 'uan', 'pf')


class CTCProfileSerializer(serializers.ModelSerializer):
    employee = serializers.IntegerField(source='employee.emp_id', read_only=True)

    class Meta:
        model = CTCHistory
        fields = ('employee', 'ctc_amount', 'effective_from', 'note')


class BankDetailsCreateSerializer(serializers.ModelSerializer):
    ifsc = serializers.CharField(source='ifsc_code')

    class Meta:
        model = BankDetails
        fields = ('employee', 'bank_name', 'account_number', 'ifsc')


class ComplianceDetailsCreateSerializer(serializers.ModelSerializer):
    pan = serializers.CharField(source='pan_number')
    aadhaar = serializers.CharField(source='aadhaar_number')
    uan = serializers.CharField(source='uan_number')
    pf = serializers.CharField(source='pf_number')

    class Meta:
        model = ComplianceDetails
        fields = ('employee', 'pan', 'aadhaar', 'uan', 'pf')


class CTCDetailsCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = CTCHistory
        fields = ('employee', 'ctc_amount', 'effective_from', 'note')


class OnboardingChecklistSerializer(serializers.ModelSerializer):
    class Meta:
        model = OnboardingChecklist
        fields = (
            'employee',
            'pan_submitted',
            'aadhaar_submitted',
            'bank_details_submitted',
            'offer_letter_signed',
            'certificates_submitted',
            'completion_percentage',
        )
        read_only_fields = ('completion_percentage',)
