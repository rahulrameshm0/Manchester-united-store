from django.contrib.auth import get_user_model
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from account.serializers import UserSerializer

User = get_user_model()


class DashboardView(APIView):
    """Example protected endpoint: only reachable with a valid access token."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        return Response(
            {
                "message": f"Welcome to the dashboard, {user.full_name}",
                "user": UserSerializer(user).data,
                "total_users": User.objects.count(),
            }
        )
