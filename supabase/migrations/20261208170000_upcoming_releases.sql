-- Installs only the Watch Out function from 20260914120000_kopa_counters_and_previews.sql,
-- which was never applied in production. The rest of that file is intentionally not re-run.
-- Exposes announcement metadata only, never private audio paths or lyrics.
create or replace function public.get_upcoming_releases()
returns table(id uuid, title text, release_at timestamptz, artist_name text)
language sql stable security definer set search_path = public as $$
  select r.id, r.title, r.release_at, a.display_name from (
    select t.id, t.title, t.release_at, t.artist_id from public.tracks t where t.release_status = 'scheduled' and t.album_id is null
    union all
    select b.id, b.title, b.release_at, b.artist_id from public.albums b where b.release_status = 'scheduled'
  ) r join public.artists a on a.id = r.artist_id
  where r.release_at > now() and a.is_active order by r.release_at limit 20;
$$;
grant execute on function public.get_upcoming_releases() to anon, authenticated;
notify pgrst, 'reload schema';
