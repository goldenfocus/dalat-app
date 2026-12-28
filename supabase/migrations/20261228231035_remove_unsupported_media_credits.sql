-- A generic source label is not evidence of who supplied an image. An absent
-- alt falls back to the translated event title. Preserve AI disclosures.
set local lock_timeout='5s';
create function curation_private.unverified_image_credit(platform text, alt text)
returns boolean language sql immutable set search_path='' as $$
  select platform in ('scout','whatsapp') and alt in (
    'Event image from the organizer or venue source.',
    'Event flyer shared by the organizer in the WhatsApp group.',
    'Photo of people shared in a WhatsApp group, not an event flyer.')
$$;
create function curation_private.clean_import_image() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if curation_private.unverified_image_credit(new.source_platform,new.image_alt) then
    new.image_alt:=null;
  end if;
  if curation_private.discovered(new.source_platform) and
      concat_ws(' ',new.title,new.description,new.image_alt) ~* 'chat[.]whatsapp[.]com/' then
    raise exception 'Private invitation requires review' using errcode='23514';
  end if;
  return new;
end $$;
revoke all on function curation_private.unverified_image_credit(text,text), curation_private.clean_import_image() from public,anon,authenticated;
create trigger clean_import_image before insert or update of title,description,image_alt,source_platform on public.events
  for each row execute function curation_private.clean_import_image();

-- Retire branded flyers. Use the event's own public gallery via the normal
-- visibility-checked cover resolver, or the standard title card if none exists.
create temporary table retired_covers(event_id uuid primary key, filename text, replacement uuid) on commit drop;
insert into retired_covers values
  ('7296e679-44e9-430d-a5fe-eb9c0c363f3a','1769204966130.jpeg','4e802b4c-e334-488d-8851-8d62a3e24d1b'),
  ('78545fa3-b350-45bc-bcea-360eb487ce22','1792057541714.jpg',null),
  ('fb66abf8-8c31-45c2-b2d7-7c3ac683b268','1770695930978.jpg','e4f002a4-e94a-4ead-9d21-2b7513d2d31f');
delete from retired_covers c where not exists (
  select 1 from public.events e where e.id=c.event_id and e.image_url like '%/'||c.filename
    and e.status='published' for update);
update retired_covers c set replacement=null where not exists (
  select 1 from public.moments m where m.id=c.replacement and m.event_id=c.event_id
    and m.status='published' and m.content_type='photo' and m.media_url is not null);

insert into curation_private.originals(entity,id,before_row)
  select 'media_events',e.id,to_jsonb(e) from public.events e
  where curation_private.unverified_image_credit(e.source_platform,e.image_alt)
    or e.id in (select event_id from retired_covers)
  for update;
insert into curation_private.originals(entity,id,before_row)
  select 'media_recaps',b.id,to_jsonb(b) from public.blog_posts b join retired_covers c on b.event_id=c.event_id
  where b.cover_image_url like '%/'||c.filename and b.status='draft'
  union all select 'media_translations',t.id,to_jsonb(t) from public.content_translations t
    where t.content_type='event' and t.content_id in (select id from curation_private.originals where entity='media_events');
update public.blog_posts b set cover_image_url=null
  where b.id in (select id from curation_private.originals where entity='media_recaps');
update public.events e set image_url=null,cover_moment_id=c.replacement,image_alt=null,
  external_chat_url=case when e.external_chat_url ~* '^https?://chat[.]whatsapp[.]com/' then null else e.external_chat_url end,
  description=regexp_replace(e.description,'To join the Whatsapp group:[[:space:]]*https?://chat[.]whatsapp[.]com/[^[:space:]]+[[:space:]]*','','i')
  from retired_covers c where e.id=c.event_id;
update public.events set image_alt=null where curation_private.unverified_image_credit(source_platform,image_alt);

-- Invalidation is per record. Keep every unrelated localized field exactly as
-- reviewed. Do not bring back the discarded credit or mark human edits reviewed.
insert into public.content_translations
  select (jsonb_populate_record(null::public.content_translations,b.before_row)).*
  from curation_private.originals b
  where b.entity='media_translations' and b.before_row->>'field_name'<>'image_alt'
    and not (b.before_row->>'field_name'='description' and exists (
      select 1 from curation_private.originals orig join public.events e on orig.id=e.id
      where orig.entity='media_events' and orig.id=(b.before_row->>'content_id')::uuid
        and e.description is distinct from orig.before_row->>'description'))
  on conflict (id) do update set is_stale=excluded.is_stale
  where content_translations.is_stale is distinct from excluded.is_stale;
update curation_private.originals b set after_row=to_jsonb(e)
  from public.events e where b.entity='media_events' and b.id=e.id;
update curation_private.originals b set after_row=to_jsonb(p)
  from public.blog_posts p where b.entity='media_recaps' and b.id=p.id;
update curation_private.originals b set after_row=to_jsonb(t)
  from public.content_translations t where b.entity='media_translations' and b.id=t.id;
