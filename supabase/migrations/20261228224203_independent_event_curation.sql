-- One public attribution decision, private evidence. No new auth identities.
set local lock_timeout = '5s';
create schema if not exists curation_private;
revoke all on schema curation_private from public, anon, authenticated;

create function curation_private.retired(s text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(s ~* '(^|[^[:alnum:]])(life[[:space:]_.-]*in[[:space:]_.-]*[dđ][aà][[:space:]_.-]*l[aạ]t|lid)($|[^[:alnum:]])',false)
$$;

create function curation_private.discovered(platform text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(platform,'') not in ('','manual','manual-editorial','user-submitted')
$$;

create table public.event_discovery (
  event_id uuid primary key references public.events(id) on delete cascade deferrable initially deferred,
  source_platform text not null,
  source_ref text,
  import_account uuid,
  metadata jsonb not null default '{}',
  attribution_basis text not null,
  confidence text not null check (confidence in ('confirmed','unknown')),
  reviewed_at timestamptz
);
create index event_discovery_source on public.event_discovery using hash (source_ref);
alter table public.event_discovery enable row level security;
revoke all on public.event_discovery from public, anon, authenticated;
grant select on public.event_discovery to service_role;

create table public.event_listing_requests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('claim','correct','remove')),
  details text not null check (char_length(trim(details)) between 10 and 1200),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  check (reviewed_by is distinct from requester_id)
);
create unique index event_listing_pending on public.event_listing_requests(event_id, requester_id, kind) where status='pending';
alter table public.event_listing_requests enable row level security;
revoke all on public.event_listing_requests from public, anon, authenticated;
grant select, insert, update on public.event_listing_requests to service_role;
grant select on public.event_listing_requests to authenticated;
create policy listing_request_read on public.event_listing_requests for select to authenticated
  using (requester_id=(select auth.uid()) or (select public.is_admin()));

-- created_by is the listing manager. event_creator_id is an explicitly confirmed creator.
-- Do not add a second PostgREST relationship between events and profiles.
alter table public.events
  add column event_creator_id uuid,
  add column curator_id text check (curator_id='dalat-app-ai'),
  add column attribution_kind text not null default 'native'
    check (attribution_kind in ('native','organizer','creator','venue','curator')),
  add constraint event_attribution_consistent check (
    (attribution_kind='curator') = (curator_id is not null)
    and (attribution_kind in ('native','organizer') or organizer_id is null)
    and (attribution_kind <> 'creator' or event_creator_id is not null)
    and (attribution_kind <> 'venue' or venue_id is not null)
  );
alter table public.event_series add column attribution_kind text not null default 'native'
  check (attribution_kind in ('native','organizer','venue','curator'));

-- Snapshot exactly what can change, including translations invalidated by updates.
-- Stored off the Data API in addition to the operator's pre-migration export.
create table curation_private.originals (
  entity text, id uuid, before_row jsonb not null, after_row jsonb, primary key(entity,id)
);
revoke all on curation_private.originals from public, anon, authenticated, service_role;
insert into curation_private.originals(entity,id,before_row)
  select 'events',id,to_jsonb(e) from public.events e
   where curation_private.discovered(source_platform) or curation_private.retired(title)
      or curation_private.retired(description) or organizer_id in
      (select id from public.organizers where curation_private.retired(name) or curation_private.retired(slug))
  union all select 'event_series',id,to_jsonb(s) from public.event_series s where curation_private.discovered(source_platform)
  union all select 'organizers',id,to_jsonb(o) from public.organizers o where curation_private.retired(name) or curation_private.retired(slug)
  union all select 'profiles',id,to_jsonb(p) from public.profiles p where is_ghost and curation_private.retired(username)
  union all select 'blog_posts',id,to_jsonb(b) from public.blog_posts b where slug='recap-life-in-dalat-coffee-meet-up-w8ku';

insert into curation_private.originals(entity,id,before_row)
  select 'content_translations',t.id,to_jsonb(t) from public.content_translations t
  where (t.content_id in (select id from curation_private.originals) and t.content_type in ('event','organizer','profile','blog'))
     or (t.content_type in ('moment','event','blog') and t.translated_text ~ '(^|[^[:alnum:]])(Life in (Đà Lạt|Dalat|Da Lat)|LiD)($|[^[:alnum:]])');

create function curation_private.guard_identity() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if curation_private.retired(new.slug) or curation_private.retired(new.name)
     or curation_private.retired(new.description) or curation_private.retired(new.logo_url)
     or lower(trim(new.name)) in ('dalat.app ai','dalat.app ai ✨') then
    raise exception 'Reserved identity' using errcode='23514';
  end if;
  return new;
end $$;

-- Resolve only approved evidence from the exact candidate, never source.organizer_id.
create function curation_private.host_evidence(meta jsonb, venue uuid, org uuid)
returns text language sql stable set search_path = '' as $$
 select case
   when o.id is not null and lower(trim(c.organizer_name))=lower(trim(o.name))
     and (o.is_verified or (s.venue_id=venue and s.access_basis='first_party_page'
       and s.source_kind='first_party_venue' and c.organizer_url is not null))
     then 'organizer'
   when s.venue_id=venue and s.access_basis='first_party_page' and s.source_kind='first_party_venue'
     and lower(trim(c.organizer_name))=lower(trim(v.name)) then 'venue'
   end
 from public.activity_candidates c join public.activity_sources s on s.id=c.source_id
 left join public.venues v on v.id=venue
 left join public.organizers o on o.id=org and o.archived_at is null
   and not curation_private.retired(o.name) and not curation_private.retired(o.slug)
 where c.id::text=meta->>'activity_candidate_id' and s.id::text=meta->>'activity_source_id'
   and s.policy_status='approved'
$$;

create function curation_private.series_host() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if exists(select 1 from public.organizers o where o.id=new.organizer_id and
    (o.archived_at is not null or curation_private.retired(o.name))) then new.organizer_id:=null; end if;
  if curation_private.discovered(new.source_platform) then
    if curation_private.retired(new.title) or curation_private.retired(new.description) then
      raise exception 'Reserved attribution' using errcode='23514';
    end if;
    new.attribution_kind:=coalesce(curation_private.host_evidence(new.source_metadata,new.venue_id,new.organizer_id),'curator');
    if new.attribution_kind <> 'organizer' then new.organizer_id:=null; end if;
  else new.attribution_kind:='native';
  end if;
  return new;
end $$;

-- Serialize identical occurrences, including simultaneous submissions from different lanes.
-- Never collapse pre-existing records, or two dates on one programme page.
create function curation_private.occurrence_key(title text, place text, start_time timestamptz)
returns text language sql immutable set search_path='' as $$
  select regexp_replace(lower(title),'[^[:alnum:]]','','g') || '|' ||
    regexp_replace(lower(coalesce(place,'')),'[^[:alnum:]]','','g') || '|' ||
    (start_time at time zone 'UTC')::text
$$;
create function curation_private.event_host() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  meta jsonb := coalesce(new.source_metadata,'{}');
  ref text := coalesce(meta->>'source_url',new.external_chat_url);
  basis text;
  key text;
  backfill boolean := tg_op='UPDATE' and old.attribution_kind='native' and
    exists(select 1 from curation_private.originals where entity='events' and id=new.id and after_row is null);
  trusted boolean := current_setting('role',true)='service_role' or
    (current_setting('role',true) in ('none','postgres') and session_user in ('postgres','supabase_admin'));
begin
  if tg_op='UPDATE' and old.attribution_kind<>'native' then
    new.source_platform:=old.source_platform;
    if old.attribution_kind='creator' then new.created_by:=old.created_by; end if;
  end if;
  if exists(select 1 from public.organizers o where o.id=new.organizer_id and
    (o.archived_at is not null or curation_private.retired(o.name) or curation_private.retired(o.slug))) then
    new.organizer_id:=null;
  end if;
  new.curator_id:=null;
  new.event_creator_id:=null;
  if not curation_private.discovered(new.source_platform) then
    new.attribution_kind:='native';
    return new;
  end if;
  if tg_op='UPDATE' and old.attribution_kind<>'native' and
      exists(select 1 from public.event_listing_requests where event_id=new.id and status='approved' and kind='remove') then
    new.status:='draft';
    meta:=meta || '{"needs_review":false,"removal_approved":true}'::jsonb;
  end if;
  if tg_op='INSERT' and new.series_id is not null and new.series_instance_date is not null then
    -- BEFORE triggers run even on INSERT ... ON CONFLICT DO NOTHING.
    perform pg_advisory_xact_lock(hashtextextended(new.series_id::text||new.series_instance_date::text,0));
    if exists(select 1 from public.events where series_id=new.series_id and series_instance_date=new.series_instance_date)
      then return null; end if;
  end if;
  if tg_op='INSERT' and new.source_platform in ('scout','whatsapp') and ref is not null then
    perform pg_advisory_xact_lock(hashtextextended(ref,1));
    if exists(select 1 from public.event_discovery d where d.source_ref=ref and d.event_id<>new.id) then
      raise exception 'Duplicate discovery' using errcode='23505';
    end if;
  end if;
  if tg_op='INSERT' and new.series_id is null then
    key:=curation_private.occurrence_key(new.title,new.location_name,new.starts_at);
    perform pg_advisory_xact_lock(hashtextextended(key,0));
    if exists(select 1 from public.events e where e.id<>new.id and e.starts_at=new.starts_at
        and curation_private.occurrence_key(e.title,e.location_name,e.starts_at)=key) then
      raise exception 'Duplicate occurrence' using errcode='23505';
    end if;
  end if;
  if new.status='published' and (tg_op='INSERT' or (tg_op='UPDATE' and old.status is distinct from new.status)) then
    meta:=jsonb_set(meta,'{translation_needed_at}',to_jsonb(now()));
  end if;
  if new.source_platform='whatsapp' then
    new.external_chat_url:=null;
    new.description:=nullif(btrim(regexp_replace(new.description,
      '(^|[[:space:]]+)Shared in the "[^"]+" WhatsApp group of the Life in Đà Lạt community[.]?[[:space:]]*$','','i')),'');
    select coalesce(jsonb_object_agg(k,v),'{}') into new.source_metadata
      from jsonb_each(meta) m(k,v) where k in
      ('time_precision','schedule_policy','needs_review','translation_needed_at','ingest_lane','visual_provenance','hero_present','review_result','removal_approved');
  else
    new.source_metadata:=meta-array['sender','group_jid','group_name','message_id','merged_message_ids',
      'readable_text','owner_assignment','source_text_evidence','poster_text_evidence','organizer_name','attribution_evidence'];
  end if;
  if not backfill and (curation_private.retired(new.title) or curation_private.retired(new.description)
    or curation_private.retired(new.slug) or curation_private.retired(new.image_alt)
    or (new.source_platform='whatsapp' and concat_ws(' ',new.title,new.description,new.image_alt) ~* '(@g[.]us|@lid|chat[.]whatsapp[.]com/|whatsapp:[0-9])')
    or new.external_chat_url ~* '^(whatsapp:|https?://chat[.]whatsapp[.]com/)') then
    raise exception 'Private source or retired attribution requires review' using errcode='23514';
  end if;
  if tg_op='UPDATE' and not backfill then
    if not trusted or old.attribution_kind='creator' then new.organizer_id:=old.organizer_id; end if;
    if old.attribution_kind='venue' and old.venue_id=new.venue_id and not trusted then
      basis:='confirmed_venue';
    elsif old.attribution_kind='creator' then
      new.event_creator_id:=old.event_creator_id;
      basis:='confirmed_creator';
    elsif old.attribution_kind='organizer' and old.organizer_id=new.organizer_id and
      (new.source_platform<>'activity-graph' or not trusted) then
      basis:='confirmed_organizer';
    else basis:=null;
    end if;
  end if;
  if trusted and exists (select 1 from public.event_listing_requests r where r.event_id=new.id
       and r.kind='claim' and r.status='approved' and r.requester_id=new.created_by) then
    new.event_creator_id:=new.created_by;
    basis:='confirmed_creator';
  elsif backfill and meta ? 'owner_assignment' and exists
    (select 1 from public.organizers o where o.id=new.organizer_id and o.owner_id=new.created_by) then
    basis:='confirmed_organizer';
  elsif new.source_platform='activity-graph' and (trusted or backfill) and new.event_creator_id is null then
    basis:=case curation_private.host_evidence(meta,new.venue_id,new.organizer_id)
      when 'organizer' then 'confirmed_organizer' when 'venue' then 'confirmed_venue' end;
  elsif not backfill and trusted and new.source_platform<>'whatsapp' and exists (
    select 1 from public.organizers o where o.id=new.organizer_id and o.is_verified
      and o.archived_at is null and o.name=meta->>'organizer_name') then
    basis:='confirmed_organizer';
  end if;
  -- A confirmed creator must be an explicitly linked public account, not the
  -- import operator, a message sender, a group or an unverified text name.
  if basis is distinct from 'confirmed_organizer' and trusted and new.event_creator_id is null
     and meta->'attribution_evidence'->>'creator_confirmed'='true'
     and exists (select 1 from public.profiles p where p.id=new.created_by
       and p.id::text=meta->'attribution_evidence'->>'creator_profile_id'
       and not p.is_private and not p.is_ghost and p.username is not null and p.display_name is not null) then
    new.event_creator_id:=new.created_by;
    basis:='confirmed_creator';
  end if;
  if basis='confirmed_organizer' and new.organizer_id is not null then
    new.attribution_kind:='organizer';
  else
    new.organizer_id:=null;
    if new.event_creator_id is not null then new.attribution_kind:='creator';
    elsif basis='confirmed_venue' and new.venue_id is not null and not coalesce(new.has_private_details,false) then
      new.attribution_kind:='venue';
    else
      basis:='unknown'; new.attribution_kind:='curator'; new.curator_id:='dalat-app-ai';
    end if;
  end if;
  insert into public.event_discovery(event_id,source_platform,source_ref,import_account,metadata,attribution_basis,confidence)
    values(new.id,new.source_platform,ref,new.created_by,meta,basis,case when basis='unknown' then 'unknown' else 'confirmed' end)
    on conflict(event_id) do update set
      metadata=case when trusted then public.event_discovery.metadata || excluded.metadata else public.event_discovery.metadata end,
      source_ref=coalesce(public.event_discovery.source_ref,excluded.source_ref),
      attribution_basis=excluded.attribution_basis,confidence=excluded.confidence;
  return new;
end $$;

revoke all on all functions in schema curation_private from public, anon, authenticated;
create trigger independent_event_host before insert or update on public.events
  for each row execute function curation_private.event_host();
create trigger independent_series_host before insert or update on public.event_series
  for each row execute function curation_private.series_host();

-- Remove only known promotion, preserving the original text in the private snapshot.
update public.events e set
  title=case when slug='life-in-dalat-coffee-meet-up-w8ku' then 'Da Lat Coffee Meetup' else title end,
  slug=case when slug='life-in-dalat-coffee-meet-up-w8ku' then 'da-lat-coffee-meetup-w8ku' else slug end,
  description=replace(replace(replace(replace(replace(replace(description,
    'Hosted by Life in Dalat community | Kimiya Mag | Founders 1st','Hosted by Kimiya Mag | Founders 1st'),
    'Vietnamese members in Life in Đà Lạt','Vietnamese members'),
    'A special discount for all Life in Da Lat members',''),
    'Life in Da Lat Coffee Meetup','Da Lat Coffee Meetup'),
    ' (20% off for LiD members)',''),
    ' (giảm 20% cho thành viên LiD)','')
  where exists(select 1 from curation_private.originals b where b.entity='events' and b.id=e.id);
update public.event_series s set organizer_id=organizer_id where curation_private.discovered(source_platform);

-- Keep historical foreign keys valid, but retire both public slugs and the synthetic account.
update public.organizers o set archived_at=now(), name='Archived listing',slug='archived-'||id,
  description=null,logo_url=null,website_url=null,facebook_url=null,instagram_url=null,zalo_url=null
  where exists(select 1 from curation_private.originals b where b.entity='organizers' and b.id=o.id);
update public.profiles p set username='archived_'||left(replace(id::text,'-',''),10),
  display_name='Archived listing',bio=null,avatar_url=null,discoverable=false,is_private=true
  where is_ghost and exists(select 1 from curation_private.originals b where b.entity='profiles' and b.id=p.id);
update public.blog_posts set title='Da Lat Coffee Meetup — Event Recap',
  slug='recap-da-lat-coffee-meetup-w8ku',suggested_cta_url='/events/da-lat-coffee-meetup-w8ku/moments'
  where slug='recap-life-in-dalat-coffee-meet-up-w8ku';
create trigger guard_reserved_organizer before insert or update of slug,name,description,logo_url on public.organizers
  for each row execute function curation_private.guard_identity();

-- Retain independently reviewed translations of unaffected fields. Strip a final
-- standalone credit in any locale. Substantive edits require a fresh translation.
do $$
declare
  t public.content_translations%rowtype;
  e public.events%rowtype;
  saved jsonb;
  clean text;
begin
  for t in select (jsonb_populate_record(null::public.content_translations,b.before_row)).*
    from curation_private.originals b where entity='content_translations'
      and before_row->>'content_type'='event' and before_row->>'translation_status'='auto'
      and not exists(select 1 from public.content_translations c where c.id=b.id)
  loop
    select * into e from public.events where id=t.content_id;
    select before_row into saved from curation_private.originals where entity='events' and id=t.content_id;
    if saved is null then continue; end if;
    if saved->>t.field_name is distinct from to_jsonb(e)->>t.field_name then
      if t.field_name<>'description' or e.source_platform<>'whatsapp' or e.description is null
        or e.description is distinct from nullif(btrim(regexp_replace(saved->>'description',
        '(^|[[:space:]]+)Shared in the "[^"]+" WhatsApp group of the Life in Đà Lạt community[.]?[[:space:]]*$','','i')),'')
        then continue; end if;
      clean:=btrim(regexp_replace(t.translated_text,E'\n+[^\n]*WhatsApp[^\n]*$','','i'));
      if clean='' or clean=t.translated_text or curation_private.retired(clean) then continue; end if;
      t.translated_text:=clean;
    end if;
    t.source_updated_at:=e.updated_at;
    insert into public.content_translations select t.* on conflict do nothing;
  end loop;
end $$;
-- Restrict cleanup of machine summaries to the brand, not e.g. "nightlife in Dalat".
update public.content_translations
  set translated_text=btrim(regexp_replace(translated_text,'\mLife in (Đà Lạt|Dalat|Da Lat)\M[[:space:]]*[-–—]?[[:space:]]*','','g'))
  where content_type='moment' and field_name='ai_title' and translation_status='auto'
    and translated_text ~ '\mLife in (Đà Lạt|Dalat|Da Lat)\M'
    and content_id in (select m.id from public.moments m join public.events e on m.event_id=e.id
      where e.slug='dalat-hackathon-2026-demo-day');
update public.content_translations set is_stale=true where
  (content_type='organizer' and content_id in (select id from curation_private.originals where entity='organizers'))
  or (content_type='event' and curation_private.retired(translated_text) and translated_text ~* 'life[ _.-]*in[ _.-]*[dđ][aà][ _.-]*l[aạ]t')
  or (content_type='blog' and content_id in (select id from curation_private.originals where entity='blog_posts'));

do $$
declare tbl text;
begin
  foreach tbl in array array['events','event_series','profiles','organizers','blog_posts','content_translations'] loop
    execute format('update curation_private.originals b set after_row=to_jsonb(r) from public.%I r where entity=$1 and b.id=r.id',tbl) using tbl;
  end loop;
  if exists(select 1 from public.events where
    curation_private.retired(title) or curation_private.retired(description) or curation_private.retired(slug)
    or (source_platform='whatsapp' and (external_chat_url is not null or source_metadata ?| array['sender','message_id','group_jid','group_name'])))
    then raise exception 'Manual review required for remaining public references'; end if;
end $$;

-- The server passes identities from auth.getUser() only. Requests are private and
-- never confer access. Only a different admin can confirm ownership, once.
create function public.review_event_listing(p_request uuid,p_reviewer uuid,p_approve boolean)
returns boolean language plpgsql set search_path='' as $$
declare r public.event_listing_requests%rowtype; e public.events%rowtype;
begin
  if not exists(select 1 from public.profiles where id=p_reviewer and role in ('admin','superadmin') and is_ghost is not true)
    then return false; end if;
  select * into e from public.events where id=(select event_id from public.event_listing_requests where id=p_request) for update;
  if not found then return false; end if;
  select * into r from public.event_listing_requests where id=p_request and status='pending' for update;
  if not found or r.requester_id=p_reviewer then return false; end if;
  if p_approve and r.kind='claim' and (e.curator_id is null or e.status<>'published' or not exists (
    select 1 from public.profiles where id=r.requester_id and is_ghost is not true and not is_private
      and nullif(trim(display_name),'') is not null and username is not null)) then return false; end if;
  update public.event_listing_requests set status=case when p_approve then 'approved' else 'rejected' end,
      reviewed_by=p_reviewer,reviewed_at=now() where id=r.id;
  if p_approve and r.kind='claim' then
    update public.events set created_by=r.requester_id where id=e.id;
    if not exists(select 1 from public.events where id=e.id and event_creator_id=r.requester_id) then
      raise exception 'Ownership conflict'; end if;
    update public.event_listing_requests set status='rejected', reviewed_at=now(),reviewed_by=p_reviewer
      where event_id=e.id and kind='claim' and status='pending' and requester_id<>p_reviewer;
  elsif p_approve and r.kind='remove' then
    update public.events set status='draft',activity_admin_suppressed_at=now(),activity_admin_suppressed_by=p_reviewer,
      source_metadata=coalesce(source_metadata,'{}') || '{"needs_review":false,"removal_approved":true}'::jsonb where id=e.id;
  end if;
  return true;
end $$;
revoke all on function public.review_event_listing(uuid,uuid,boolean) from public, anon, authenticated;
grant execute on function public.review_event_listing(uuid,uuid,boolean) to service_role;


notify pgrst, 'reload schema';
