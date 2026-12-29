create extension if not exists pgcrypto;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 username text not null unique check (char_length(username) between 3 and 40),
 role text not null default 'user' check (role in ('user','admin')),
 points integer not null default 0,
 points_adjustment integer not null default 0,
 banned boolean not null default false,
 created_at timestamptz not null default now()
);
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into profiles(id,username) values(new.id, 'p_' || replace(new.id::text,'-',''));
 return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
create table public.tournaments (
 id uuid primary key default gen_random_uuid(),
 game text not null check(game in ('BGMI','Free Fire','Chess','Ludo','Other Games')),
 title text not null,
 description text not null default '',
 starts_at timestamptz not null,
 ends_at timestamptz not null,
 capacity integer not null check(capacity between 2 and 1000),
 status text not null default 'scheduled' check(status in ('scheduled','cancelled','completed')),
 auto_slot boolean not null default false,
 created_at timestamptz not null default now(),
 check(ends_at = starts_at + interval '10 minutes')
);
create unique index tournament_auto_slot on tournaments(game,starts_at) where auto_slot;
create index tournament_start on tournaments(starts_at);
create table public.entries (
 tournament_id uuid references tournaments(id) on delete cascade,
 user_id uuid references profiles(id) on delete cascade,
 joined_at timestamptz not null default now(),
 rank integer check(rank > 0),
 points integer not null default 0 check(points >= 0),
 primary key(tournament_id,user_id)
);
create table public.room_details (
 tournament_id uuid primary key references tournaments(id) on delete cascade,
 room_id text not null,
 room_password text not null
);
create table public.game_sessions (
 tournament_id uuid primary key references tournaments(id) on delete cascade,
 state jsonb not null,
 version integer not null default 0,
 updated_at timestamptz not null default now()
);
alter table profiles enable row level security;
alter table tournaments enable row level security;
alter table entries enable row level security;
alter table room_details enable row level security;
alter table game_sessions enable row level security;
create policy profiles_read on profiles for select using (true);
create policy tournaments_read on tournaments for select using (true);
create policy entries_read on entries for select using (auth.uid()=user_id);
revoke all on profiles,tournaments,entries,room_details,game_sessions from anon,authenticated;
grant select(id,username,points) on profiles to anon,authenticated;
grant select on tournaments to anon,authenticated;
grant select on entries to authenticated;
-- Room credentials and game state are served through application routes.
-- All writes are performed by the server.
create function public.join_tournament(p_tournament uuid,p_user uuid) returns void language plpgsql security definer set search_path=public as $$
declare t tournaments; n integer;
begin
 select * into t from tournaments where id=p_tournament for update;
 if not found or t.status <> 'scheduled' or t.starts_at <= now() then raise exception 'Registration is closed'; end if;
 if not exists(select 1 from profiles where id=p_user and not banned) then raise exception 'Account unavailable'; end if;
 if exists(select 1 from entries where tournament_id=p_tournament and user_id=p_user) then raise exception 'Already joined'; end if;
 select count(*) into n from entries where tournament_id=p_tournament;
 if n >= t.capacity then raise exception 'Tournament is full'; end if;
 insert into entries(tournament_id,user_id) values(p_tournament,p_user);
end $$;
create function public.ensure_slots() returns void language plpgsql security definer set search_path=public as $$
declare base timestamptz := to_timestamp(floor(extract(epoch from now())/600)*600);
begin
 insert into tournaments(game,title,description,starts_at,ends_at,capacity,auto_slot)
 select g, g || ' Open', 'Free 10-minute tournament', base + i*interval '10 minutes',base + (i+1)*interval '10 minutes',
 case when g in ('Chess','Ludo') then 2 else 64 end,true
 from unnest(array['BGMI','Free Fire','Chess','Ludo','Other Games']) g cross join generate_series(0,6) i
 on conflict do nothing;
end $$;
create function public.publish_results(p_tournament uuid,p_results jsonb) returns void language plpgsql security definer set search_path=public as $$
declare t tournaments; r jsonb;
begin
 select * into t from tournaments where id=p_tournament for update;
 if not found or t.status='cancelled' or t.ends_at>now() then raise exception 'Results can be published after the match ends'; end if;
 if jsonb_typeof(p_results) <> 'array' or jsonb_array_length(p_results)=0 then raise exception 'Results required'; end if;
 if (select count(distinct x->>'user_id') from jsonb_array_elements(p_results) x) <> jsonb_array_length(p_results) then raise exception 'Duplicate player'; end if;
 for r in select * from jsonb_array_elements(p_results) loop
  if not exists(select 1 from entries where tournament_id=p_tournament and user_id=(r->>'user_id')::uuid) then raise exception 'Unknown participant'; end if;
  if (r->>'rank')::integer < 1 or (r->>'points')::integer < 0 then raise exception 'Invalid result'; end if;
 end loop;
 update entries set rank=null,points=0 where tournament_id=p_tournament;
 for r in select * from jsonb_array_elements(p_results) loop
  update entries set rank=(r->>'rank')::integer,points=(r->>'points')::integer where tournament_id=p_tournament and user_id=(r->>'user_id')::uuid;
 end loop;
 update tournaments set status='completed' where id=p_tournament;
 update profiles p set points=p.points_adjustment+coalesce((select sum(e.points) from entries e join tournaments tt on tt.id=e.tournament_id where e.user_id=p.id and tt.status='completed'),0);
end $$;
create function public.save_game(p_tournament uuid,p_version integer,p_state jsonb) returns boolean language plpgsql security definer set search_path=public as $$
begin
 update game_sessions set state=p_state,version=version+1,updated_at=now() where tournament_id=p_tournament and version=p_version;
 return found;
end $$;
revoke all on function public.join_tournament(uuid,uuid), public.ensure_slots(), public.publish_results(uuid,jsonb), public.save_game(uuid,integer,jsonb) from public, anon, authenticated;
grant execute on function public.join_tournament(uuid,uuid), public.ensure_slots(), public.publish_results(uuid,jsonb), public.save_game(uuid,integer,jsonb) to service_role;
-- Enable pg_cron in Supabase before running the separate cron migration.
