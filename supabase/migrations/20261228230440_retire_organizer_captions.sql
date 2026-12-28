-- Search also indexes moments. Preserve the reviewed media and all prior text
-- privately, including translations invalidated by the caption triggers.
set local lock_timeout='5s';
create temporary table curation_media(id uuid primary key, action text) on commit drop;
insert into curation_media values
  ('0ecd2970-f34d-45c7-a25e-6906fd42a707','slide'),
  ('11697a4c-a323-4511-b049-7ba84cc4e42c','slide'),
  ('7baaba09-e9d5-4ef2-a075-8e1addcffb1b','slide'),
  ('d922a3c3-453b-4594-954f-d64802354877','slide'),
  ('6a31c304-846f-4e3a-8d48-16af635fbbc9','gathering'),
  ('e333e95a-72b0-4d36-9dcd-0d7edab8c71a','portrait');

delete from curation_media c where not exists (
  select 1 from public.moments m join public.moment_metadata d on m.id=d.moment_id
  where m.id=c.id and m.status='published' and m.content_type='photo'
    and case when action='portrait' then m.text_content ~* '^[^·]+ · life in dalat · founder ⭐$'
      else d.scene_description ~* 'life[: ]in dalat' end
  for update of m,d
);
insert into curation_private.originals(entity,id,before_row)
  select 'moments',m.id,to_jsonb(m) from public.moments m join curation_media c using(id)
  union all select 'moment_metadata',moment_id,to_jsonb(d)
    from public.moment_metadata d join curation_media c on c.id=d.moment_id
  union all select 'caption_translations',t.id,to_jsonb(t)
    from public.content_translations t join curation_media c on c.id=t.content_id
    where t.content_type='moment';

-- Two distinct images, each uploaded twice. Unlist the photos with a prominent
-- logo. No media object or parent event is removed.
update public.moments m set status='draft'
  from curation_media c where c.id=m.id and c.action='slide';
update public.moments m set text_content=trim(split_part(text_content,'·',1))
  from curation_media c where c.id=m.id and c.action='portrait';

-- Replace incorrect machine captions with concise descriptions of the photos.
update public.moment_metadata d set
  ai_title=case c.action when 'portrait' then 'Two attendees at Demo Day'
    when 'gathering' then 'Cooking together at Tết' else 'Market opportunity presentation' end,
  ai_description=case c.action when 'portrait' then 'Two attendees pose by a window at Demo Day.'
    when 'gathering' then 'A person in a conical hat stands over a steaming pot.'
    else 'A presentation screen shows a slide titled “The Market Opportunity”.' end,
  scene_description=case c.action when 'portrait' then 'Two people stand together in a bright room with large windows.'
    when 'gathering' then 'Steam rises from a large pot during an evening gathering outdoors.'
    else 'A slide on market opportunities is visible on a screen at Demo Day.' end,
  ai_tags=case c.action when 'portrait' then array['Demo Day','portrait']
    when 'gathering' then array['Tết','cooking'] else array['presentation','Demo Day'] end,
  detected_objects=case c.action when 'portrait' then array['windows']
    when 'gathering' then array['pot','conical hat'] else array['screen'] end
  from curation_media c where c.id=d.moment_id;

update curation_private.originals b set after_row=to_jsonb(m)
  from public.moments m where b.entity='moments' and m.id=b.id;
update curation_private.originals b set after_row=to_jsonb(d)
  from public.moment_metadata d where b.entity='moment_metadata' and d.moment_id=b.id;
update curation_private.originals b set after_row=to_jsonb(t)
  from public.content_translations t where b.entity='caption_translations' and t.id=b.id;

-- Recognize the punctuated logo spelling on new imports as well.
create or replace function curation_private.retired(s text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(s ~* '(^|[^[:alnum:]])(life[[:space:]:_.-]*in[[:space:]:_.-]*[dđ][aà][[:space:]:_.-]*l[aạ]t|lid)($|[^[:alnum:]])',false)
$$;
