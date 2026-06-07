from cryptography.fernet import Fernet
from backend.config import settings

class EncryptionService:
    def __init__(self):
        try:
            # Ensure the key is a valid Fernet key
            self.fernet = Fernet(settings.ENCRYPTION_KEY.encode())
        except Exception as e:
            # Fallback/warning for invalid key configurations in development
            print(f"[WARNING] Invalid ENCRYPTION_KEY format. Using fallback key for development: {e}")
            # Generate a temporary key so the app doesn't crash on start
            temp_key = Fernet.generate_key()
            self.fernet = Fernet(temp_key)

    def encrypt(self, plain_text: str) -> str:
        if not plain_text:
            return ""
        return self.fernet.encrypt(plain_text.encode()).decode()

    def decrypt(self, cipher_text: str) -> str:
        if not cipher_text:
            return ""
        try:
            return self.fernet.decrypt(cipher_text.encode()).decode()
        except Exception as e:
            print(f"[ERROR] Decryption failed: {e}")
            return "Decryption Error"

encryption_service = EncryptionService()
