import asyncio
import logging
from typing import List, Optional
from uuid import UUID
from sqlalchemy import select
from backend.database import async_session
from backend.models.auth import FCMToken
from backend.services.resend_service import resend_service
from backend.services.fcm_service import fcm_service

logger = logging.getLogger("safepulse.notifications")

class NotificationService:
    async def _get_user_tokens(self, user_id: UUID) -> List[str]:
        """Fetch all registered FCM tokens for a user from the database."""
        try:
            async with async_session() as session:
                stmt = select(FCMToken.token).where(FCMToken.user_id == user_id)
                result = await session.execute(stmt)
                tokens = [row[0] for row in result.all()]
                return tokens
        except Exception as e:
            logger.error(f"Error fetching FCM tokens for user {user_id}: {e}")
            return []

    async def notify_message(self, user_id: UUID, recipient_emails: List[str], message: str, person_name: str) -> None:
        """Send message notification via Resend Email and FCM Push simultaneously."""
        subject = f"Emergency Message for {person_name} via SafePulse"
        
        # Email HTML layout
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <title>SafePulse Alert</title>
            <style>
                body {{ font-family: 'Plus Jakarta Sans', Arial, sans-serif; background-color: #F8FAFF; color: #0F172A; margin: 0; padding: 20px; }}
                .container {{ max-width: 600px; margin: 0 auto; background-color: #FFFFFF; border-radius: 16px; border: 1px solid #E2E8F0; padding: 32px; box-shadow: 0 4px 12px rgba(29, 78, 216, 0.05); }}
                .header {{ display: flex; align-items: center; border-bottom: 2px solid #1D4ED8; padding-bottom: 16px; margin-bottom: 24px; }}
                .logo {{ font-weight: bold; color: #1D4ED8; font-size: 20px; letter-spacing: 0.5px; }}
                .tag {{ background-color: #DC2626; color: #FFFFFF; font-size: 11px; font-weight: bold; padding: 4px 8px; border-radius: 9999px; margin-left: auto; text-transform: uppercase; }}
                h2 {{ font-size: 22px; color: #0F172A; margin-top: 0; }}
                .card {{ background-color: #F5F3FF; border: 1px solid #E2E8F0; border-radius: 10px; padding: 20px; font-size: 15px; line-height: 24px; color: #7C3AED; font-style: italic; margin-bottom: 24px; }}
                .meta {{ font-size: 13px; color: #475569; margin-bottom: 8px; }}
                .footer {{ font-size: 11px; color: #94A3B8; text-align: center; margin-top: 32px; border-top: 1px solid #F1F5F9; padding-top: 16px; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <span class="logo">SafePulse</span>
                    <span class="tag">Alert</span>
                </div>
                <h2>New Message Received</h2>
                <div class="meta">Someone scanned the emergency QR sticker for <strong>{person_name}</strong> and left the following message:</div>
                <div class="card">
                    "{message}"
                </div>
                <p class="meta">Please check on them or take the appropriate action.</p>
                <div class="footer">
                    🔒 Protected by SafePulse emergency response masking system.<br>
                    Do not reply directly to this email. All alerts are routed securely.
                </div>
            </div>
        </body>
        </html>
        """

        # Fetch FCM tokens
        tokens = await self._get_user_tokens(user_id)

        # Trigger concurrently
        tasks = [
            resend_service.send_email(recipient_emails, subject, html_content)
        ]
        if tokens:
            push_title = "Emergency Message Alert"
            push_body = f"Message for {person_name}: {message[:60]}..." if len(message) > 60 else f"Message for {person_name}: {message}"
            push_data = {"type": "message", "user_id": str(user_id)}
            tasks.append(
                asyncio.to_thread(fcm_service.send_push, tokens, push_title, push_body, push_data)
            )

        await asyncio.gather(*tasks, return_exceptions=True)

    async def notify_callback(self, user_id: UUID, recipient_emails: List[str], stranger_phone: str, person_name: str) -> None:
        """Send callback notification via Resend Email and FCM Push simultaneously."""
        subject = f"Urgent: Callback Requested for {person_name} via SafePulse"

        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <title>SafePulse Alert</title>
            <style>
                body {{ font-family: 'Plus Jakarta Sans', Arial, sans-serif; background-color: #F8FAFF; color: #0F172A; margin: 0; padding: 20px; }}
                .container {{ max-width: 600px; margin: 0 auto; background-color: #FFFFFF; border-radius: 16px; border: 1px solid #E2E8F0; padding: 32px; box-shadow: 0 4px 12px rgba(29, 78, 216, 0.05); }}
                .header {{ display: flex; align-items: center; border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }}
                .logo {{ font-weight: bold; color: #059669; font-size: 20px; letter-spacing: 0.5px; }}
                .tag {{ background-color: #059669; color: #FFFFFF; font-size: 11px; font-weight: bold; padding: 4px 8px; border-radius: 9999px; margin-left: auto; text-transform: uppercase; }}
                h2 {{ font-size: 22px; color: #0F172A; margin-top: 0; }}
                .card {{ background-color: #ECFDF5; border: 1px solid #E2E8F0; border-radius: 10px; padding: 20px; font-size: 18px; font-weight: bold; color: #059669; text-align: center; letter-spacing: 1px; margin-bottom: 24px; }}
                .meta {{ font-size: 15px; color: #475569; margin-bottom: 16px; line-height: 24px; }}
                .footer {{ font-size: 11px; color: #94A3B8; text-align: center; margin-top: 32px; border-top: 1px solid #F1F5F9; padding-top: 16px; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <span class="logo">SafePulse</span>
                    <span class="tag">Callback</span>
                </div>
                <h2>Callback Requested</h2>
                <p class="meta">
                    A helper has scanned the emergency card for <strong>{person_name}</strong> and requested that you call them back immediately.
                </p>
                <div class="card">
                    {stranger_phone}
                </div>
                <p class="meta" style="font-size: 13px; color: #94A3B8; text-align: center;">
                    Please dial this number directly to connect with the helper at their location.
                </p>
                <div class="footer">
                    🔒 Protected by SafePulse emergency response masking system.<br>
                    Your contact information remains masked and secure.
                </div>
            </div>
        </body>
        </html>
        """

        tokens = await self._get_user_tokens(user_id)

        tasks = [
            resend_service.send_email(recipient_emails, subject, html_content)
        ]
        if tokens:
            push_title = "Callback Request Received"
            push_body = f"Please call back helper at {stranger_phone} for {person_name}."
            push_data = {"type": "callback", "phone": stranger_phone, "user_id": str(user_id)}
            tasks.append(
                asyncio.to_thread(fcm_service.send_push, tokens, push_title, push_body, push_data)
            )

        await asyncio.gather(*tasks, return_exceptions=True)

    async def notify_location(self, user_id: UUID, recipient_emails: List[str], lat: float, lng: float, maps_url: str, person_name: str) -> None:
        """Send location notification via Resend Email and FCM Push simultaneously."""
        subject = f"Urgent: Emergency Location Shared for {person_name}"

        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <title>SafePulse Alert</title>
            <style>
                body {{ font-family: 'Plus Jakarta Sans', Arial, sans-serif; background-color: #F8FAFF; color: #0F172A; margin: 0; padding: 20px; }}
                .container {{ max-width: 600px; margin: 0 auto; background-color: #FFFFFF; border-radius: 16px; border: 1px solid #E2E8F0; padding: 32px; box-shadow: 0 4px 12px rgba(29, 78, 216, 0.05); }}
                .header {{ display: flex; align-items: center; border-bottom: 2px solid #D97706; padding-bottom: 16px; margin-bottom: 24px; }}
                .logo {{ font-weight: bold; color: #D97706; font-size: 20px; letter-spacing: 0.5px; }}
                .tag {{ background-color: #D97706; color: #FFFFFF; font-size: 11px; font-weight: bold; padding: 4px 8px; border-radius: 9999px; margin-left: auto; text-transform: uppercase; }}
                h2 {{ font-size: 22px; color: #0F172A; margin-top: 0; }}
                .btn {{ display: block; width: 100%; text-align: center; background-color: #D97706; color: #FFFFFF !important; font-size: 16px; font-weight: bold; text-decoration: none; padding: 14px 0; border-radius: 12px; margin: 24px 0; }}
                .meta {{ font-size: 15px; color: #475569; margin-bottom: 16px; line-height: 24px; }}
                .coords {{ font-family: monospace; background-color: #FFFBEB; color: #B45309; padding: 8px 12px; border-radius: 6px; font-size: 13px; }}
                .footer {{ font-size: 11px; color: #94A3B8; text-align: center; margin-top: 32px; border-top: 1px solid #F1F5F9; padding-top: 16px; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <span class="logo">SafePulse</span>
                    <span class="tag">Location</span>
                </div>
                <h2>Emergency Location Shared</h2>
                <p class="meta">
                    <strong>{person_name}</strong>'s current location has been shared by a helper. Click the button below to view it instantly on Google Maps.
                </p>
                <a class="btn" href="{maps_url}" target="_blank">View on Google Maps</a>
                <p class="meta" style="text-align: center;">
                    <span class="coords">Latitude: {lat} &nbsp;|&nbsp; Longitude: {lng}</span>
                </p>
                <div class="footer">
                    🔒 Protected by SafePulse emergency response masking system.<br>
                    Real-time safety alerts active.
                </div>
            </div>
        </body>
        </html>
        """

        tokens = await self._get_user_tokens(user_id)

        tasks = [
            resend_service.send_email(recipient_emails, subject, html_content)
        ]
        if tokens:
            push_title = "Emergency Location Received"
            push_body = f"{person_name} has shared their GPS location. Tap to open in Google Maps."
            push_data = {
                "type": "location",
                "lat": str(lat),
                "lng": str(lng),
                "maps_url": maps_url,
                "user_id": str(user_id)
            }
            tasks.append(
                asyncio.to_thread(fcm_service.send_push, tokens, push_title, push_body, push_data)
            )

        await asyncio.gather(*tasks, return_exceptions=True)

notification_service = NotificationService()
