BEGIN;

CREATE TABLE public.venue_ratings (
  venue_id uuid NOT NULL REFERENCES public.venues(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  stars smallint NOT NULL CHECK (stars BETWEEN 1 AND 5),
  PRIMARY KEY (venue_id, user_id)
);
CREATE INDEX venue_ratings_user_idx ON public.venue_ratings(user_id);

ALTER TABLE public.venue_ratings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.venue_ratings FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.venue_ratings TO authenticated;

CREATE POLICY own_visible_venue_rating ON public.venue_ratings
  FOR ALL TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    AND NOT coalesce((SELECT auth.jwt() ->> 'is_anonymous')::boolean, false)
  )
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND NOT coalesce((SELECT auth.jwt() ->> 'is_anonymous')::boolean, false)
    AND EXISTS (SELECT 1 FROM public.venues v WHERE v.id = venue_id)
  );

CREATE SCHEMA venue_ratings_private;
GRANT USAGE ON SCHEMA venue_ratings_private TO anon, authenticated;

-- Only aggregate fields cross the rating rows' ownership boundary. The
-- invoker-facing function below independently checks venue visibility.
CREATE FUNCTION venue_ratings_private.summaries(venue_ids uuid[])
RETURNS TABLE (venue_id uuid, average numeric, rating_count integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT r.venue_id, round(avg(r.stars), 1), count(*)::integer
  FROM public.venue_ratings r
  WHERE r.venue_id = ANY(venue_ids)
  GROUP BY r.venue_id;
$$;
REVOKE ALL ON FUNCTION venue_ratings_private.summaries(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION venue_ratings_private.summaries(uuid[]) TO anon, authenticated;

CREATE FUNCTION public.get_venue_rating_summaries(p_venue_ids uuid[])
RETURNS TABLE (venue_id uuid, average numeric, rating_count integer)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT s.venue_id, s.average, s.rating_count
  FROM venue_ratings_private.summaries(ARRAY(
    SELECT v.id FROM public.venues v WHERE v.id = ANY(p_venue_ids)
  )) s;
$$;
REVOKE ALL ON FUNCTION public.get_venue_rating_summaries(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_venue_rating_summaries(uuid[]) TO anon, authenticated;

COMMIT;
