-- Create app_settings table to store site-wide JSON-configurable settings
BEGIN;

CREATE TABLE IF NOT EXISTS public.app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz DEFAULT now()
);

-- Insert default site settings
INSERT INTO public.app_settings (key, value)
VALUES (
  'site',
  jsonb_build_object(
    'registration_open', true,
    'maintenance_mode', false,
    'session_duration_minutes', 120,
    'max_login_attempts', 5
  )
)
ON CONFLICT (key) DO NOTHING;

COMMIT;
