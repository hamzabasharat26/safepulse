# backend/tests/test_encryption.py
import pytest
from backend.services.encryption_service import encryption_service

def test_encryption_and_decryption():
    original_email = "guardian.sarah@gmail.com"
    original_phone = "+923001234567"

    # Encrypt
    encrypted_email = encryption_service.encrypt(original_email)
    encrypted_phone = encryption_service.encrypt(original_phone)

    # Verify cipher text differs from plain text
    assert encrypted_email != original_email
    assert encrypted_phone != original_phone
    assert len(encrypted_email) > 0

    # Decrypt
    decrypted_email = encryption_service.decrypt(encrypted_email)
    decrypted_phone = encryption_service.decrypt(encrypted_phone)

    # Verify original values are recovered
    assert decrypted_email == original_email
    assert decrypted_phone == original_phone

def test_encryption_edge_cases():
    assert encryption_service.encrypt("") == ""
    assert encryption_service.decrypt("") == ""
    assert encryption_service.encrypt(None) == ""
    assert encryption_service.decrypt(None) == ""
    # Invalid decryption text
    assert encryption_service.decrypt("invalid_cipher_text") == "Decryption Error"
