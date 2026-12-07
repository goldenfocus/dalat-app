-- The Mac mini uses the same lease, retries and R2 upload path as interactive
-- jobs. A series owns one illustration; no organizer-owned cover is written.
CREATE UNIQUE INDEX IF NOT EXISTS image_jobs_automatic_cover_key
  ON public.image_jobs (r2_key)
  WHERE bucket = 'event-media' AND r2_key LIKE 'ai-fallback/%';

CREATE OR REPLACE FUNCTION public.missing_event_cover(url text)
RETURNS boolean LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT coalesce(btrim(url), '') = ''
    OR url LIKE '%/images/defaults/event-default-mobile.png%'
    OR url LIKE '%/images/defaults/event-default-desktop.png%'
$$;

-- Called only by the service queue and the fallback refresh. Use published
-- photos from this event, its explicitly linked edition, or its own series.
CREATE OR REPLACE FUNCTION public.event_fallback_asset(target public.events)
RETURNS TABLE (url text, moment_id uuid, photographer_id uuid, credit text)
LANGUAGE sql STABLE SET search_path = public, pg_temp AS $$
  WITH related AS MATERIALIZED (
    SELECT p.id, p.image_url, p.cover_moment_id, p.starts_at,
      CASE WHEN p.id = target.id THEN 0 WHEN p.id = target.linked_past_event_id THEN 1 ELSE 2 END AS rank
    FROM events p
    WHERE p.status = 'published' AND (p.tribe_id IS NULL OR p.tribe_visibility = 'public')
      AND (p.id = target.id OR (p.starts_at < now()
        AND (p.id = target.linked_past_event_id OR p.series_id = target.series_id)))
  ), assets AS (
    SELECT s.image_url, NULL::uuid AS moment_id, NULL::uuid AS photographer, NULL::text AS credit,
      0 AS tier, 0 AS rank, 0 AS selected, 0::numeric AS score, s.updated_at AS stamp
    FROM event_series s WHERE s.id = target.series_id AND NOT missing_event_cover(s.image_url)
    UNION ALL
    SELECT coalesce(nullif(m.media_url,''),m.thumbnail_url), m.id, m.user_id, prof.username, 1,
      p.rank, CASE WHEN p.cover_moment_id=m.id THEN 0 WHEN m.id=target.fallback_moment_id THEN 1 ELSE 2 END,
      coalesce(mm.quality_score,0.5), m.created_at
    FROM related p JOIN moments m ON m.event_id=p.id JOIN profiles prof ON prof.id=m.user_id
    LEFT JOIN moment_metadata mm ON mm.moment_id=m.id
    WHERE m.status='published' AND m.content_type IN ('photo','image')
      AND NOT missing_event_cover(coalesce(nullif(m.media_url,''),m.thumbnail_url))
    UNION ALL
    SELECT p.image_url, NULL,NULL,NULL,2,p.rank,0,0,p.starts_at FROM related p
    WHERE p.id<>target.id AND NOT missing_event_cover(p.image_url)
    UNION ALL
    SELECT pm.media_url, NULL,NULL,NULL,3,CASE WHEN pm.event_id=target.id THEN 0 ELSE 1 END,
      pm.sort_order,0,pm.created_at
    FROM promo_media pm WHERE (pm.event_id=target.id OR pm.series_id=target.series_id)
      AND pm.media_type='image' AND pm.source_moment_id IS NULL
      AND NOT missing_event_cover(pm.media_url)
    UNION ALL
    SELECT j.result_url, NULL,NULL,NULL,4,0,0,0,j.completed_at FROM image_jobs j
    WHERE j.bucket='event-media' AND j.r2_key='ai-fallback/'||coalesce(target.series_id,target.id)||'.png'
      AND j.status='done' AND j.result_url IS NOT NULL
  )
  SELECT image_url, moment_id, photographer, credit FROM assets
  ORDER BY tier,rank,selected,score DESC,stamp DESC,moment_id LIMIT 1
$$;
REVOKE ALL ON FUNCTION public.event_fallback_asset(public.events) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.event_fallback_asset(public.events) TO service_role;

CREATE OR REPLACE FUNCTION public.refresh_fallback_covers()
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp AS $$
DECLARE result jsonb;
BEGIN
  WITH resolved AS MATERIALIZED (
    SELECT e.id, e.title, e.slug, e.starts_at, e.fallback_moment_id AS previous_moment,
      c.url, c.moment_id, c.photographer_id, c.credit,
      CASE WHEN prior.id IS NOT NULL THEN (SELECT coalesce(sum(1+r.plus_ones),0)::int
        FROM rsvps r WHERE r.event_id=prior.id AND r.status='going'
        AND NOT EXISTS (SELECT 1 FROM seed_profiles sp WHERE sp.profile_id=r.user_id)) END AS went,
      CASE WHEN prior.id IS NOT NULL THEN (SELECT count(*)::int FROM moments m
        WHERE m.event_id=prior.id AND m.status='published' AND m.content_type IN ('photo','image')) END AS photos
    FROM events e LEFT JOIN LATERAL event_fallback_asset(e) c ON true
    LEFT JOIN LATERAL (
      SELECT p.id FROM events p WHERE e.starts_at>now() AND p.series_id=e.series_id
        AND p.id<>e.id AND p.starts_at<now() AND p.status='published'
        AND (p.tribe_id IS NULL OR p.tribe_visibility='public') ORDER BY p.starts_at DESC LIMIT 1
    ) prior ON true
    WHERE e.status='published' AND (e.tribe_id IS NULL OR e.tribe_visibility='public')
      AND missing_event_cover(e.image_url)
  ), changed AS (
    UPDATE events e SET fallback_image_url=r.url, fallback_moment_id=r.moment_id,
      fallback_photo_credit=r.credit, last_occurrence_went=r.went, last_occurrence_photos=r.photos
    FROM resolved r WHERE e.id=r.id AND missing_event_cover(e.image_url)
      AND (e.fallback_image_url,e.fallback_moment_id,e.fallback_photo_credit,e.last_occurrence_went,e.last_occurrence_photos)
          IS DISTINCT FROM (r.url,r.moment_id,r.credit,r.went,r.photos)
    RETURNING r.*
  )
  SELECT jsonb_build_object('ok',true,'updated',count(*),'credited',coalesce(jsonb_agg(jsonb_build_object(
    'event_id',id,'event_title',title,'event_slug',slug,'moment_id',moment_id,
    'photographer_id',photographer_id,'photographer_username',credit
  )) FILTER (WHERE starts_at>now() AND moment_id IS NOT NULL AND moment_id IS DISTINCT FROM previous_moment),'[]'::jsonb)) INTO result
  FROM changed;
  RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.refresh_fallback_covers() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refresh_fallback_covers() TO service_role;

-- An idle worker reserves one missing image only. A completed image can be
-- shared with newly materialized dates without creating another generation.
CREATE OR REPLACE FUNCTION public.prepare_automatic_event_cover()
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp AS $$
BEGIN
  IF NOT pg_try_advisory_xact_lock(hashtext('dalat:automatic-event-cover')) THEN RETURN; END IF;
  UPDATE events e SET fallback_image_url=j.result_url,fallback_moment_id=NULL,fallback_photo_credit=NULL
  FROM image_jobs j WHERE e.status='published' AND (e.tribe_id IS NULL OR e.tribe_visibility='public')
    AND missing_event_cover(e.image_url) AND j.bucket='event-media' AND j.r2_key LIKE 'ai-fallback/%'
    AND j.r2_key='ai-fallback/'||coalesce(e.series_id,e.id)||'.png' AND j.status='done'
    AND e.fallback_image_url IS DISTINCT FROM j.result_url
    AND (SELECT url FROM event_fallback_asset(e))=j.result_url;

  IF EXISTS (SELECT 1 FROM image_jobs WHERE bucket='event-media' AND r2_key LIKE 'ai-fallback/%'
    AND status IN ('pending','processing')) THEN RETURN; END IF;

  INSERT INTO image_jobs(user_id,context,prompt,width,height,bucket,r2_key)
  SELECT e.created_by,'event-cover',
    left(format('Create an original photorealistic editorial illustration evoking the activity %s. Location: %s. Public event context: %s. Focus on the activity and its setting, natural light and realistic details. No lettering, watermark, logos or poster graphics. Do not depict identifiable organizers, speakers or performers.',
      left(e.title,160),CASE WHEN e.has_private_details THEN 'Đà Lạt, Vietnam' ELSE coalesce(left(e.location_name,160),'Đà Lạt, Vietnam') END,
      CASE WHEN e.has_private_details THEN '' ELSE left(regexp_replace(coalesce(e.description,''),'<[^>]*>|https?://[^[:space:]]+',' ','g'),600) END),1500),
    1216,640,'event-media','ai-fallback/'||coalesce(e.series_id,e.id)||'.png'
  FROM events e
  WHERE e.status='published' AND (e.tribe_id IS NULL OR e.tribe_visibility='public')
    AND missing_event_cover(e.image_url)
    AND NOT EXISTS (SELECT 1 FROM image_jobs j WHERE j.bucket='event-media'
      AND j.r2_key='ai-fallback/'||coalesce(e.series_id,e.id)||'.png')
    AND NOT EXISTS (SELECT 1 FROM event_fallback_asset(e))
  ORDER BY (coalesce(e.ends_at,e.starts_at)>=now()) DESC, abs(extract(epoch FROM e.starts_at-now())), e.id
  LIMIT 1 ON CONFLICT DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.prepare_automatic_event_cover() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prepare_automatic_event_cover() TO service_role;
