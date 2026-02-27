import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE','backend.settings')
django.setup()
from hackathon.models import Employee

print('DB settings:', django.conf.settings.DATABASES['default'])
try:
    print('count', Employee.objects.count())
    print('first', Employee.objects.first())
except Exception as e:
    print('error', e)
