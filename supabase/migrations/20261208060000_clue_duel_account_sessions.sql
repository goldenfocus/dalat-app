CREATE TABLE IF NOT EXISTS public.clue_duel_sessions (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  room_code text NOT NULL CHECK (room_code ~ '^[A-Z2-9]{10}$'),
  role text NOT NULL CHECK (role ~ '^(host|[a-j])$'),
  invite_key text NOT NULL CHECK (invite_key ~ '^[a-f0-9]{32}$'),
  expires_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, room_code, role)
);

ALTER TABLE public.clue_duel_sessions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.clue_duel_sessions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.clue_duel_sessions TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'clue_duel_sessions' AND policyname = 'clue_duel_sessions_select_own') THEN
    CREATE POLICY clue_duel_sessions_select_own ON public.clue_duel_sessions
      FOR SELECT TO authenticated USING (
        (SELECT auth.uid()) = user_id AND NOT COALESCE((SELECT (auth.jwt() ->> 'is_anonymous')::boolean), false)
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'clue_duel_sessions' AND policyname = 'clue_duel_sessions_insert_own') THEN
    CREATE POLICY clue_duel_sessions_insert_own ON public.clue_duel_sessions
      FOR INSERT TO authenticated WITH CHECK (
        (SELECT auth.uid()) = user_id AND NOT COALESCE((SELECT (auth.jwt() ->> 'is_anonymous')::boolean), false)
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'clue_duel_sessions' AND policyname = 'clue_duel_sessions_update_own') THEN
    CREATE POLICY clue_duel_sessions_update_own ON public.clue_duel_sessions
      FOR UPDATE TO authenticated USING (
        (SELECT auth.uid()) = user_id AND NOT COALESCE((SELECT (auth.jwt() ->> 'is_anonymous')::boolean), false)
      ) WITH CHECK (
        (SELECT auth.uid()) = user_id AND NOT COALESCE((SELECT (auth.jwt() ->> 'is_anonymous')::boolean), false)
      );
  END IF;
END;
$$;
