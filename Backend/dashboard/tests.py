from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()

PASSWORD = "Theatre0fDreams!"


class DashboardAPITests(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user(
            email="fan@example.com", password=PASSWORD, first_name="Ryan"
        )

    def authenticate(self):
        response = self.client.post(
            reverse("account-login"),
            {"email": "fan@example.com", "password": PASSWORD},
            format="json",
        )
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {response.data['access']}"
        )

    def test_dashboard_requires_authentication(self):
        response = self.client.get(reverse("dashboard"))

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_dashboard_returns_data_for_authenticated_user(self):
        self.authenticate()

        response = self.client.get(reverse("dashboard"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["user"]["email"], "fan@example.com")
        self.assertEqual(response.data["total_users"], 1)
        self.assertIn("Ryan", response.data["message"])
