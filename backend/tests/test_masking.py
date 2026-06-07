# backend/tests/test_masking.py
import pytest
from backend.services.masking_service import mask_email, mask_phone

def test_email_masking():
    # Standard email
    # "sarah.doe" has length 9. show = 2. dots = 9 - 2 = 7.
    assert mask_email("sarah.doe@gmail.com") == "sa•••••••@gmail.com"
    # Small local part
    assert mask_email("a@gmail.com") == "a•••@gmail.com"
    assert mask_email("ab@gmail.com") == "ab•••@gmail.com"
    assert mask_email("abc@gmail.com") == "ab•••@gmail.com"
    # Invalid emails
    assert mask_email("invalidemail") == "••••@••••"
    assert mask_email("") == "••••@••••"
    assert mask_email(None) == "••••@••••"

def test_phone_masking():
    # Long phone number with country prefix
    # "+92 300 1234567" has 12 digits. country_len = 2. mid = 12 - 2 - 2 = 8 dots.
    assert mask_phone("+92 300 1234567") == "+92 ••••••••67"
    # Standard 10 digit number. country_len = 0. mid = 10 - 2 = 8 dots.
    assert mask_phone("3001234567") == "••••••••67"
    # Small phone numbers
    assert mask_phone("12345") == "•••••"
    # Empty inputs
    assert mask_phone("") == "•••• ••••"
    assert mask_phone(None) == "•••• ••••"
