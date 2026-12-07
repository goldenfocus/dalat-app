BEGIN;
DO $test$
DECLARE
  creator uuid; series_id uuid; first_id uuid; next_id uuid; job_key text; result text; related_photo uuid;
  fixture_slug text := 'automatic-cover-test-' || gen_random_uuid();
BEGIN
  SELECT created_by INTO STRICT creator FROM public.events WHERE status='published' LIMIT 1;
  INSERT INTO public.event_series(slug,title,rrule,first_occurrence,starts_at_time,created_by)
  VALUES(fixture_slug,'Automatic cover test','FREQ=WEEKLY;BYDAY=TU',current_date,time '08:30',creator) RETURNING id INTO series_id;
  INSERT INTO public.events(slug,title,status,starts_at,created_by,series_id,series_instance_date)
  VALUES(fixture_slug||'-1','Automatic cover test','published',now()+interval '1 second',creator,series_id,current_date) RETURNING id INTO first_id;
  INSERT INTO public.events(slug,title,status,starts_at,created_by,series_id,series_instance_date)
  VALUES(fixture_slug||'-2','Automatic cover test','published',now()+interval '1 week',creator,series_id,current_date+7) RETURNING id INTO next_id;
  job_key := 'ai-fallback/'||series_id||'.png';
  PERFORM public.prepare_automatic_event_cover();
  PERFORM public.prepare_automatic_event_cover();
  IF (SELECT count(*) FROM public.image_jobs WHERE r2_key=job_key)<>1 THEN RAISE EXCEPTION 'Expected exactly one job for two occurrences'; END IF;
  result := 'https://cdn.dalat.app/event-media/'||job_key;
  UPDATE public.image_jobs SET status='done',result_url=result,completed_at=now() WHERE r2_key=job_key;
  UPDATE public.events SET image_url='https://example.org/organizer.png' WHERE id=next_id;
  PERFORM public.prepare_automatic_event_cover();
  IF NOT EXISTS (SELECT 1 FROM public.events WHERE id=first_id AND fallback_image_url=result AND image_url IS NULL) OR
     NOT EXISTS (SELECT 1 FROM public.events WHERE id=next_id AND image_url='https://example.org/organizer.png' AND fallback_image_url IS NULL) THEN
    RAISE EXCEPTION 'An owner edit or generated fallback did not survive'; END IF;
  INSERT INTO public.moments(event_id,user_id,content_type,status,media_url) VALUES(first_id,creator,'photo','published','https://example.org/moment.jpg') RETURNING id INTO related_photo;
  PERFORM public.refresh_fallback_covers();
  IF NOT EXISTS (SELECT 1 FROM public.events WHERE id=first_id AND fallback_moment_id=related_photo AND fallback_image_url='https://example.org/moment.jpg') THEN
    RAISE EXCEPTION 'A published moment did not supersede the illustration'; END IF;
  UPDATE public.event_series SET image_url='https://example.org/series.png' WHERE id=series_id;
  PERFORM public.refresh_fallback_covers();
  IF NOT EXISTS (SELECT 1 FROM public.events WHERE id=first_id AND fallback_image_url='https://example.org/series.png' AND fallback_moment_id IS NULL AND fallback_photo_credit IS NULL) THEN
    RAISE EXCEPTION 'Owner series image did not supersede the automatic cover'; END IF;
END $test$;
ROLLBACK;
