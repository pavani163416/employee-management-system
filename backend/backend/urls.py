"""
URL configuration for backend project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.urls import include, path
from django.contrib import admin
from django.views.generic import RedirectView

urlpatterns = [
    # Backward-compatible admin links after model cleanup/renaming.
    path(
        'admin/hackathon/bankdetailsprofile/',
        RedirectView.as_view(url='/admin/hackathon/bankdetails/', permanent=False),
    ),
    path(
        'admin/hackathon/bankdetailsprofile/add/',
        RedirectView.as_view(url='/admin/hackathon/bankdetails/add/', permanent=False),
    ),
    path(
        'admin/hackathon/compliancedetailsprofile/',
        RedirectView.as_view(url='/admin/hackathon/compliancedetails/', permanent=False),
    ),
    path(
        'admin/hackathon/compliancedetailsprofile/add/',
        RedirectView.as_view(url='/admin/hackathon/compliancedetails/add/', permanent=False),
    ),
    path(
        'admin/hackathon/ctcdetailsprofile/',
        RedirectView.as_view(url='/admin/hackathon/ctchistory/', permanent=False),
    ),
    path(
        'admin/hackathon/ctcdetailsprofile/add/',
        RedirectView.as_view(url='/admin/hackathon/ctchistory/add/', permanent=False),
    ),
    path('admin/', admin.site.urls),
    path('api/', include('hackathon.urls')),
]
