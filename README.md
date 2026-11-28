# SafePulse

Emergency contact card application. A user keeps contacts and profile details in the app and shares them through a QR code, so that someone helping in an emergency can reach the right people.

## Stack

| Layer | Technology |
|---|---|
| App | Expo, React Native, Expo Router, TypeScript |
| API | FastAPI, SQLAlchemy (async), Pydantic |
| Services | Supabase, Resend (email) and Firebase (push), each configured through environment variables |
| Data protection | Field encryption with `cryptography` (Fernet) |

## Features

- Sign-up, login and password change
- Contact management with reordering and reveal
- Public emergency card opened from a QR code
- Message, callback and location actions
- Dashboard, profile, alerts and settings screens

## Setup

```bash
# API
pip install -r backend/requirements.txt
cp .env.template .env        # fill in your own values
uvicorn backend.main:app --reload

# App
npm install
npm run web                  # or: npm run android / npm run ios
```

Without email or push credentials, those notifications are logged to the console. Interactive API docs are served by FastAPI at `/docs`.

## Security

Never commit `.env`. Generate your own encryption key, and remove demo accounts before any real deployment.
