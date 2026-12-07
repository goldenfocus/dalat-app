-- Bind fallback lookup to a real, publicly released target. Both the worker
-- and event/share pages now resolve the same sources using caller RLS.
CREATE OR REPLACE FUNCTION public.get_public_event_fallback(p_event_id uuid)
RETURNS TABLE (url text, moment_id uuid, photographer_id uuid, credit text)
LANGUAGE sql STABLE SET search_path = public, pg_temp AS $$
  WITH target AS MATERIALIZED (
    SELECT * FROM events WHERE id=p_event_id AND status='published'
      AND (tribe_id IS NULL OR tribe_visibility='public')
  ), related AS MATERIALIZED (
    SELECT p.id, p.image_url, p.cover_moment_id, p.starts_at,
      CASE WHEN p.id = target.id THEN 0 WHEN p.id = target.linked_past_event_id THEN 1 ELSE 2 END AS rank
    FROM events p CROSS JOIN target
    WHERE p.status = 'published' AND (p.tribe_id IS NULL OR p.tribe_visibility = 'public')
      AND (p.id = target.id OR (NOT p.has_private_details AND p.starts_at < now()
        AND (p.id = target.linked_past_event_id OR p.series_id = target.series_id)))
  ), assets AS (
    SELECT s.image_url, NULL::uuid AS moment_id, NULL::uuid AS photographer, NULL::text AS credit,
      0 AS tier, 0 AS rank, 0 AS selected, 0::numeric AS score, s.updated_at AS stamp
    FROM event_series s CROSS JOIN target WHERE s.id = target.series_id AND NOT missing_event_cover(s.image_url)
    UNION ALL
    SELECT m.media_url, m.id, m.user_id, prof.username, 1,
      p.rank, CASE WHEN p.cover_moment_id=m.id THEN 0 WHEN m.id=target.fallback_moment_id THEN 1 ELSE 2 END,
      coalesce(mm.quality_score,0.5), m.created_at
    FROM related p CROSS JOIN target JOIN moments m ON m.event_id=p.id JOIN profiles prof ON prof.id=m.user_id
    LEFT JOIN moment_metadata mm ON mm.moment_id=m.id
    WHERE m.status='published' AND m.content_type IN ('photo','image')
      AND NOT missing_event_cover(m.media_url)
    UNION ALL
    SELECT p.image_url, NULL,NULL,NULL,2,p.rank,0,0,p.starts_at FROM related p CROSS JOIN target
    WHERE p.id<>target.id AND NOT missing_event_cover(p.image_url)
    UNION ALL
    SELECT pm.media_url, NULL,NULL,NULL,3,CASE WHEN pm.event_id=target.id THEN 0 ELSE 1 END,
      pm.sort_order,0,pm.created_at
    FROM promo_media pm CROSS JOIN target WHERE (pm.event_id=target.id OR pm.series_id=target.series_id)
      AND pm.media_type='image' AND pm.source_moment_id IS NULL
      AND NOT missing_event_cover(pm.media_url)
    UNION ALL
    SELECT j.result_url, NULL,NULL,NULL,4,0,0,0,j.completed_at FROM image_jobs j CROSS JOIN target
    WHERE j.bucket='event-media' AND j.r2_key='ai-fallback/'||coalesce(target.series_id,target.id)||'.png'
      AND j.status='done' AND j.result_url IS NOT NULL
  )
  SELECT image_url, moment_id, photographer, credit FROM assets
  ORDER BY tier,rank,selected,score DESC,stamp DESC,moment_id LIMIT 1
$$;
REVOKE ALL ON FUNCTION public.get_public_event_fallback(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_event_fallback(uuid) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.event_fallback_asset(target public.events)
RETURNS TABLE (url text,moment_id uuid,photographer_id uuid,credit text)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public,pg_temp AS $$
  SELECT * FROM public.get_public_event_fallback(target.id)
$$;
