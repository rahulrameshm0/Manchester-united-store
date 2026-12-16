from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()

PASSWORD = "Theatre0fDreams!"


class AccountAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="fan@example.com",
            password=PASSWORD,
            first_name="Ryan",
            last_name="Giggs",
        )

    def login(self, email="fan@example.com", password=PASSWORD):
        return self.client.post(
            reverse("account-login"),
            {"email": email, "password": password},
            format="json",
        )

    def authenticate(self, email="fan@example.com", password=PASSWORD):
        response = self.login(email=email, password=password)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {response.data['access']}"
        )
        return response

    # Registration ---------------------------------------------------------
    def test_register_creates_user_and_returns_tokens(self):
        response = self.client.post(
            reverse("account-register"),
            {
                "email": "New.Fan@Example.com",
                "first_name": "Marcus",
                "last_name": "Rashford",
                "password": PASSWORD,
                "password_confirm": PASSWORD,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(response.data["user"]["email"], "new.fan@example.com")
        self.assertNotIn("password", response.data["user"])

        user = User.objects.get(email="new.fan@example.com")
        self.assertTrue(user.check_password(PASSWORD))

    def test_register_rejects_duplicate_email(self):
        response = self.client.post(
            reverse("account-register"),
            {
                "email": "FAN@example.com",
                "password": PASSWORD,
                "password_confirm": PASSWORD,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", response.data)

    def test_register_rejects_mismatched_passwords(self):
        response = self.client.post(
            reverse("account-register"),
            {
                "email": "new@example.com",
                "password": PASSWORD,
                "password_confirm": "something-else",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password_confirm", response.data)

    def test_register_rejects_weak_password(self):
        response = self.client.post(
            reverse("account-register"),
            {
                "email": "new@example.com",
                "password": "password",
                "password_confirm": "password",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", response.data)

    # Login ----------------------------------------------------------------
    def test_login_returns_tokens_and_user(self):
        response = self.login(email="FAN@EXAMPLE.COM")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(response.data["user"]["email"], "fan@example.com")
        self.assertEqual(response.data["user"]["full_name"], "Ryan Giggs")

    def test_login_rejects_bad_credentials(self):
        response = self.login(password="wrong-password")

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # Profile --------------------------------------------------------------
    def test_me_requires_authentication(self):
        response = self.client.get(reverse("account-me"))

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_me_returns_authenticated_user(self):
        self.authenticate()

        response = self.client.get(reverse("account-me"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["email"], "fan@example.com")

    def test_me_can_update_name_but_not_email(self):
        self.authenticate()

        response = self.client.patch(
            reverse("account-me"),
            {"first_name": "Paul", "last_name": "Scholes", "email": "hijack@example.com"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertEqual(self.user.first_name, "Paul")
        self.assertEqual(self.user.last_name, "Scholes")
        self.assertEqual(self.user.email, "fan@example.com")

    # Tokens ---------------------------------------------------------------
    def test_refresh_rotates_tokens_and_blacklists_old_one(self):
        refresh = self.login().data["refresh"]

        first_refresh = self.client.post(
            reverse("token-refresh"), {"refresh": refresh}, format="json"
        )
        self.assertEqual(first_refresh.status_code, status.HTTP_200_OK)
        self.assertIn("access", first_refresh.data)
        self.assertIn("refresh", first_refresh.data)
        self.assertNotEqual(first_refresh.data["refresh"], refresh)

        replay = self.client.post(
            reverse("token-refresh"), {"refresh": refresh}, format="json"
        )
        self.assertEqual(replay.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_logout_blacklists_refresh_token(self):
        login = self.authenticate()
        refresh = login.data["refresh"]

        response = self.client.post(
            reverse("account-logout"), {"refresh": refresh}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_205_RESET_CONTENT)

        replay = self.client.post(
            reverse("token-refresh"), {"refresh": refresh}, format="json"
        )
        self.assertEqual(replay.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_logout_requires_authentication(self):
        refresh = self.login().data["refresh"]

        response = self.client.post(
            reverse("account-logout"), {"refresh": refresh}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # Password change ------------------------------------------------------
    def test_change_password_rejects_wrong_current_password(self):
        self.authenticate()

        response = self.client.post(
            reverse("account-change-password"),
            {
                "current_password": "not-my-password",
                "new_password": "NewTheatre0fDreams!",
                "new_password_confirm": "NewTheatre0fDreams!",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("current_password", response.data)

    def test_change_password_updates_password_and_revokes_sessions(self):
        login = self.authenticate()
        refresh = login.data["refresh"]

        response = self.client.post(
            reverse("account-change-password"),
            {
                "current_password": PASSWORD,
                "new_password": "NewTheatre0fDreams!",
                "new_password_confirm": "NewTheatre0fDreams!",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("NewTheatre0fDreams!"))

        old_password = self.login()
        self.assertEqual(old_password.status_code, status.HTTP_401_UNAUTHORIZED)

        new_password = self.login(password="NewTheatre0fDreams!")
        self.assertEqual(new_password.status_code, status.HTTP_200_OK)

        replay = self.client.post(
            reverse("token-refresh"), {"refresh": refresh}, format="json"
        )
        self.assertEqual(replay.status_code, status.HTTP_401_UNAUTHORIZED)


class UserModelTests(APITestCase):
    def test_create_user_requires_email(self):
        with self.assertRaises(ValueError):
            User.objects.create_user(email="", password=PASSWORD)

    def test_create_superuser_sets_flags(self):
        admin = User.objects.create_superuser(
            email="admin@example.com", password=PASSWORD
        )

        self.assertTrue(admin.is_staff)
        self.assertTrue(admin.is_superuser)

    def test_email_is_normalised(self):
        user = User.objects.create_user(
            email="  Mixed.Case@Example.com ", password=PASSWORD
        )

        self.assertEqual(user.email, "mixed.case@example.com")
        self.assertEqual(str(user), "mixed.case@example.com")
        self.assertEqual(user.full_name, "mixed.case")
