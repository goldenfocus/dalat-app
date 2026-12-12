CREATE OR REPLACE FUNCTION public.rental_admin_unpublish(listing uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
DECLARE withdrawn_slug text;
BEGIN
  IF auth.uid() IS NULL OR public.is_admin() IS NOT TRUE THEN RETURN NULL; END IF;
  UPDATE public.rental_listings SET status = 'draft'
    WHERE id = listing AND status = 'published'
    RETURNING slug INTO withdrawn_slug;
  RETURN withdrawn_slug;
END;
$$;
REVOKE ALL ON FUNCTION public.rental_admin_unpublish(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rental_admin_unpublish(uuid) TO authenticated;
