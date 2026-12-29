'use client';
import {useCallback,useEffect,useState,type FormEvent} from 'react';
import {Brand,GameArt,HeroArt,Icon} from './Art';
import GameBoard from './GameBoard';
import AdminPanel from './AdminPanel';
import {games,gameInfo,phase,type Game,type Tournament,type Profile,type Entry} from '@/lib/types';
type View='Overview'|'Dashboard'|'Tournaments'|'My tournaments'|'Leaderboard'|'Profile'|'Admin panel';
type Data={configured:boolean;profile:Profile|null;tournaments:Tournament[];mine:Entry[];leaderboard:Profile[]};
type AdminData={users:Profile[];entries:(Entry&{profiles:{username:string}})[];tournaments:Tournament[]};
const nav:{name:View;icon:string}[]=[{name:'Overview',icon:'grid'},{name:'Dashboard',icon:'chart'},{name:'Tournaments',icon:'calendar'},{name:'My tournaments',icon:'game'},{name:'Leaderboard',icon:'trophy'},{name:'Profile',icon:'user'},{name:'Admin panel',icon:'settings'}];
const empty:Data={configured:false,profile:null,tournaments:[],mine:[],leaderboard:[]};
function countdown(ms:number) {const s=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
function dateLabel(s:string) {return new Intl.DateTimeFormat('en',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(new Date(s));}
export default function Arena() {
 const [data,setData]=useState<Data>(empty),[loaded,setLoaded]=useState(false),[view,setView]=useState<View>('Overview'),[filter,setFilter]=useState<Game|'All games'>('All games'),[tab,setTab]=useState<'Upcoming'|'Live'|'Ended'>('Upcoming');
 const [now,setNow]=useState(0),[modal,setModal]=useState<'login'|'signup'|'detail'|null>(null),[selected,setSelected]=useState<string|null>(null),[notice,setNotice]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[menu,setMenu]=useState(false),[adminData,setAdminData]=useState<AdminData|null>(null);
 const [returnToMatch,setReturnToMatch]=useState(false);
 const [opened,setOpened]=useState<Tournament|null>(null);
 const request=useCallback(async(b:Record<string,unknown>)=>{
  const r=await fetch('/api/arena',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
  const result=await r.json();if(!r.ok)throw Error(result.error||'Request failed');return result;
 },[]);
 const refresh=useCallback(async()=>{
  try {const r=await fetch('/api/arena',{cache:'no-store'});const j=await r.json();if(!r.ok)throw Error(j.error);setData(j);setError('');}
  catch(e){setError((e as Error).message||'Unable to load arena');}finally{setLoaded(true);}
 },[]);
 const loadAdmin=useCallback(async()=>{const r=await fetch('/api/arena?admin=1',{cache:'no-store'});const j=await r.json();if(!r.ok)throw Error(j.error);setAdminData(j);},[]);
 useEffect(()=>{void refresh();const timer=setInterval(()=>void refresh(),15000);const tick=()=>setNow(Date.now());tick();const clock=setInterval(tick,1000);return()=>{clearInterval(timer);clearInterval(clock);};},[refresh]);
 useEffect(()=>{
  const restore=()=>{
   const q=new URLSearchParams(window.location.search);
   const v=q.get('view');setView(nav.find(n=>n.name===v)?.name||'Overview');
   const g=q.get('game');setFilter(games.find(x=>x===g)||'All games');setMenu(false);
  };
  restore();window.addEventListener('popstate',restore);return()=>window.removeEventListener('popstate',restore);
 },[]);
 useEffect(()=>{if(!notice)return;const t=setTimeout(()=>setNotice(''),4500);return()=>clearTimeout(t);},[notice]);
 useEffect(()=>{if(view==='Admin panel'&&data.profile?.role==='admin')void loadAdmin().catch(e=>setNotice(e.message));},[view,data.profile?.role,loadAdmin]);
 function navigateUrl(v:View,g?:Game) {const url=new URL(window.location.href);url.search='';if(v!=='Overview')url.searchParams.set('view',v);if(g)url.searchParams.set('game',g);window.history.pushState(null,'',url);}
 function go(v:View) {navigateUrl(v);setView(v);setMenu(false);setFilter('All games');setTab('Upcoming');window.scrollTo({top:0,behavior:'smooth'});}
 function chooseGame(g:Game) {navigateUrl('Tournaments',g);setView('Tournaments');setFilter(g);setTab('Upcoming');window.scrollTo({top:0,behavior:'smooth'});}
 async function act(b:Record<string,unknown>,success='Saved') {setBusy(true);try{const r=await request(b);setNotice(r.confirm?'Check your email to confirm your account':success);await refresh();if(view==='Admin panel')await loadAdmin();return r;}catch(e){setNotice((e as Error).message);return null;}finally{setBusy(false);}}
 async function auth(e:FormEvent<HTMLFormElement>) {e.preventDefault();const f=new FormData(e.currentTarget);const r=await act({action:modal,email:f.get('email'),password:f.get('password')},modal==='signup'?'Account created':'Signed in');if(r){setModal(returnToMatch&&!r.confirm?'detail':null);setReturnToMatch(false);}}
 function open(t:Tournament) {setSelected(t.id);setOpened(t);setModal('detail');}
 function closeModal() {setModal(null);setReturnToMatch(false);}
 const current=data.tournaments.find(t=>t.id===selected)||data.mine.find(e=>e.tournament_id===selected)?.tournaments||(opened?.id===selected?opened:null);
 const joined=(id:string)=>data.mine.some(e=>e.tournament_id===id);
 const live=data.tournaments.filter(t=>phase(t,now)==='Live');
 const upcoming=data.tournaments.filter(t=>phase(t,now)==='Upcoming');
 const list=data.tournaments.filter(t=>phase(t,now)===tab&&(filter==='All games'||t.game===filter)).slice(0,view==='Overview'?3:100);
 const next=now?600000-now%600000:0;
 const navItems=nav.filter(n=>n.name!=='Admin panel'||data.profile?.role==='admin');
 return <div className="app-shell">
  {menu&&<button className="scrim" aria-label="Close menu" onClick={()=>setMenu(false)}/>}
  <aside className={'sidebar '+(menu?'open':'')}>
   <button className="brand-button" onClick={()=>go('Overview')} aria-label="X MATCH overview"><Brand/></button>
   <div className="side-label">ARENA MENU</div>
   <nav>{navItems.map(n=><button key={n.name} onClick={()=>go(n.name)} className={'nav-item '+(view===n.name?'active':'')}><Icon name={n.icon}/><span>{n.name}</span>{n.name==='Tournaments'&&live.length>0&&<i className="nav-count">{live.length}</i>}</button>)}</nav>
   <div className="side-bottom"><div className="side-card"><div className="side-card-icon"><Icon name="bolt"/></div><div className="side-card-title">Free to compete</div><p>Every tournament. Zero entry fees.</p><div className="side-card-line"/></div><div className="side-foot">X MATCH <span>© {now?new Date(now).getFullYear():2026}</span></div></div>
  </aside>
  <main className="main">
   <header className="topbar"><div className="crumb"><button className="mobile-menu" aria-label="Open menu" onClick={()=>setMenu(true)}><Icon name="menu"/></button><span>Arena</span><b>/</b><strong>{view}</strong></div>
    <div className="top-actions">{data.profile?<button className="account-button" onClick={()=>go('Profile')}><span className="avatar">{data.profile.username[0].toUpperCase()}</span>{data.profile.username}</button>:<><button className="text-button" onClick={()=>setModal('login')}>Sign in</button><button className="primary compact" onClick={()=>setModal('signup')}>Create account <Icon name="arrow" size={16}/></button></>}</div>
   </header>
   <div className="content">
   {error&&<div className="banner error">{error}</div>}
   {view==='Overview'&&<>
    <section className="hero"><HeroArt/><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line"/> X MATCH ARENA</div><h1>Your next match<br/><span>starts here.</span></h1><p>Play • Compete • Win. Free gaming tournaments, every 10 minutes.</p><button className="primary hero-button" onClick={()=>go('Tournaments')}>Explore tournaments <Icon name="arrow" size={19}/></button></div>
     <div className="hero-tag"><span className="live-dot"/> FREE ENTRY</div>
    </section>
    <div className="cycle-strip"><div className="cycle-item"><span className="cycle-icon purple"><Icon name="clock"/></span><div><small>Next tournament slot</small><strong>{now?countdown(next):'--:--'}</strong></div></div><div className="cycle-item"><span className="cycle-icon blue"><Icon name="bolt"/></span><div><small>Match duration</small><strong>10 minutes</strong></div></div><div className="cycle-item"><span className="cycle-icon green"><Icon name="shield"/></span><div><small>Entry fee</small><strong>100% free</strong></div></div></div>
    <section className="section"><div className="section-head"><div><div className="section-kicker">SELECT A GAME</div><h2>Game lineup</h2><p>Choose your battlefield.</p></div><span className="subtle-count">05 GAMES</span></div>
     <div className="game-grid">{games.map(g=><button className="game-card" key={g} onClick={()=>chooseGame(g)} style={{'--game-color':gameInfo[g].color} as React.CSSProperties}><GameArt game={g}/><div className="game-card-info"><strong>{g}</strong><span>{gameInfo[g].mode}</span></div><span className="game-arrow"><Icon name="arrow" size={15}/></span></button>)}</div>
    </section>
   </>}
   {(view==='Overview'||view==='Tournaments')&&<section className="section tournaments-section">
    <div className="section-head"><div><div className="section-kicker">MATCH CENTER</div><h2>{view==='Overview'?'Tournaments':'Tournament schedule'}</h2><p>Find a slot and secure your place.</p></div>{view==='Overview'&&<button className="link-button" onClick={()=>go('Tournaments')}>View all <Icon name="arrow" size={16}/></button>}</div>
    <div className="filter-row"><div className="tabs">{(['Upcoming','Live','Ended'] as const).map(t=><button className={tab===t?'chosen':''} key={t} onClick={()=>setTab(t)}>{t==='Ended'?'Completed':t}{t==='Live'&&live.length>0&&<span className="tab-dot"/>}</button>)}</div>
    {view==='Tournaments'&&<select aria-label="Filter game" value={filter} onChange={e=>setFilter(e.target.value as Game|'All games')}><option>All games</option>{games.map(g=><option key={g}>{g}</option>)}</select>}</div>
    {tab==='Ended'&&data.configured?<TournamentHistory key={filter} game={filter} now={now} compact={view==='Overview'} joined={joined} open={open}/>:list.length?<div className="tournament-grid">{list.map(t=><TournamentCard key={t.id} t={t} now={now} joined={joined(t.id)} open={()=>open(t)}/>)}</div>:<div className="empty-state"><Icon name="calendar" size={26}/><strong>{!loaded?'Loading tournaments…':!data.configured?'Connect your arena database': 'No '+tab.toLowerCase()+' tournaments'}</strong><p>{!data.configured&&loaded?'Add your Supabase settings to activate real tournament slots.':'Tournament slots appear here as they become available.'}</p></div>}
   </section>}
   {view==='Dashboard'&&<section className="section page-section"><div className="section-kicker">PLAYER DASHBOARD</div><h2>{data.profile?'Welcome, '+data.profile.username:'Dashboard'}</h2>
    {!data.profile?<SignInPrompt onClick={()=>setModal('login')}/>:<>
     <div className="cycle-strip"><div className="cycle-item"><span className="cycle-icon purple"><Icon name="game"/></span><div><small>Registrations</small><strong>{data.mine.length}</strong></div></div><div className="cycle-item"><span className="cycle-icon blue"><Icon name="trophy"/></span><div><small>First-place finishes</small><strong>{data.mine.filter(e=>e.rank===1).length}</strong></div></div><div className="cycle-item"><span className="cycle-icon green"><Icon name="chart"/></span><div><small>Points</small><strong>{data.profile.points}</strong></div></div></div>
     <div className="section-head"><div><h2>Your active tournaments</h2></div><button className="link-button" onClick={()=>go('My tournaments')}>View history <Icon name="arrow" size={16}/></button></div>
     {data.mine.some(e=>e.tournaments&&['Upcoming','Live'].includes(phase(e.tournaments,now)))?<div className="tournament-grid">{data.mine.filter(e=>e.tournaments&&['Upcoming','Live'].includes(phase(e.tournaments,now))).map(e=><TournamentCard key={e.tournament_id} t={e.tournaments!} now={now} joined open={()=>open(e.tournaments!)}/>)}</div>:<div className="empty-state">No active registrations.<button className="link-button" onClick={()=>go('Tournaments')}>Browse tournaments</button></div>}
    </>}
   </section>}
   {view==='My tournaments'&&<section className="section page-section"><div className="section-kicker">PLAYER HUB</div><h2>My tournaments</h2>{!data.profile?<SignInPrompt onClick={()=>setModal('login')}/>:data.mine.length?<div className="tournament-grid">{data.mine.filter(e=>e.tournaments).map(e=><TournamentCard key={e.tournament_id} t={e.tournaments!} now={now} joined open={()=>open(e.tournaments!)}/>)}</div>:<div className="empty-state">You have not joined a tournament yet. <button className="link-button" onClick={()=>go('Tournaments')}>Browse tournaments →</button></div>}</section>}
   {view==='Leaderboard'&&<section className="section page-section"><div className="section-kicker">PLAYER RANKINGS</div><h2>Leaderboard</h2><p className="muted">Rankings based on published tournament points.</p><div className="table-panel"><div className="table-row table-head"><span>Rank</span><span>Player</span><span>Points</span></div>{data.leaderboard.map((p,i)=><div className="table-row" key={p.id}><strong>#{i+1}</strong><span>{p.username}</span><strong>{p.points}</strong></div>)}{!data.leaderboard.length&&<p className="muted">No players yet.</p>}</div></section>}
   {view==='Profile'&&<section className="section page-section"><div className="section-kicker">PLAYER ACCOUNT</div><h2>Profile</h2>{data.profile?<><div className="table-panel"><h3>Player statistics</h3><div className="table-row"><span>Entries</span><strong>{data.mine.length}</strong></div><div className="table-row"><span>Published finishes</span><strong>{data.mine.filter(e=>e.rank!==null).length}</strong></div><div className="table-row"><span>First-place finishes</span><strong>{data.mine.filter(e=>e.rank===1).length}</strong></div><div className="table-row"><span>Points</span><strong>{data.profile.points}</strong></div></div><form className="form-panel" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void act({action:'profile',username:f.get('username')},'Profile updated');}}><label>Username<input name="username" defaultValue={data.profile.username} minLength={3} maxLength={32} required/></label><button className="primary" disabled={busy}>Save profile</button></form><button className="secondary" onClick={()=>void act({action:'logout'},'Signed out')}>Sign out</button></>:<SignInPrompt onClick={()=>setModal('login')}/>}</section>}
   {view==='Admin panel'&&data.profile?.role==='admin'&&<AdminPanel data={adminData} tournaments={adminData?.tournaments||[]} act={act} busy={busy}/>}
   {view==='Admin panel'&&loaded&&data.profile?.role!=='admin'&&<div className="empty-state"><strong>Admin access required</strong><button className="secondary" onClick={()=>go('Overview')}>Return to overview</button></div>}
   </div>
   <footer className="site-footer"><Brand/><span>PLAY • COMPETE • WIN</span><button className="link-button" onClick={()=>go('Tournaments')}>Tournament schedule</button></footer>
  </main>
  {notice&&<div className="toast" role="status">{notice}</div>}
  {modal&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)closeModal();}}><div className={'modal '+(modal==='detail'?'detail-modal':'')} role="dialog" aria-modal="true"><button className="close-button" aria-label="Close dialog" onClick={closeModal}><Icon name="close"/></button>
   {modal==='login'||modal==='signup'?<><div className="section-kicker">X MATCH ACCOUNT</div><h2>{modal==='login'?'Sign in':'Create account'}</h2><p className="muted">Access your free tournament account.</p>{!data.configured&&<p className="banner">Supabase must be connected before accounts can be created.</p>}<form className="form-panel" onSubmit={auth}><label>Email<input type="email" name="email" autoComplete="email" required/></label><label>Password<input type="password" name="password" minLength={8} autoComplete={modal==='login'?'current-password':'new-password'} required/></label><button className="primary" disabled={busy||!data.configured}>{modal==='login'?'Sign in':'Create account'}</button></form><button className="link-button" onClick={()=>setModal(modal==='login'?'signup':'login')}>{modal==='login'?'Create an account':'Already registered? Sign in'}</button></>:
   current&&<><div className="section-kicker">{current.game} TOURNAMENT</div><h2>{current.title}</h2><p className="muted">{current.description}</p><div className="detail-meta"><span>{phase(current,now)}</span><span>{dateLabel(current.starts_at)}</span><span>{current.joined}/{current.capacity} players</span><span>Free entry</span></div>
    {now>0&&phase(current,now)==='Upcoming'&&<p className="card-detail"><Icon name="clock" size={16}/> Starts in {countdown(Date.parse(current.starts_at)-now)}</p>}
    {now>0&&phase(current,now)==='Live'&&<p className="card-detail"><Icon name="clock" size={16}/> Ends in {countdown(Date.parse(current.ends_at)-now)}</p>}
    {phase(current,now)==='Upcoming'&&!joined(current.id)&&<button className="primary" disabled={busy||current.joined>=current.capacity} onClick={()=>{if(!data.profile){setReturnToMatch(true);setModal('login');return;}void act({action:'join',id:current.id},'Tournament joined');}}>Join free tournament <Icon name="arrow" size={16}/></button>}
    {joined(current.id)&&<p className="joined-label">✓ You are registered</p>}
    {joined(current.id)&&phase(current,now)==='Upcoming'&&<button className="secondary" disabled={busy} onClick={()=>{if(window.confirm('Unregister from this tournament?'))void act({action:'leave',id:current.id},'Registration cancelled');}}>Unregister</button>}
    {phase(current,now)==='Live'&&joined(current.id)&&(['Chess','Ludo'].includes(current.game)?<GameBoard id={current.id} userId={data.profile!.id} request={request}/>:<p className="muted">This tournament is played outside X MATCH.</p>)}
    {phase(current,now)==='Ended'&&<MatchResults id={current.id}/>}
    {['BGMI','Free Fire'].includes(current.game)&&<ParticipantList id={current.id}/>}
   </>}
  </div></div>}
 </div>;
}
function SignInPrompt({onClick}:{onClick:()=>void}) {return <div className="empty-state"><p>Sign in to access your player account.</p><button className="primary" onClick={onClick}>Sign in</button></div>;}
function TournamentHistory({game,now,compact,joined,open}:{game:Game|'All games';now:number;compact:boolean;joined:(id:string)=>boolean;open:(t:Tournament)=>void}) {
 const [rows,setRows]=useState<Tournament[]>([]),[page,setPage]=useState(0),[more,setMore]=useState(false);
 const [loading,setLoading]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();
  const params=new URLSearchParams({history:String(page)});
  if(game!=='All games')params.set('game',game);
  fetch('/api/arena?'+params,{cache:'no-store',signal:controller.signal}).then(async r=>{
   const j=await r.json();if(!r.ok||!Array.isArray(j.tournaments))throw Error(j.error||'Unable to load history');
   if(controller.signal.aborted)return;
   setRows(old=>page===0?j.tournaments:[...old,...j.tournaments]);setMore(Boolean(j.hasMore));setError('');setLoading(false);
  }).catch(e=>{if(!controller.signal.aborted){setError(e.message);setLoading(false);}});
  return()=>controller.abort();
 },[page,game,retry]);
 return <>{rows.length>0&&<div className="tournament-grid">{(compact?rows.slice(0,3):rows).map(t=><TournamentCard key={t.id} t={t} now={now} joined={joined(t.id)} open={()=>open(t)}/>)}</div>}
 {loading&&<p className="muted">Loading tournament history…</p>}
 {error&&<p className="error">{error} <button className="link-button" onClick={()=>{setLoading(true);setRetry(n=>n+1);}}>Retry</button></p>}
 {!loading&&!error&&!rows.length&&<div className="empty-state">No completed tournaments yet.</div>}
 {!compact&&more&&!loading&&<button className="secondary" onClick={()=>{setLoading(true);setPage(p=>p+1);}}>Load more</button>}</>;
}
function ParticipantList({id}:{id:string}) {
 const [names,setNames]=useState<string[]|null>(null),[error,setError]=useState('');
 useEffect(()=>{
  let active=true;
  const load=async()=>{try{
   const r=await fetch('/api/arena?participants='+id,{cache:'no-store'});const j=await r.json();
   if(!r.ok||!Array.isArray(j.participants))throw Error(j.error||'Unable to load participants');
   if(active){setNames(j.participants.map((p:{username:string})=>p.username));setError('');}
  }catch(e){if(active)setError((e as Error).message);}};
  setNames(null);void load();const timer=setInterval(()=>void load(),15000);
  return()=>{active=false;clearInterval(timer);};
 },[id]);
 return <div className="table-panel"><h3>Participants</h3>{error?<p className="error">{error}</p>:names===null?<p className="muted">Loading participants…</p>:names.length?<div className="admin-list">{names.map(n=><div className="admin-line" key={n}>{n}</div>)}</div>:<p className="muted">No participants yet.</p>}</div>;
}
function MatchResults({id}:{id:string}) {
 const [rows,setRows]=useState<{rank:number;points:number;profiles:{username:string}}[]|null>(null),[error,setError]=useState('');
 useEffect(()=>{let active=true;fetch('/api/arena?results='+id,{cache:'no-store'}).then(r=>r.json()).then(j=>{if(active){if(j.error)setError(j.error);else setRows(j.results);}}).catch(()=>{if(active)setError('Unable to load results');});return()=>{active=false;};},[id]);
 return <div className="table-panel"><h3>Match results</h3>{error?<p className="error">{error}</p>:rows===null?<p className="muted">Loading results…</p>:rows.length?rows.map((r,i)=><div className="table-row" key={i}><strong>#{r.rank}</strong><span>{r.profiles?.username}</span><span>{r.points} pts</span></div>):<p className="muted">Results have not been published yet.</p>}</div>;
}
function TournamentCard({t,now,joined,open}:{t:Tournament;now:number;joined:boolean;open:()=>void}) {
 const p=phase(t,now), remaining=Math.max(0,t.capacity-t.joined);
 return <article className="tournament-card"><div className="t-card-top"><span className="game-mark" style={{color:gameInfo[t.game].color}}>{gameInfo[t.game].short}</span><span className={'phase '+p.toLowerCase()}>{p==='Live'&&<span className="live-dot"/>}{p}</span></div><h3>{t.title}</h3><p className="muted">{t.game} · {gameInfo[t.game].mode}</p><div className="card-detail"><Icon name="clock" size={16}/>{p==='Upcoming'&&now?'Starts in '+countdown(Date.parse(t.starts_at)-now):p==='Live'&&now?'Ends in '+countdown(Date.parse(t.ends_at)-now):dateLabel(t.starts_at)}</div><div className="capacity"><span><Icon name="users" size={15}/> {t.joined}/{t.capacity} players</span><span>{remaining} left</span></div><div className="progress"><i style={{width:(t.joined/t.capacity*100)+'%'}}/></div><button className="secondary full" onClick={open}>{joined?'My match':'Match details'} <Icon name="arrow" size={16}/></button></article>;
}
