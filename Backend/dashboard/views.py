from django.shortcuts import render
from django.http import JsonResponse


def dashboard(request):
    return JsonResponse({
        "message": "Welcome to Dashboard",
        "total_users": 25,
        "total_orders": 15
    })