create function public.settle_games() returns void language plpgsql security definer set search_path=public as $$
declare t record; w text; n integer;
begin
 for t in select tt.id,gs.state from tournaments tt join game_sessions gs on gs.tournament_id=tt.id
 where tt.status='scheduled' and tt.ends_at<=now() for update of tt loop
  w:=t.state->>'winner';
  select count(*) into n from entries where tournament_id=t.id;
  if n=2 then
   update entries set rank=case when w is null then 1 when user_id::text=w then 1 else 2 end,
    points=case when w is null then 5 when user_id::text=w then 10 else 5 end where tournament_id=t.id;
   update tournaments set status='completed' where id=t.id;
  end if;
 end loop;
 update profiles p set points=p.points_adjustment+coalesce((select sum(e.points) from entries e join tournaments t on t.id=e.tournament_id where e.user_id=p.id and t.status='completed'),0);
end $$;
revoke all on function public.settle_games() from public,anon,authenticated;
grant execute on function public.settle_games() to service_role;
create function public.set_points(p_user uuid,p_points integer) returns void language plpgsql security definer set search_path=public as $$
begin
 update profiles p set points=p_points,points_adjustment=p_points-coalesce((select sum(e.points) from entries e join tournaments t on t.id=e.tournament_id where e.user_id=p.id and t.status='completed'),0) where p.id=p_user;
end $$;
revoke all on function public.set_points(uuid,integer) from public,anon,authenticated;
grant execute on function public.set_points(uuid,integer) to service_role;
