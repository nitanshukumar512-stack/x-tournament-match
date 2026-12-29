'use client';
import {useState,type FormEvent} from 'react';
import {games,phase,type Tournament,type Profile,type Entry} from '@/lib/types';
type AdminData={users:Profile[];entries:(Entry&{profiles:{username:string}})[]};
type Props={data:AdminData|null;tournaments:Tournament[];busy:boolean;act:(b:Record<string,unknown>,success?:string)=>Promise<any>};
function localDate(s:string) {const d=new Date(s);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);}
export default function AdminPanel({data,tournaments,busy,act}:Props) {
 const [id,setId]=useState(''),[edit,setEdit]=useState('');
 const selected=tournaments.find(t=>t.id===id), editing=tournaments.find(t=>t.id===edit);
 const participants=data?.entries.filter(e=>e.tournament_id===id)??[];
 function submitTournament(e:FormEvent<HTMLFormElement>) {
  e.preventDefault();const f=new FormData(e.currentTarget);
  void act({action:'tournament',id:edit||undefined,game:f.get('game'),title:f.get('title'),description:f.get('description'),starts_at:new Date(String(f.get('starts_at'))).toISOString(),capacity:Number(f.get('capacity'))},'Tournament saved');
 }
 function results(e:FormEvent<HTMLFormElement>) {
  e.preventDefault();const f=new FormData(e.currentTarget);
  const rows=participants.filter(p=>f.get('rank_'+p.user_id)).map(p=>({user_id:p.user_id,rank:Number(f.get('rank_'+p.user_id)),points:Number(f.get('points_'+p.user_id))}));
  if(!rows.length){window.alert('Enter at least one rank before publishing.');return;}
  if(!window.confirm('Publish these results? Players without a rank will have their previous results cleared.'))return;
  void act({action:'results',id,results:rows},'Results published');
 }
 return <section className="page-section"><div className="section-kicker">ORGANIZER WORKSPACE</div><h2>Admin panel</h2><p className="muted">Manage tournaments, players and results.</p>
 <div className="admin-grid">
 <form className="form-panel" key={edit} onSubmit={submitTournament}><h3>{editing?'Edit tournament':'Create tournament'}</h3>
 <label>Game<select name="game" defaultValue={editing?.game||'BGMI'}>{games.map(g=><option key={g}>{g}</option>)}</select></label>
 <label>Title<input name="title" defaultValue={editing?.title||''} maxLength={100} required/></label>
 <label>Description<textarea name="description" defaultValue={editing?.description||''} maxLength={1000}/></label>
 <label>Start time<input type="datetime-local" name="starts_at" defaultValue={localDate(editing?.starts_at||new Date(Date.now()+600000).toISOString())} required/></label>
 <label>Capacity<input type="number" name="capacity" min="2" max="1000" defaultValue={editing?.capacity||64} required/></label>
 <p className="muted">Chess and Ludo require 2 players. Matches last 10 minutes.</p>
 <button className="primary" disabled={busy}>Save tournament</button>{editing&&<button type="button" className="secondary" onClick={()=>setEdit('')}>New tournament</button>}
 </form>
 <div className="form-panel"><h3>Manage tournament</h3><label>Tournament<select value={id} onChange={e=>setId(e.target.value)}><option value="">Select tournament</option>{tournaments.map(t=><option value={t.id} key={t.id}>{t.title} · {new Date(t.starts_at).toLocaleString()}</option>)}</select></label>
 {selected&&<><p className="muted">{phase(selected)} · {selected.joined} players</p><div className="board-actions">
 {phase(selected)==='Upcoming'&&<><button className="secondary" onClick={()=>setEdit(id)}>Edit</button><button className="secondary" disabled={busy} onClick={()=>void act({action:'start',id},'Tournament started')}>Start now</button><button className="secondary" disabled={busy} onClick={()=>{if(window.confirm('Remove this upcoming tournament? Its history will be retained.'))void act({action:'cancel',id},'Tournament removed');}}>Remove tournament</button></>}
 {phase(selected)==='Live'&&<button className="secondary" disabled={busy} onClick={()=>{if(window.confirm('Finish this tournament now?'))void act({action:'finish',id},'Tournament finished');}}>Finish tournament</button>}</div>
 <h3>Participants</h3><div className="admin-list">{participants.map(p=><div className="admin-line" key={p.user_id}><span>{p.profiles?.username||p.user_id}</span>{phase(selected)==='Upcoming'&&<button className="link-button" disabled={busy} onClick={()=>{if(window.confirm('Remove this registration?'))void act({action:'participant',id,user_id:p.user_id},'Participant removed');}}>Remove</button>}</div>)}</div>
 <form key={'results'+id+participants.map(p=>p.user_id+':'+p.rank+':'+p.points).join(',')} onSubmit={results}><h3>Publish results</h3>{participants.map(p=><div className="admin-line" key={p.user_id}><span>{p.profiles?.username||p.user_id}</span><input aria-label="Rank" placeholder="Rank" type="number" min="1" name={'rank_'+p.user_id} defaultValue={p.rank??''}/><input aria-label="Points" placeholder="Points" type="number" min="0" name={'points_'+p.user_id} defaultValue={p.points}/></div>)}<button className="secondary" disabled={busy||!participants.length||phase(selected)!=='Ended'}>Publish results</button></form></>}
 </div></div>
 <div className="form-panel"><h3>Manage users and leaderboard</h3><div className="admin-list">{data?.users.map(u=><div className="admin-line" key={u.id}><span>{u.username} · {u.role} · {u.points} pts</span><button className="link-button" onClick={()=>void act({action:'user',user_id:u.id,banned:!u.banned},'User updated')}>{u.banned?'Restore':'Suspend'}</button><button className="link-button" onClick={()=>{const v=window.prompt('Set leaderboard points',String(u.points));if(v!==null)void act({action:'points',user_id:u.id,points:Number(v)},'Points updated');}}>Points</button></div>)}</div></div>
 </section>;
}
