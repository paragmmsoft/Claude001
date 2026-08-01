from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import CompanyProfile
from .permissions import IsAdmin
from .serializers import CompanyProfileSerializer


class CompanyProfileView(APIView):
    """Singleton company profile: any authenticated user can read it (needed
    to render the invoice print header); only Admin can update it."""

    def get_permissions(self):
        if self.request.method in ('PUT', 'PATCH'):
            return [IsAdmin()]
        return [IsAuthenticated()]

    def get(self, request):
        return Response(CompanyProfileSerializer(CompanyProfile.load()).data)

    def put(self, request):
        return self._update(request, partial=False)

    def patch(self, request):
        return self._update(request, partial=True)

    def _update(self, request, partial):
        profile = CompanyProfile.load()
        serializer = CompanyProfileSerializer(profile, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
