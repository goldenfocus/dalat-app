-- Keep the existing draft-only delete routine and all of its viewing protections.
-- Moving an owned listing to draft and deleting it must be a single transaction.
CREATE OR REPLACE FUNCTION public.rental_delete_listing(listing uuid)
RETURNS text LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE outcome text;
BEGIN
  IF auth.uid() IS NULL THEN RETURN 'failed'; END IF;
  BEGIN
    UPDATE public.rental_listings AS l SET status = 'draft'
      WHERE l.id = listing AND l.host_id = auth.uid() AND l.status = 'published';
    outcome := rental_private.delete_listing(listing);
    IF outcome IS DISTINCT FROM 'deleted' THEN
      -- Roll back the draft transition if deletion was refused, including active visits.
      RAISE EXCEPTION USING ERRCODE = 'ZRD01', MESSAGE = 'Listing was retained';
    END IF;
  EXCEPTION WHEN SQLSTATE 'ZRD01' THEN
    RETURN COALESCE(outcome, 'failed');
  END;
  RETURN outcome;
END;
$$;
