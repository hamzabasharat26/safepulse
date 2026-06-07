import json
import logging
from typing import List, Optional
import firebase_admin
from firebase_admin import credentials, messaging
from backend.config import settings

logger = logging.getLogger("safepulse.fcm")

class FCMService:
    def __init__(self):
        self.initialized = False
        self.initialize_firebase()

    def initialize_firebase(self):
        cred_json = settings.FIREBASE_CREDENTIALS_JSON
        if not cred_json or cred_json.startswith("your-") or cred_json == "":
            logger.warning("Firebase credentials not configured. FCM service running in Demo Mode.")
            return

        try:
            # Check if already initialized to avoid duplicate initialization errors
            if not firebase_admin._apps:
                # Try parsing as JSON string directly, or load as file path if it points to a file
                try:
                    cred_dict = json.loads(cred_json)
                    cred = credentials.Certificate(cred_dict)
                except json.JSONDecodeError:
                    # Assume it is a path to a json file
                    cred = credentials.Certificate(cred_json)

                firebase_admin.initialize_app(cred)
            self.initialized = True
            logger.info("Firebase Admin SDK initialized successfully.")
        except Exception as e:
            logger.error(f"Failed to initialize Firebase Admin SDK: {e}. FCM will run in Demo Mode.")

    def send_push(self, tokens: List[str], title: str, body: str, data: Optional[dict] = None) -> bool:
        if not tokens:
            logger.warning("No FCM tokens provided.")
            return False

        if not self.initialized:
            # Demo Mode
            logger.info("[DEMO MODE] [FCM PUSH ALERT]")
            logger.info(f"  To Tokens: {', '.join(tokens)}")
            logger.info(f"  Title: {title}")
            logger.info(f"  Body: {body}")
            logger.info(f"  Data: {data}")
            return True

        try:
            # Format data values to strings as required by Firebase
            formatted_data = {}
            if data:
                for k, v in data.items():
                    formatted_data[k] = str(v)

            # Create multicast message to send to all tokens at once
            message = messaging.MulticastMessage(
                notification=messaging.Notification(
                    title=title,
                    body=body
                ),
                data=formatted_data,
                tokens=tokens
            )

            response = messaging.send_multicast(message)
            logger.info(f"FCM multicast sent. Success count: {response.success_count}, Failure count: {response.failure_count}")
            
            # Log any invalid/expired tokens that should be cleaned up
            if response.failure_count > 0:
                for idx, resp in enumerate(response.responses):
                    if not resp.success:
                        logger.warning(f"FCM Token failed at index {idx}: {resp.exception}")

            return response.success_count > 0
        except Exception as e:
            logger.error(f"Error sending FCM notification: {e}")
            return False

fcm_service = FCMService()
