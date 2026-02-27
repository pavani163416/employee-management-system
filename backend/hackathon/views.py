import json
import re

from django.http import HttpRequest, JsonResponse
from django.views import View
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt
from django.db.utils import DatabaseError
from django.db.models import Max
from django.db import connection, transaction
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404

from .auth import (
    ExternalAuthError,
    create_signed_otp_challenge,
    create_signed_session,
    is_success_response,
    load_signed_otp_challenge,
    load_signed_session,
    post_form_json,
    require_env,
)
from .serializers import UnifiedEmployeeProfileSerializer
from .serializers import (
    EmployeeSerializer,
    BankProfileSerializer,
    ComplianceProfileSerializer,
    CTCProfileSerializer,
    BankDetailsCreateSerializer,
    ComplianceDetailsCreateSerializer,
    CTCDetailsCreateSerializer,
    OnboardingChecklistSerializer,
)

SYSTEM_NAME = 'isl'
REGISTER_ROLE = 'isl_user'


def _normalize_phone(raw: str) -> str:
    return re.sub(r'\D+', '', (raw or '').strip())


def _get_bearer_token(request: HttpRequest) -> str | None:
    auth_header = request.headers.get('Authorization')
    if not auth_header:
        return None

    prefix = 'Bearer '
    if not auth_header.startswith(prefix):
        return None

    token = auth_header[len(prefix) :].strip()
    return token or None


def _get_session_payload(request: HttpRequest) -> dict | None:
    token = _get_bearer_token(request)
    if not token:
        return None
    try:
        return load_signed_session(token)
    except ExternalAuthError:
        return None


def _json_body(request: HttpRequest) -> dict:
    if not request.body:
        return {}
    try:
        return json.loads(request.body.decode('utf-8'))
    except json.JSONDecodeError:
        return {}


def _external_error_message(result: dict, default: str) -> str:
    return result.get('error') or result.get('message') or default


def _external_success_message(result: dict) -> str | None:
    message = (result.get('message') or result.get('status') or '').strip()
    return message or None


def _post_external_or_error(
    *,
    url_env: str,
    payload: dict[str, str],
    failure_status: int,
    failure_default_message: str,
) -> tuple[dict | None, JsonResponse | None]:
    try:
        url = require_env(url_env)
    except ExternalAuthError as exc:
        return None, JsonResponse({'error': str(exc)}, status=500)

    try:
        result = post_form_json(url=url, payload=payload)
    except ExternalAuthError as exc:
        return None, JsonResponse({'error': str(exc)}, status=502)

    if not is_success_response(result):
        message = _external_error_message(result, failure_default_message)
        return None, JsonResponse({'error': message}, status=failure_status)

    return result, None


class HealthView(View):
    def get(self, request: HttpRequest) -> JsonResponse:
        return JsonResponse({'status': 'ok'})


@method_decorator(csrf_exempt, name='dispatch')
class ApiLoginView(View):
    def post(self, request: HttpRequest) -> JsonResponse:
        payload = _json_body(request)
        username_raw = (payload.get('username') or '').strip()
        password = (payload.get('password') or '').strip()

        if not username_raw or not password:
            return JsonResponse({'error': 'Please enter username and password.'}, status=400)

        result, error = _post_external_or_error(
            url_env='LOGIN_THROUGH_PASSWORD_URL',
            payload={
                'email': username_raw,
                'password': password,
                'system_name': SYSTEM_NAME,
            },
            failure_status=401,
            failure_default_message='Invalid username or password.',
        )
        if error:
            return error

        session_payload = {'email': username_raw}
        session_payload.update(result or {})
        raw_token, expires_at = create_signed_session(payload=session_payload)

        return JsonResponse(
            {
                'token': raw_token,
                'expires_at': expires_at.isoformat(),
                'user': {
                    'id': None,
                    'username': username_raw,
                },
            }
        )


class ApiForgotPasswordView(View):
    def post(self, request: HttpRequest) -> JsonResponse:
        payload = _json_body(request)
        email = (payload.get('email') or '').strip()
        password = (payload.get('password') or '').strip()

        if not email or not password:
            return JsonResponse({'error': 'Please enter email and password.'}, status=400)

        result, error = _post_external_or_error(
            url_env='FORGET_PASSWORD_URL',
            payload={
                'email': email,
                'password': password,
                'system_name': SYSTEM_NAME,
            },
            failure_status=400,
            failure_default_message='Unable to reset password.',
        )
        if error:
            return error

        return JsonResponse({'ok': True, 'message': _external_success_message(result or {})})


class ApiRegisterView(View):
    def post(self, request: HttpRequest) -> JsonResponse:
        payload = _json_body(request)
        display_name = (payload.get('display_name') or '').strip()
        email = (payload.get('email') or '').strip()
        phone_number = _normalize_phone(payload.get('phone_number') or '')
        password = (payload.get('password') or '').strip()

        if not display_name or not email or not phone_number or not password:
            return JsonResponse({'error': 'Please fill all required fields.'}, status=400)

        result, error = _post_external_or_error(
            url_env='REGISTER_URL',
            payload={
                'display_name': display_name,
                'email': email,
                'phone_number': phone_number,
                'password': password,
                'system_name': SYSTEM_NAME,
                'role': REGISTER_ROLE,
            },
            failure_status=400,
            failure_default_message='Unable to create account.',
        )
        if error:
            return error

        return JsonResponse({'ok': True, 'message': _external_success_message(result or {})})


class ApiMeView(View):
    def get(self, request: HttpRequest) -> JsonResponse:
        session_payload = _get_session_payload(request)
        if session_payload is None:
            return JsonResponse({'error': 'Unauthorized'}, status=401)

        email = (session_payload.get('email') or '').strip() or None

        return JsonResponse(
            {
                'user': {
                    'id': None,
                    'username': email,
                },
                'member': {
                    'id': None,
                    'name': session_payload.get('display_name'),
                    'email': email,
                    'phone': session_payload.get('phone_number'),
                },
            }
        )


class ApiLogoutView(View):
    def post(self, request: HttpRequest) -> JsonResponse:
        return JsonResponse({'ok': True})


@method_decorator(csrf_exempt, name='dispatch')
class EmployeesView(View):
    """Endpoint for creating/listing employees."""

    def get(self, request: HttpRequest) -> JsonResponse:
        from .models import Employee
        qs = Employee.objects.all().values(
            'emp_id', 'first_name', 'middle_name', 'last_name',
            'start_date', 'end_date'
        )
        return JsonResponse({'employees': list(qs)})

    def post(self, request: HttpRequest) -> JsonResponse:
        from .models import Employee
        payload = _json_body(request)
        first = (payload.get('firstName') or '').strip()
        last = (payload.get('lastName') or '').strip()
        join_date = payload.get('joiningDate')
        if not first or not last or not join_date:
            return JsonResponse({'error': 'firstName, lastName and joiningDate are required.'}, status=400)

        next_emp_id = (Employee.objects.aggregate(max_id=Max('emp_id')).get('max_id') or 0) + 1
        employee = Employee.objects.create(
            emp_id=next_emp_id,
            first_name=first,
            middle_name=(payload.get('middleName') or '').strip() or None,
            last_name=last,
            start_date=join_date,
            end_date=payload.get('endDate') or None,
        )
        return JsonResponse({'id': employee.emp_id}, status=201)


@method_decorator(csrf_exempt, name='dispatch')
class EmployeeDetailView(View):
    """Update or delete a single employee by emp_id."""

    def put(self, request: HttpRequest, emp_id: int) -> JsonResponse:
        from .models import Employee
        payload = _json_body(request)
        try:
            emp = Employee.objects.get(emp_id=emp_id)
        except Employee.DoesNotExist:
            return JsonResponse({'error': 'Not found'}, status=404)
        if 'firstName' in payload:
            emp.first_name = payload.get('firstName') or emp.first_name
        if 'middleName' in payload:
            emp.middle_name = payload.get('middleName') or None
        if 'lastName' in payload:
            emp.last_name = payload.get('lastName') or emp.last_name
        if 'joiningDate' in payload:
            emp.start_date = payload.get('joiningDate') or emp.start_date
        if 'endDate' in payload:
            emp.end_date = payload.get('endDate') or None
        emp.save()
        return JsonResponse({'ok': True})

    def delete(self, request: HttpRequest, emp_id: int) -> JsonResponse:
        from .models import Employee
        try:
            emp = Employee.objects.get(emp_id=emp_id)
        except Employee.DoesNotExist:
            return JsonResponse({'error': 'Not found'}, status=404)
        try:
            with transaction.atomic():
                # Remove dependent rows from both legacy and newer detail tables before deleting employee.
                detail_tables = [
                    'emp_bank_info',
                    'emp_compliance_tracker',
                    'emp_ctc_info',
                    'emp_reg_info',
                    'employee_bank_details',
                    'employee_compliance_details',
                    'employee_ctc_history',
                ]
                with connection.cursor() as cursor:
                    for table in detail_tables:
                        try:
                            cursor.execute(f"DELETE FROM `{table}` WHERE `emp_id` = %s", [emp_id])
                        except DatabaseError:
                            # Ignore missing table/schema mismatch and continue cleanup.
                            pass
                emp.delete()
            return JsonResponse({'ok': True})
        except DatabaseError as exc:
            return JsonResponse({'error': f'Unable to delete employee: {exc}'}, status=500)


class EmployeeProfileView(APIView):
    """DRF endpoint for unified employee profile dashboard."""

    @staticmethod
    def _is_authenticated(request: HttpRequest) -> bool:
        if _get_session_payload(request) is not None:
            return True
        user = getattr(request, 'user', None)
        return bool(user and user.is_authenticated)

    @staticmethod
    def _mask_account(account: str | None) -> str | None:
        if not account:
            return None
        if len(account) <= 4:
            return account
        return f"{'X' * (len(account) - 4)}{account[-4:]}"

    @staticmethod
    def _mask_aadhaar(aadhaar: str | None) -> str | None:
        if not aadhaar:
            return None
        digits = re.sub(r'\D+', '', aadhaar)
        if len(digits) < 4:
            return aadhaar
        return f"XXXX XXXX {digits[-4:]}"

    def get(self, request: HttpRequest, emp_id: int) -> Response:
        from .models import Employee, BankDetails, ComplianceDetails, CTCHistory

        if not self._is_authenticated(request):
            return Response({'error': 'Unauthorized'}, status=status.HTTP_401_UNAUTHORIZED)

        try:
            employee = Employee.objects.filter(emp_id=emp_id).first()
        except DatabaseError:
            employee = None

        if employee is None:
            return Response({'error': 'Employee not found'}, status=status.HTTP_404_NOT_FOUND)

        bank = None
        compliance = None
        ctc_entries = []

        try:
            bank = BankDetails.objects.filter(employee_id=emp_id).first()
        except DatabaseError:
            bank = None

        try:
            compliance = ComplianceDetails.objects.filter(employee_id=emp_id).first()
        except DatabaseError:
            compliance = None

        try:
            ctc_entries = list(CTCHistory.objects.filter(employee_id=emp_id).order_by('effective_from'))
        except DatabaseError:
            ctc_entries = []

        full_name = ' '.join(
            p for p in [employee.first_name, employee.middle_name, employee.last_name] if p
        ).strip()
        join_date = employee.start_date
        end_date = employee.end_date
        emp_status = 'Exited' if employee.end_date else 'Active'
        emp_pk = employee.emp_id

        profile_payload = {
            'personal': {
                'empId': emp_pk,
                'fullName': full_name or None,
                'joinDate': join_date,
                'endDate': end_date,
                'status': emp_status,
            },
            'bank': {
                'bankName': bank.bank_name if bank else None,
                'accountNumber': self._mask_account(bank.account_number) if bank else None,
                'ifsc': bank.ifsc_code if bank else None,
                'branch': bank.branch if bank else None,
            },
            'compliance': {
                'pan': compliance.pan_number if compliance else None,
                'aadhaar': self._mask_aadhaar(compliance.aadhaar_number) if compliance else None,
                'uan': compliance.uan_number if compliance else None,
                'pf': compliance.pf_number if compliance else None,
            },
            'ctcHistory': [
                {
                    'ctc': float(entry.ctc_amount) if entry.ctc_amount is not None else None,
                    'date': entry.effective_from,
                }
                for entry in ctc_entries
            ],
        }

        serializer = UnifiedEmployeeProfileSerializer(profile_payload)
        return Response(serializer.data, status=status.HTTP_200_OK)


class EmployeeListApiView(APIView):
    def get(self, request: HttpRequest) -> Response:
        from .models import Employee
        employees = Employee.objects.all().order_by('emp_id')
        return Response(EmployeeSerializer(employees, many=True).data, status=status.HTTP_200_OK)


class EmployeeDetailApiView(APIView):
    def get(self, request: HttpRequest, emp_id: int) -> Response:
        from .models import Employee
        employee = get_object_or_404(Employee, emp_id=emp_id)
        payload = {
            'id': employee.emp_id,
            'first_name': employee.first_name,
            'last_name': employee.last_name,
            'join_date': employee.start_date,
            'status': 'Exited' if employee.end_date else 'Active',
        }
        return Response(payload, status=status.HTTP_200_OK)


class EmployeeBankApiView(APIView):
    def get(self, request: HttpRequest, emp_id: int) -> Response:
        from .models import BankDetails
        bank = BankDetails.objects.filter(employee_id=emp_id).first()
        if bank is None:
            return Response(None, status=status.HTTP_200_OK)
        payload = {
            'employee': emp_id,
            'bank_name': bank.bank_name,
            'account_number': bank.account_number,
            'ifsc': bank.ifsc_code,
            'branch': bank.branch,
        }
        return Response(payload, status=status.HTTP_200_OK)


class EmployeeComplianceApiView(APIView):
    def get(self, request: HttpRequest, emp_id: int) -> Response:
        from .models import ComplianceDetails
        compliance = ComplianceDetails.objects.filter(employee_id=emp_id).first()
        if compliance is None:
            return Response(None, status=status.HTTP_200_OK)
        payload = {
            'employee': emp_id,
            'pan': compliance.pan_number,
            'aadhaar': compliance.aadhaar_number,
            'uan': compliance.uan_number,
            'pf': compliance.pf_number,
        }
        return Response(payload, status=status.HTTP_200_OK)


class EmployeeCTCApiView(APIView):
    def get(self, request: HttpRequest, emp_id: int) -> Response:
        from .models import CTCHistory
        ctc_rows = CTCHistory.objects.filter(employee_id=emp_id).order_by('effective_from')
        payload = [
            {
                'employee': emp_id,
                'ctc_amount': row.ctc_amount,
                'effective_from': row.effective_from,
                'note': row.note,
            }
            for row in ctc_rows
        ]
        return Response(payload, status=status.HTTP_200_OK)


@method_decorator(csrf_exempt, name='dispatch')
class BankDetailsCreateApiView(APIView):
    def post(self, request: HttpRequest) -> Response:
        serializer = BankDetailsCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        employee = serializer.validated_data['employee']
        defaults = {
            'bank_name': serializer.validated_data['bank_name'],
            'account_number': serializer.validated_data['account_number'],
            'ifsc_code': serializer.validated_data['ifsc_code'],
            'branch': serializer.validated_data.get('branch', ''),
        }
        from .models import BankDetails
        row, _ = BankDetails.objects.update_or_create(employee=employee, defaults=defaults)
        return Response(BankProfileSerializer(row).data, status=status.HTTP_201_CREATED)


@method_decorator(csrf_exempt, name='dispatch')
class ComplianceDetailsCreateApiView(APIView):
    def post(self, request: HttpRequest) -> Response:
        serializer = ComplianceDetailsCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        employee = serializer.validated_data['employee']
        defaults = {
            'pan_number': serializer.validated_data['pan_number'],
            'aadhaar_number': serializer.validated_data['aadhaar_number'],
            'uan_number': serializer.validated_data['uan_number'],
            'pf_number': serializer.validated_data['pf_number'],
        }
        from .models import ComplianceDetails
        row, _ = ComplianceDetails.objects.update_or_create(employee=employee, defaults=defaults)
        return Response(ComplianceProfileSerializer(row).data, status=status.HTTP_201_CREATED)


@method_decorator(csrf_exempt, name='dispatch')
class CTCDetailsCreateApiView(APIView):
    def post(self, request: HttpRequest) -> Response:
        serializer = CTCDetailsCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        row = serializer.save()
        return Response(CTCProfileSerializer(row).data, status=status.HTTP_201_CREATED)


class EmployeeOnboardingApiView(APIView):
    def get(self, request: HttpRequest, emp_id: int) -> Response:
        from .models import Employee, OnboardingChecklist

        employee = get_object_or_404(Employee, emp_id=emp_id)
        checklist, _ = OnboardingChecklist.objects.get_or_create(employee=employee)
        return Response(OnboardingChecklistSerializer(checklist).data, status=status.HTTP_200_OK)

    def put(self, request: HttpRequest, emp_id: int) -> Response:
        from .models import Employee, OnboardingChecklist

        employee = get_object_or_404(Employee, emp_id=emp_id)
        checklist, _ = OnboardingChecklist.objects.get_or_create(employee=employee)
        serializer = OnboardingChecklistSerializer(checklist, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)


class ApiOtpRequestView(View):
    def post(self, request: HttpRequest) -> JsonResponse:
        payload = _json_body(request)
        channel = (payload.get('channel') or '').strip().lower()
        phone = _normalize_phone(payload.get('phone') or payload.get('username') or '')
        email = (payload.get('email') or payload.get('username') or '').strip()

        if channel not in {'whatsapp', 'email'}:
            return JsonResponse({'error': 'Invalid OTP channel.'}, status=400)

        if channel == 'whatsapp' and not phone:
            return JsonResponse({'error': 'Please enter mobile number.'}, status=400)
        if channel == 'email' and not email:
            return JsonResponse({'error': 'Please enter email id.'}, status=400)

        identifier = email if channel == 'email' else phone
        result, error = _post_external_or_error(
            url_env='SEND_OTP_URL',
            payload={
                'email': identifier,
                'type': channel,
                'system_name': SYSTEM_NAME,
            },
            failure_status=400,
            failure_default_message='Unable to request key',
        )
        if error:
            return error

        challenge_id, expires_at = create_signed_otp_challenge(email=identifier, channel=channel)
        return JsonResponse({'challenge_id': challenge_id, 'expires_at': expires_at.isoformat()})


class ApiOtpVerifyView(View):
    def post(self, request: HttpRequest) -> JsonResponse:
        payload = _json_body(request)
        challenge_id = payload.get('challenge_id')
        otp = (payload.get('otp') or '').strip()

        if not challenge_id or not otp:
            return JsonResponse({'error': 'Please enter OTP.'}, status=400)

        try:
            otp_payload = load_signed_otp_challenge(str(challenge_id))
        except ExternalAuthError as exc:
            return JsonResponse({'error': str(exc)}, status=401)

        email = (otp_payload.get('email') or '').strip()
        result, error = _post_external_or_error(
            url_env='VERIFY_OTP_URL',
            payload={
                'email': email,
                'otp': otp,
                'system_name': SYSTEM_NAME,
            },
            failure_status=401,
            failure_default_message='Invalid or expired OTP.',
        )
        if error:
            return error

        session_payload = {'email': email}
        session_payload.update(result or {})
        raw_token, expires_at = create_signed_session(payload=session_payload)

        return JsonResponse(
            {
                'token': raw_token,
                'expires_at': expires_at.isoformat(),
                'user': {'id': None, 'username': email},
            }
        )
