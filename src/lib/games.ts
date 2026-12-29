import { Chess } from 'chess.js';
import { randomInt } from 'node:crypto';
import { legalTokens } from './ludo';
export { legalTokens } from './ludo';
export type LudoState = { kind:'Ludo'; players:string[]; tokens:number[][]; turn:number; die:number|null; winner:string|null; last:string };
export type ChessState = { kind:'Chess'; players:string[]; fen:string; pgn:string; turn:number; winner:string|null; over:boolean; last:string };
export type GameState = LudoState | ChessState;
export function initialGame(kind:'Chess'|'Ludo',players:string[]):GameState {
 if(kind==='Chess') return {kind,players,fen:new Chess().fen(),pgn:'',turn:0,winner:null,over:false,last:'White to move'};
 return {kind,players,tokens:[[-1,-1,-1,-1],[-1,-1,-1,-1]],turn:0,die:null,winner:null,last:'Roll the die to begin'};
}
// Token progress -1 is the yard, 0..50 the shared track, 51..56 the home lane.
export const safeSquares = new Set([0,8,13,21,26,34,39,47]);
export function applyGame(s:GameState,user:string,action:Record<string,unknown>):GameState {
 if(s.winner || (s.kind==='Chess' && s.over)) throw Error('Game has ended');
 if(s.players[s.turn]!==user) throw Error('Wait for your turn');
 if(s.kind==='Chess') {
  const board=new Chess();
  if(s.pgn) board.loadPgn(s.pgn);
  if(typeof action.from!=='string'||typeof action.to!=='string') throw Error('Choose a move');
  const move=board.move({from:action.from,to:action.to,promotion:'q'});
  if(!move) throw Error('Illegal move');
  const over=board.isGameOver();
  return {...s,fen:board.fen(),pgn:board.pgn(),turn:board.turn()==='w'?0:1,over,winner:board.isCheckmate()?user:null,last:move.san};
 }
 const next=structuredClone(s);
 if(action.type==='roll') {
  if(s.die!==null) throw Error('Move a token first');
  next.die=randomInt(1,7); next.last='Rolled '+next.die;
  if(!legalTokens(next).length) {next.turn=1-s.turn;next.die=null;next.last+=' · No moves';}
  return next;
 }
 if(action.type!=='token'||typeof action.index!=='number'||!legalTokens(s).includes(action.index)) throw Error('Illegal token move');
 const i=action.index, old=s.tokens[s.turn][i], die=s.die!;
 const pos=old===-1?0:old+die; next.tokens[s.turn][i]=pos;
 let captured=false;
 if(pos<=50) {
  const square=(pos+s.turn*26)%52;
  if(!safeSquares.has(square)) next.tokens[1-s.turn]=next.tokens[1-s.turn].map(p=>{
   if(p>=0&&p<=50&&(p+(1-s.turn)*26)%52===square){captured=true;return -1;}return p;
  });
 }
 next.last=captured?'Captured a token':'Moved token '+(i+1);
 if(next.tokens[s.turn].every(p=>p===56)) next.winner=user;
 next.turn=(die===6||captured||pos===56)?s.turn:1-s.turn; next.die=null;
 return next;
}
