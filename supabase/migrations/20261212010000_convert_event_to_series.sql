-- Keep the original event, its permalink, and all event-keyed participation.
-- Serialize double submissions; the template, anchor and dates commit together.
CREATE FUNCTION public.convert_event_to_series(
  p_event_id uuid, p_changes jsonb, p_rrule text, p_until date,
  p_count integer, p_dates date[]
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  original public.events%ROWTYPE;
  edited public.events%ROWTYPE;
  template public.event_series%ROWTYPE;
  local_start timestamp;
  duration integer;
  created_ids uuid[];
BEGIN
  SELECT * INTO original FROM public.events WHERE id = p_event_id FOR UPDATE;
  IF NOT FOUND OR auth.uid() IS NULL OR
     public.can_edit_event(original.id) IS NOT TRUE THEN
    RAISE EXCEPTION 'Not authorized to make this event recurring' USING ERRCODE = '42501';
  END IF;
  IF original.series_id IS NOT NULL THEN
    SELECT * INTO STRICT template FROM public.event_series WHERE id = original.series_id;
    IF template.rrule IS DISTINCT FROM p_rrule OR
       template.rrule_count IS DISTINCT FROM p_count OR
       (template.rrule_until AT TIME ZONE 'Asia/Ho_Chi_Minh')::date IS DISTINCT FROM p_until THEN
      RAISE EXCEPTION 'This event already has a different recurrence';
    END IF;
    RETURN jsonb_build_object('slug', template.slug, 'event_slug', original.slug, 'event_ids', '[]'::jsonb);
  END IF;
  IF original.status IS DISTINCT FROM 'published' OR original.has_private_details OR
     original.source_platform = 'activity-graph' OR original.activity_admin_suppressed_at IS NOT NULL OR
     original.public_access = 'restricted' OR
     (original.tribe_id IS NOT NULL AND original.tribe_visibility IS DISTINCT FROM 'public') THEN
    RAISE EXCEPTION 'This event cannot be converted into a public recurring schedule';
  END IF;
  IF jsonb_typeof(p_changes) IS DISTINCT FROM 'object' OR p_rrule IS NULL OR
     p_rrule !~ '^FREQ=(DAILY|WEEKLY|MONTHLY|YEARLY)(;INTERVAL=[1-9][0-9]?)?(;BYDAY=(-1|[1-5])?(MO|TU|WE|TH|FR|SA|SU)(,(MO|TU|WE|TH|FR|SA|SU))*|;BYMONTHDAY=([1-9]|[12][0-9]|3[01]))?(;COUNT=[1-9][0-9]{0,2})?$' OR
     length(p_rrule) > 180 OR p_count NOT BETWEEN 1 AND 999 OR
     substring(p_rrule FROM ';COUNT=([0-9]+)$')::integer IS DISTINCT FROM p_count OR
     (p_count IS NOT NULL AND p_until IS NOT NULL) OR
     p_dates IS NULL OR cardinality(p_dates) > 200 OR cardinality(p_dates) >= p_count THEN
    RAISE EXCEPTION 'Invalid recurrence';
  END IF;

  -- Assign only fields editable in the ordinary event form. Ownership, publication
  -- state, tribe visibility and source provenance come from the locked source.
  edited := jsonb_populate_record(original, p_changes);
  -- Venue editors may only create a series inside their existing venue scope.
  IF original.created_by IS DISTINCT FROM auth.uid() AND public.is_admin() IS NOT TRUE
     AND (original.tribe_id IS NOT NULL OR edited.venue_id IS DISTINCT FROM original.venue_id) THEN
    RAISE EXCEPTION 'Venue editor cannot move this event into a different scope' USING ERRCODE = '42501';
  END IF;
  local_start := edited.starts_at AT TIME ZONE 'Asia/Ho_Chi_Minh';
  duration := greatest(1, coalesce(round(extract(epoch FROM (original.ends_at - original.starts_at)) / 60)::integer, 120));
  IF local_start IS NULL OR NOT isfinite(local_start) OR NOT isfinite(p_until) OR
     p_until < local_start::date OR EXISTS (
    SELECT 1 FROM unnest(p_dates) d WHERE d IS NULL OR d <= local_start::date OR
      d > greatest(local_start::date, (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date) + 190
      OR d > p_until
  ) THEN RAISE EXCEPTION 'Invalid occurrence dates'; END IF;

  INSERT INTO public.event_series (
    slug, title, description, image_url, location_name, address, google_maps_url,
    latitude, longitude, external_chat_url, additional_links, contact_link_names, contact_link_images,
    is_online, online_link, title_position, image_fit, focal_point, timezone, capacity,
    price_type, ticket_tiers, tribe_id, organizer_id, venue_id, created_by, instances_generated_until,
    rrule, starts_at_time, duration_minutes, first_occurrence, rrule_until, rrule_count
  ) VALUES (
    left(edited.slug, 45) || '-' || left(replace(gen_random_uuid()::text, '-', ''), 12),
    edited.title, edited.description, edited.image_url, edited.location_name, edited.address, edited.google_maps_url,
    edited.latitude, edited.longitude, edited.external_chat_url, edited.additional_links, edited.contact_link_names, edited.contact_link_images,
    edited.is_online, edited.online_link, edited.title_position, edited.image_fit, edited.focal_point,
    'Asia/Ho_Chi_Minh', edited.capacity, edited.price_type, edited.ticket_tiers,
    original.tribe_id, edited.organizer_id, edited.venue_id, original.created_by,
    (greatest(local_start::date, (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date) + interval '6 months') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    p_rrule, local_start::time, duration, local_start::date,
    (p_until + time '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh', p_count
  ) RETURNING * INTO template;

  UPDATE public.events SET title = edited.title, description = edited.description,
    slug = edited.slug, previous_slugs = edited.previous_slugs,
    image_url = edited.image_url, image_alt = edited.image_alt, image_description = edited.image_description,
    image_keywords = edited.image_keywords, image_colors = edited.image_colors, cover_moment_id = edited.cover_moment_id,
    starts_at = edited.starts_at, ends_at = original.ends_at + (edited.starts_at - original.starts_at),
    location_name = edited.location_name, address = edited.address, google_maps_url = edited.google_maps_url,
    latitude = edited.latitude, longitude = edited.longitude, external_chat_url = edited.external_chat_url,
    additional_links = edited.additional_links, contact_link_names = edited.contact_link_names, contact_link_images = edited.contact_link_images,
    is_online = edited.is_online, online_link = edited.online_link, title_position = edited.title_position,
    image_fit = edited.image_fit, focal_point = edited.focal_point, capacity = edited.capacity,
    price_type = edited.price_type, ticket_tiers = edited.ticket_tiers, organizer_id = edited.organizer_id,
    venue_id = edited.venue_id, ai_tags = edited.ai_tags, source_locale = edited.source_locale,
    sponsor_tier = CASE WHEN public.is_admin() THEN edited.sponsor_tier ELSE original.sponsor_tier END,
    series_instance_date = local_start::date, series_id = template.id
  WHERE id = original.id;

  WITH inserted AS (
    INSERT INTO public.events (
      series_id, series_instance_date, slug, title, description, image_url, location_name, address, google_maps_url,
      latitude, longitude, external_chat_url, additional_links, contact_link_names, contact_link_images,
      is_online, online_link, title_position, image_fit, focal_point, timezone, capacity,
      price_type, ticket_tiers, tribe_id, tribe_visibility, organizer_id, venue_id, created_by,
      starts_at, ends_at, status, source_locale, source_metadata, ai_tags
    ) SELECT template.id, d, template.slug || '-' || to_char(d, 'YYYYMMDD'),
      template.title, template.description, template.image_url, template.location_name, template.address, template.google_maps_url,
      template.latitude, template.longitude, template.external_chat_url, template.additional_links, template.contact_link_names, template.contact_link_images,
      template.is_online, template.online_link, template.title_position, template.image_fit, template.focal_point, template.timezone, template.capacity,
      template.price_type, template.ticket_tiers, original.tribe_id, original.tribe_visibility, template.organizer_id, template.venue_id, original.created_by,
      (d + local_start::time) AT TIME ZONE template.timezone,
      ((d + local_start::time) AT TIME ZONE template.timezone) + make_interval(mins => duration),
      original.status, edited.source_locale, jsonb_build_object('translation_needed_at', now()), edited.ai_tags
    FROM (SELECT DISTINCT unnest(p_dates) AS d) dates
    RETURNING id
  ) SELECT coalesce(array_agg(id), ARRAY[]::uuid[]) INTO created_ids FROM inserted;
  RETURN jsonb_build_object('slug', template.slug, 'event_slug', edited.slug, 'event_ids', created_ids);
END;
$$;
REVOKE ALL ON FUNCTION public.convert_event_to_series(uuid,jsonb,text,date,integer,date[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.convert_event_to_series(uuid,jsonb,text,date,integer,date[]) TO authenticated;
