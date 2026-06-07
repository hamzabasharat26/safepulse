-- SafePulse Database Schema
-- Run this in your Supabase SQL Editor or PostgreSQL database client

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Clean up existing tables if they exist
DROP TABLE IF EXISTS public.fcm_tokens CASCADE;
DROP TABLE IF EXISTS public.alerts CASCADE;
DROP TABLE IF EXISTS public.emergency_contacts CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;

-- 1. Users Profile Table
CREATE TABLE public.users (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  auth_id         UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  name            TEXT NOT NULL,
  blood_group     TEXT DEFAULT 'Unknown'
                  CHECK (blood_group IN
                    ('A+','A-','B+','B-','O+','O-','AB+','AB-','Unknown')),
  medical_notes   TEXT DEFAULT '',
  profile_photo   TEXT,
  qr_unique_id    TEXT UNIQUE NOT NULL,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Emergency Contacts Table (Encrypted PII)
CREATE TABLE public.emergency_contacts (
  id               UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id          UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  name             TEXT NOT NULL,
  relation         TEXT NOT NULL
                   CHECK (relation IN
                     ('Mother','Father','Guardian','Sibling','Doctor','Friend','Other')),
  encrypted_email  TEXT NOT NULL,
  encrypted_phone  TEXT NOT NULL,
  order_index      INTEGER NOT NULL DEFAULT 0,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Alerts Log Table
CREATE TABLE public.alerts (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id         UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  alert_type      TEXT NOT NULL
                  CHECK (alert_type IN ('scan','message','callback','location')),
  location_lat    DOUBLE PRECISION,
  location_lng    DOUBLE PRECISION,
  stranger_note   TEXT,
  stranger_phone  TEXT,
  stranger_ip     TEXT,
  is_read         BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 4. FCM Push Notification Tokens Table
CREATE TABLE public.fcm_tokens (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  token       TEXT NOT NULL,
  platform    TEXT NOT NULL CHECK (platform IN ('android','ios','web')),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, token)
);

-- ── INDEXES ───────────────────────────────────────────────────────────
CREATE INDEX idx_users_qr          ON public.users(qr_unique_id);
CREATE INDEX idx_users_auth        ON public.users(auth_id);
CREATE INDEX idx_alerts_user       ON public.alerts(user_id);
CREATE INDEX idx_alerts_created    ON public.alerts(created_at DESC);
CREATE INDEX idx_alerts_unread     ON public.alerts(user_id, is_read)
                                   WHERE is_read = FALSE;
CREATE INDEX idx_contacts_user     ON public.emergency_contacts(user_id);
CREATE INDEX idx_contacts_order    ON public.emergency_contacts(user_id, order_index);

-- ── ROW LEVEL SECURITY (RLS) ──────────────────────────────────────────
ALTER TABLE public.users              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alerts             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fcm_tokens         ENABLE ROW LEVEL SECURITY;

-- Users RLS Policies
CREATE POLICY "Users can view own profile" 
  ON public.users FOR SELECT 
  USING (auth.uid() = auth_id);

CREATE POLICY "Users can update own profile" 
  ON public.users FOR UPDATE 
  USING (auth.uid() = auth_id);

CREATE POLICY "Users can insert own profile" 
  ON public.users FOR INSERT 
  WITH CHECK (auth.uid() = auth_id);

CREATE POLICY "Users can delete own profile" 
  ON public.users FOR DELETE 
  USING (auth.uid() = auth_id);

-- Emergency Contacts RLS Policies
CREATE POLICY "Users can manage own contacts" 
  ON public.emergency_contacts FOR ALL 
  USING (auth.uid() = (SELECT auth_id FROM public.users WHERE id = user_id))
  WITH CHECK (auth.uid() = (SELECT auth_id FROM public.users WHERE id = user_id));

-- Alerts RLS Policies
CREATE POLICY "Users can manage own alerts" 
  ON public.alerts FOR ALL 
  USING (auth.uid() = (SELECT auth_id FROM public.users WHERE id = user_id))
  WITH CHECK (auth.uid() = (SELECT auth_id FROM public.users WHERE id = user_id));

-- Allow anyone (anonymous/public) to insert alerts (e.g. stranger scans or sends alerts via public endpoints)
-- Note: In our design, the backend will perform the insert using a service_role or backend bypass, 
-- but this policy is added in case client-side direct inserts are utilized.
CREATE POLICY "Anyone can insert alerts"
  ON public.alerts FOR INSERT
  WITH CHECK (true);

-- FCM Tokens RLS Policies
CREATE POLICY "Users can manage own FCM tokens" 
  ON public.fcm_tokens FOR ALL 
  USING (auth.uid() = (SELECT auth_id FROM public.users WHERE id = user_id))
  WITH CHECK (auth.uid() = (SELECT auth_id FROM public.users WHERE id = user_id));

-- ── TRIGGERS ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN 
  NEW.updated_at = NOW(); 
  RETURN NEW; 
END; 
$$;

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
