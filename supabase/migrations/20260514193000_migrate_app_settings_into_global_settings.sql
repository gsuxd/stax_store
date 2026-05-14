-- Migrate app_settings -> global_settings, add new columns, drop app_settings
BEGIN;

-- Add columns to global_settings if missing
ALTER TABLE public.global_settings
  ADD COLUMN IF NOT EXISTS registration_open boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS maintenance_mode boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS session_duration_minutes integer NOT NULL DEFAULT 120,
  ADD COLUMN IF NOT EXISTS max_login_attempts integer NOT NULL DEFAULT 5;

-- If app_settings table exists, copy row with key='site' into global_settings id=1, preserving BCV if present
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='app_settings') THEN
    -- Insert defaults if not present
    INSERT INTO public.global_settings (id, current_bcv_rate, is_manual_override, last_updated_at, registration_open, maintenance_mode, session_duration_minutes, max_login_attempts)
    SELECT
      1,
      510.2,
      NULL,
      NULL,
      COALESCE((value->>'registration_open')::boolean, true),
      COALESCE((value->>'maintenance_mode')::boolean, false),
      COALESCE((value->>'session_duration_minutes')::int, 120),
      COALESCE((value->>'max_login_attempts')::int, 5)
    FROM public.app_settings
    WHERE key = 'site'
    ON CONFLICT (id) DO UPDATE SET
      registration_open = COALESCE(EXCLUDED.registration_open, global_settings.registration_open),
      maintenance_mode = COALESCE(EXCLUDED.maintenance_mode, global_settings.maintenance_mode),
      session_duration_minutes = COALESCE(EXCLUDED.session_duration_minutes, global_settings.session_duration_minutes),
      max_login_attempts = COALESCE(EXCLUDED.max_login_attempts, global_settings.max_login_attempts);

    DROP TABLE IF EXISTS public.app_settings;
  END IF;
END$$;

COMMIT;
