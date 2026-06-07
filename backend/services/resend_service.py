import logging
from typing import List, Optional
import httpx
from backend.config import settings

logger = logging.getLogger("safepulse.resend")

class ResendService:
    def __init__(self):
        self.api_key = settings.RESEND_API_KEY
        self.sender = settings.SYSTEM_EMAIL_SENDER
        self.api_url = "https://api.resend.com/emails"

    async def send_email(self, to_emails: List[str], subject: str, html_content: str) -> bool:
        if not to_emails:
            logger.warning("No recipient emails provided.")
            return False

        if not self.api_key or self.api_key.startswith("your-") or self.api_key == "":
            # Demo Mode
            logger.info("[DEMO MODE] [EMAIL RELAY]")
            logger.info(f"  From: {self.sender}")
            logger.info(f"  To: {', '.join(to_emails)}")
            logger.info(f"  Subject: {subject}")
            logger.info(f"  Content:\n{html_content}")
            return True

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

        data = {
            "from": self.sender,
            "to": to_emails,
            "subject": subject,
            "html": html_content
        }

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.post(self.api_url, json=data, headers=headers)
                if response.status_code in (200, 201):
                    logger.info(f"Email sent successfully to {len(to_emails)} recipient(s).")
                    return True
                else:
                    logger.error(f"Failed to send email via Resend: {response.status_code} - {response.text}")
                    return False
        except Exception as e:
            logger.error(f"Error calling Resend API: {e}")
            return False

resend_service = ResendService()
