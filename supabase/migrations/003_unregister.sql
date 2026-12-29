-- Unregister before the match starts. The row lock uses the same ordering
-- as join_tournament, so joining and leaving cannot race with each other.
create function public.leave_tournament(p_tournament uuid,p_user uuid)
returns void language plpgsql as $$
declare t tournaments;
begin
 select * into t from tournaments where id=p_tournament for update;
 if not found or t.status <> 'scheduled' or t.starts_at <= clock_timestamp() then
  raise exception 'Unregistration is closed';
 end if;
 delete from entries where tournament_id=p_tournament and user_id=p_user;
 if not found then raise exception 'Registration not found'; end if;
end $$;
