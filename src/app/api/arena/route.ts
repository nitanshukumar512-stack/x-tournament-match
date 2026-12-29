import { NextRequest, NextResponse } from 'next/server';
import { configured, db, identity, sessionClient } from '@/lib/supabase';
import { games } from '@/lib/types';
import { applyGame, initialGame, type GameState } from '@/lib/games';
import { readPages } from '@/lib/pagination';
import { gameTopic } from '@/lib/game-realtime';
export const dynamic='force-dynamic';
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status});
function fail(message:string):never {throw Error(message);}
function checked(r:{data:unknown;error:{message:string}|null}):any {if(r.error) fail(r.error.message);return r.data;}
function admin(p:Awaited<ReturnType<typeof identity>>) {if(!p||p.role!=='admin') fail('Admin access required');}
function member(p:Awaited<ReturnType<typeof identity>>) {if(!p) fail('Please sign in');return p;}
const uuid=(x:unknown)=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x)?x:fail('Invalid ID');
export async function GET(req:NextRequest) {
 if(!configured()) return reply({configured:false,tournaments:[],mine:[],leaderboard:[],profile:null});
 try {
  const d=db(), p=await identity();
  const maintenance=await d.rpc('ensure_slots'); if(maintenance.error) fail(maintenance.error.message);
  const settled=await d.rpc('settle_games'); if(settled.error) fail(settled.error.message);
  if(req.nextUrl.searchParams.get('admin')==='1') {
   admin(p);
   const [users,entries,rows]=await Promise.all([
    readPages((a,b)=>d.from('profiles').select('*').order('username').range(a,b) as any),
    readPages((a,b)=>d.from('entries').select('*,profiles(username)').order('tournament_id').order('user_id').range(a,b) as any),
    readPages((a,b)=>d.from('tournaments').select('*,entries(count)').order('starts_at',{ascending:false}).order('id').range(a,b) as any)
   ]);
   const tournaments=rows.map(({entries,...t}:any)=>({...t,joined:entries?.[0]?.count??0}));
   return reply({users,entries,tournaments});
  }
  const resultId=req.nextUrl.searchParams.get('results');
  if(resultId) {
   const t=checked(await d.from('tournaments').select('status,ends_at').eq('id',uuid(resultId)).single());
   if(t.status==='cancelled'||(t.status!=='completed'&&Date.parse(t.ends_at)>Date.now())) fail('Results are not available yet');
   const results=checked(await d.from('entries').select('rank,points,profiles(username)').eq('tournament_id',resultId).not('rank','is',null).order('rank'));
   return reply({results});
  }
  const participantId=req.nextUrl.searchParams.get('participants');
  if(participantId) {
   const id=uuid(participantId);
   const tournament=checked(await d.from('tournaments').select('game').eq('id',id).single());
   if(!['BGMI','Free Fire'].includes(tournament.game)) fail('Participant list is unavailable for this game');
   const rows=await readPages((a,b)=>d.from('entries').select('profiles(username)').eq('tournament_id',id).order('joined_at').order('user_id').range(a,b) as any);
   return reply({participants:rows.map((r:any)=>({username:r.profiles?.username??'Player'}))});
  }
  const historyPage=req.nextUrl.searchParams.get('history');
  if(historyPage!==null) {
   const page=Number(historyPage);
   if(!Number.isSafeInteger(page)||page<0||page>100000) fail('Invalid page');
   const game=req.nextUrl.searchParams.get('game');
   if(game&&!games.includes(game as typeof games[number])) fail('Invalid game');
   let query=d.from('tournaments').select('*,entries(count)').neq('status','cancelled')
    .or('status.eq.completed,ends_at.lte.'+new Date().toISOString())
    .order('ends_at',{ascending:false}).order('id').range(page*30,page*30+30);
   if(game) query=query.eq('game',game);
   const rows=checked(await query);
   return reply({tournaments:rows.slice(0,30).map(({entries,...t}:any)=>({...t,joined:entries?.[0]?.count??0})),hasMore:rows.length>30});
  }
  const now=Date.now();
  const rows=checked(await d.from('tournaments').select('*,entries(count)').gte('ends_at',new Date(now-86400000).toISOString()).lte('starts_at',new Date(now+86400000).toISOString()).order('starts_at').limit(1000));
  const tournaments=rows.map(({entries,...t}:any)=>({...t,joined:entries?.[0]?.count??0}));
  const rawMine=p?await readPages((a,b)=>d.from('entries').select('*,tournaments(*)').eq('user_id',p.id).order('joined_at',{ascending:false}).order('tournament_id').range(a,b) as any):[];
  const mine=rawMine.map((e:any)=>({...e,tournaments:e.tournaments?{...e.tournaments,joined:tournaments.find((t:any)=>t.id===e.tournament_id)?.joined??0}:null}));
  const leaderboard=checked(await d.from('profiles').select('id,username,points').eq('banned',false).order('points',{ascending:false}).order('username').limit(100));
  return reply({configured:true,profile:p,tournaments,mine,leaderboard});
 } catch(e){return reply({error:e instanceof Error?e.message:'Unable to load arena'},500);}
}
export async function POST(req:NextRequest) {
 if(!configured()) return reply({error:'Configure Supabase first'},503);
 try {
  const origin=req.headers.get('origin');
  if(origin && new URL(origin).host!==req.headers.get('host') && origin!==process.env.NEXT_PUBLIC_SITE_URL) return reply({error:'Invalid origin'},403);
  const b=await req.json(), d=db();
  if(b.action==='signup'||b.action==='login') {
   if(typeof b.email!=='string'||typeof b.password!=='string'||b.password.length<8) fail('Enter an email and password of at least 8 characters');
   const c=await sessionClient();
   const result=b.action==='signup'
    ?await c.auth.signUp({email:b.email,password:b.password,options:{emailRedirectTo:(process.env.NEXT_PUBLIC_SITE_URL||req.nextUrl.origin)+'/auth/callback'}})
    :await c.auth.signInWithPassword({email:b.email,password:b.password});
   if(result.error) fail(result.error.message);
   return reply({ok:true,confirm:b.action==='signup'&&!result.data.session});
  }
  if(b.action==='logout') {const c=await sessionClient();const {error}=await c.auth.signOut();if(error) fail(error.message);return reply({ok:true});}
  const p=member(await identity());
  if(b.action==='profile') {
   if(typeof b.username!=='string'||!/^[a-zA-Z0-9_]{3,32}$/.test(b.username)) fail('Use 3–32 letters, numbers or underscores');
   checked(await d.from('profiles').update({username:b.username}).eq('id',p.id));return reply({ok:true});
  }
  if(b.action==='join') {checked(await d.rpc('join_tournament',{p_tournament:uuid(b.id),p_user:p.id}));return reply({ok:true});}
  if(b.action==='leave') {checked(await d.rpc('leave_tournament',{p_tournament:uuid(b.id),p_user:p.id}));return reply({ok:true});}
  if(b.action==='game') {
   const id=uuid(b.id);
   const t=checked(await d.from('tournaments').select('*').eq('id',id).single());
   if(!['Chess','Ludo'].includes(t.game)||t.status!=='scheduled'||Date.now()<Date.parse(t.starts_at)||Date.now()>=Date.parse(t.ends_at)) fail('Game is not live');
   const entries=checked(await d.from('entries').select('user_id,joined_at').eq('tournament_id',id).order('joined_at').order('user_id'));
   const players=entries.map((e:any)=>e.user_id);
   if(!players.includes(p.id)) fail('Join this tournament first');
   if(players.length!==2) fail('Waiting for a second player');
   let session=checked(await d.from('game_sessions').select('*').eq('tournament_id',id).maybeSingle());
   if(!session) {
    checked(await d.from('game_sessions').upsert({tournament_id:id,state:initialGame(t.game as 'Chess'|'Ludo',players)},{onConflict:'tournament_id',ignoreDuplicates:true}));
    session=checked(await d.from('game_sessions').select('*').eq('tournament_id',id).single());
   }
   if(b.move) {
    const state=applyGame(session.state as GameState,p.id,b.move);
    const saved=checked(await d.rpc('save_game',{p_tournament:id,p_version:session.version,p_state:state}));
    if(!saved) fail('Game changed. Refresh and try again.');
    session={...session,state,version:session.version+1};
    // The broadcast is a refresh hint. Game state is still loaded through the API.
    const channel=d.channel(gameTopic(id));
    try { await channel.send({type:'broadcast',event:'updated',payload:{version:session.version}},{timeout:1500}); }
    catch { /* Periodic refresh handles missed notifications. */ }
    finally { await d.removeChannel(channel); }
   }
   return reply({state:session.state,version:session.version});
  }
  admin(p);
  if(b.action==='tournament') {
   if(!games.includes(b.game)||typeof b.title!=='string'||!b.title.trim()||b.title.length>100) fail('Invalid tournament');
   const start=new Date(b.starts_at), cap=Number(b.capacity);
   if(!Number.isFinite(start.getTime())||start.getTime()<=Date.now()||!Number.isInteger(cap)||cap<2||cap>1000||(['Chess','Ludo'].includes(b.game)&&cap!==2)) fail('Invalid time or capacity (online games require 2 players)');
   const values={game:b.game,title:b.title.trim(),description:String(b.description||'').slice(0,1000),starts_at:start.toISOString(),ends_at:new Date(start.getTime()+600000).toISOString(),capacity:cap};
   if(b.id) {
    const id=uuid(b.id);
    const old=checked(await d.from('tournaments').select('*').eq('id',id).single());
    if(old.status!=='scheduled'||Date.parse(old.starts_at)<=Date.now()) fail('Only upcoming tournaments can be edited');
    const count=checked(await d.from('entries').select('user_id').eq('tournament_id',id)).length;
    if(count>cap||(count>0&&old.game!==b.game)) fail('Existing participants prevent this change');
    checked(await d.from('tournaments').update(values).eq('id',id));
   } else checked(await d.from('tournaments').insert(values));
   return reply({ok:true});
  }
  if(b.action==='cancel') {
   const row=checked(await d.from('tournaments').update({status:'cancelled'}).eq('id',uuid(b.id))
    .eq('status','scheduled').gt('starts_at',new Date().toISOString()).select('id').maybeSingle());
   if(!row) fail('Only upcoming tournaments can be removed');
   return reply({ok:true});
  }
  if(b.action==='start'||b.action==='finish') {
   const id=uuid(b.id), now=new Date(), iso=now.toISOString();
   const values=b.action==='start'
    ?{starts_at:iso,ends_at:new Date(now.getTime()+600000).toISOString()}
    :{status:'completed'};
   let query=d.from('tournaments').update(values).eq('id',id).eq('status','scheduled');
   query=b.action==='start'?query.gt('starts_at',iso):query.lte('starts_at',iso).gt('ends_at',iso);
   const row=checked(await query.select('id').maybeSingle());
   if(!row) fail(b.action==='start'?'Only upcoming tournaments can be started':'Only live tournaments can be finished');
   return reply({ok:true});
  }
  if(b.action==='participant') {
   const id=uuid(b.id);
   const t=checked(await d.from('tournaments').select('starts_at,status').eq('id',id).single());
   if(t.status!=='scheduled'||Date.parse(t.starts_at)<=Date.now()) fail('Participants can only be removed before start');
   checked(await d.from('entries').delete().eq('tournament_id',id).eq('user_id',uuid(b.user_id)));return reply({ok:true});
  }
  if(b.action==='user') {
   const id=uuid(b.user_id); if(id===p.id) fail('Cannot change your own account');
   checked(await d.from('profiles').update({banned:Boolean(b.banned)}).eq('id',id));return reply({ok:true});
  }
  if(b.action==='results') {
   if(!Array.isArray(b.results)||b.results.some((r:Record<string,unknown>)=>!Number.isInteger(r.rank)||!Number.isInteger(r.points)||Number(r.points)<0||Number(r.rank)<1)) fail('Invalid results');
   checked(await d.rpc('publish_finished_results',{p_tournament:uuid(b.id),p_results:b.results}));return reply({ok:true});
  }
  if(b.action==='points') {
   const id=uuid(b.user_id);
   if(!Number.isInteger(b.points)||b.points<0||b.points>100000) fail('Invalid points');
   checked(await d.rpc('set_points',{p_user:id,p_points:b.points}));return reply({ok:true});
  }
  fail('Unknown action');
 } catch(e) {return reply({error:e instanceof Error?e.message:'Request failed'},400);}
}
