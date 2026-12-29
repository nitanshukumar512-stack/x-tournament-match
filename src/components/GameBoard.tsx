'use client';
import {useEffect,useState,useCallback,useRef} from 'react';
import {Chess,type Square} from 'chess.js';
import type {GameState,LudoState} from '@/lib/games';
import {legalTokens} from '@/lib/ludo';
import {gameRealtimeClient,gameTopic} from '@/lib/game-realtime';
import {Icon} from './Art';
const pieces:Record<string,string>={wk:'♔',wq:'♕',wr:'♖',wb:'♗',wn:'♘',wp:'♙',bk:'♚',bq:'♛',br:'♜',bb:'♝',bn:'♞',bp:'♟'};
const track=[[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0]];
function tokenCell(p:number,side:number,i:number):number[] {
 if(p<0) return side===0?[1+(i%2)*2,1+Math.floor(i/2)*2]:[10+(i%2)*2,10+Math.floor(i/2)*2];
 if(p<=50) return track[(p+side*26)%52];
 return side===0?[7,p-50]:[7,14-(p-50)];
}
function LudoBoard({state,onToken,active}:{state:LudoState;onToken:(i:number)=>void;active:boolean}) {
 const occupied=state.tokens.flatMap((ts,side)=>ts.map((p,i)=>({side,i,xy:tokenCell(p,side,i)})));
 return <svg className="ludo-board" viewBox="0 0 450 450" aria-label="Ludo board">
 <rect width="450" height="450" fill="#161929"/>
 {[{x:0,y:0,c:'#e65579'},{x:9,y:9,c:'#388ef7'},{x:9,y:0,c:'#ecb453'},{x:0,y:9,c:'#48bf93'}].map((q,i)=><g key={i}><rect x={q.x*30} y={q.y*30} width="180" height="180" fill={q.c} opacity=".7"/><rect x={q.x*30+24} y={q.y*30+24} width="132" height="132" rx="8" fill="#191c30"/></g>)}
 {track.map(([x,y],i)=><rect key={i} x={x*30} y={y*30} width="30" height="30" fill={[0,26].includes(i)?'#9c85fb':[8,13,21,34,39,47].includes(i)?'#737699':'#d5d8eb'} stroke="#737699" strokeWidth="1"/>)}
 {[0,1].flatMap(s=>Array.from({length:6},(_,i)=><rect key={s+'-'+i} x="210" y={(s===0?i+1:13-i)*30} width="30" height="30" fill={s===0?'#e65579':'#388ef7'} stroke="#737699"/>))}
 <path d="M180 180h90v90h-90z" fill="#9b7afa"/><path d="M180 180l45 45 45-45M180 270l45-45 45 45" fill="#526fff"/>
 {occupied.map(({side,i,xy})=><g key={side+'-'+i} role="button" tabIndex={active&&side===state.turn?0:-1} onKeyDown={e=>{if(e.key==='Enter'&&active&&side===state.turn)onToken(i);}} onClick={()=>{if(active&&side===state.turn)onToken(i);}} style={{cursor:active&&side===state.turn?'pointer':'default'}}>
 <circle cx={xy[0]*30+15+(i%2?4:-4)} cy={xy[1]*30+15+(i>1?4:-4)} r="10" fill={side===0?'#ff456e':'#268dff'} stroke="#fff" strokeWidth="2"/></g>)}
 </svg>;
}
export default function GameBoard({id,userId,request}:{id:string;userId:string;request:(b:Record<string,unknown>)=>Promise<any>}) {
 const [state,setState]=useState<GameState|null>(null),[error,setError]=useState(''),[selected,setSelected]=useState(''),[busy,setBusy]=useState(false);
 const version=useRef(-1);
 const accept=useCallback((r:{state:GameState;version:number})=>{
  if(r.version>=version.current){version.current=r.version;setState(r.state);setError('');}
 },[]);
 const load=useCallback(async()=>{try{accept(await request({action:'game',id}));}catch(e){setError((e as Error).message);}},[id,request,accept]);
 useEffect(()=>{
  void load();
  const client=gameRealtimeClient();
  const channel=client?.channel(gameTopic(id))
   .on('broadcast',{event:'updated'},()=>void load())
   .subscribe(status=>{if(status==='SUBSCRIBED')void load();});
  // Polling also catches updates missed during a disconnect.
  const t=setInterval(()=>void load(),2500);
  return()=>{clearInterval(t);if(client&&channel)void client.removeChannel(channel);};
 },[id,load]);
 async function move(m:Record<string,unknown>) {setBusy(true);try{accept(await request({action:'game',id,move:m}));setSelected('');}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 if(!state) return <p className="muted">{error||'Loading game…'}</p>;
 const active=state.players[state.turn]===userId&&!state.winner&&!(state.kind==='Chess'&&state.over)&&!busy;
 const chess=state.kind==='Chess'?new Chess(state.fen):null;
 return <div className="board-wrap"><div className="board-status"><span className="live-dot"/>{state.winner?(state.winner===userId?'You won':'Opponent won'):state.kind==='Chess'&&state.over?'Draw':active?'Your turn':'Opponent’s turn'} <span className="muted">· {state.last}</span></div>
 {chess?<div className="chess-board">{chess.board().flatMap((row,r)=>row.map((piece,c)=>{
  const sq=String.fromCharCode(97+c)+(8-r);
  return <button key={sq} className={'square '+((r+c)%2?'dark':'light')+(selected===sq?' selected':'')} aria-label={sq+(piece?' '+piece.color+piece.type:'')} onClick={()=>{
   if(!active)return;
   if(piece&&piece.color===chess.turn()){setSelected(selected===sq?'':sq);return;}
   if(selected&&chess.moves({square:selected as Square,verbose:true}).some(m=>m.to===sq)){void move({from:selected,to:sq});return;}
   setSelected('');
  }}>{piece?pieces[piece.color+piece.type]:''}</button>;
 }))}</div>:state.kind==='Ludo'?<><LudoBoard state={state} active={active&&state.die!==null} onToken={i=>{if(legalTokens(state).includes(i))void move({type:'token',index:i});}}/><div className="board-actions"><button className="primary" disabled={!active||state.die!==null} onClick={()=>void move({type:'roll'})}>Roll die</button><span>{state.die?'Rolled '+state.die+' · Select a token':'Roll a six to enter the track'}</span></div>
 {active&&state.die!==null&&<div className="board-actions" aria-label="Available tokens">{legalTokens(state).map(i=><button key={i} className="secondary" onClick={()=>void move({type:'token',index:i})}>Move token {i+1}</button>)}</div>}</>:null}
 {error&&<p className="error">{error}</p>}</div>;
}
