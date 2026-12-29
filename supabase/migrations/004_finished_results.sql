-- Publish results after an organizer finishes a match early, or after its
-- scheduled end. Existing results are replaced by the supplied ranking.
create function public.publish_finished_results(p_tournament uuid,p_results jsonb)
returns void language plpgsql as $$
declare t tournaments; r jsonb;
begin
 select * into t from tournaments where id=p_tournament for update;
 if not found or t.status='cancelled' or (t.status<>'completed' and t.ends_at>clock_timestamp()) then
  raise exception 'Finish the tournament before publishing results';
 end if;
 if jsonb_typeof(p_results) is distinct from 'array' or jsonb_array_length(p_results)=0 then
  raise exception 'Results required';
 end if;
 if (select count(distinct x->>'user_id') from jsonb_array_elements(p_results) x) <> jsonb_array_length(p_results) then
  raise exception 'Duplicate player';
 end if;
 for r in select * from jsonb_array_elements(p_results) loop
  if not exists(select 1 from entries where tournament_id=p_tournament and user_id=(r->>'user_id')::uuid) then
   raise exception 'Unknown participant';
  end if;
  if (r->>'rank') is null or (r->>'points') is null or (r->>'rank')::integer<1 or (r->>'points')::integer<0 then
   raise exception 'Invalid result';
  end if;
 end loop;
 update entries set rank=null,points=0 where tournament_id=p_tournament;
 for r in select * from jsonb_array_elements(p_results) loop
  update entries set rank=(r->>'rank')::integer,points=(r->>'points')::integer
  where tournament_id=p_tournament and user_id=(r->>'user_id')::uuid;
 end loop;
 update tournaments set status='completed' where id=p_tournament;
 update profiles p set points=p.points_adjustment+coalesce((
  select sum(e.points) from entries e join tournaments tt on tt.id=e.tournament_id
  where e.user_id=p.id and tt.status='completed'
 ),0);
end $$;
