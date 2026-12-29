import test from 'node:test';
import assert from 'node:assert/strict';
import {applyGame,initialGame,legalTokens,type LudoState,type ChessState} from '../src/lib/games.ts';
import {phase,type Tournament} from '../src/lib/types.ts';
import {readPages} from '../src/lib/pagination.ts';
test('tournament phases respect start, end and cancellation',()=>{
 const t={status:'scheduled',starts_at:'2026-01-01T00:00:00Z',ends_at:'2026-01-01T00:10:00Z'} as Tournament;
 const start=Date.parse(t.starts_at),end=Date.parse(t.ends_at);
 assert.equal(phase(t,start-1),'Upcoming');assert.equal(phase(t,start),'Live');assert.equal(phase(t,end),'Ended');
 assert.equal(phase({...t,status:'cancelled'},start),'Cancelled');
});
test('an organizer can finish a live tournament before its scheduled end',()=>{
 const t={status:'completed',starts_at:'2026-01-01T00:00:00Z',ends_at:'2026-01-01T00:10:00Z'} as Tournament;
 assert.equal(phase(t,Date.parse('2026-01-01T00:03:00Z')),'Ended');
});
test('chess enforces turns and legal moves',()=>{
 const s=initialGame('Chess',['a','b']) as ChessState;
 assert.throws(()=>applyGame(s,'b',{from:'e2',to:'e4'}));
 assert.throws(()=>applyGame(s,'a',{from:'e2',to:'e5'}));
 const next=applyGame(s,'a',{from:'e2',to:'e4'}) as ChessState;
 assert.equal(next.turn,1);assert.equal(next.last,'e4');assert.ok(next.pgn.includes('e4'));
});
test('chess recognizes checkmate',()=>{
 let s=initialGame('Chess',['a','b']);
 for(const [u,from,to] of [['a','f2','f3'],['b','e7','e5'],['a','g2','g4'],['b','d8','h4']]) s=applyGame(s,u,{from,to});
 assert.equal(s.winner,'b');assert.equal((s as ChessState).over,true);
});
test('ludo requires a six to leave the yard and enforces exact finish',()=>{
 const s=initialGame('Ludo',['a','b']) as LudoState;
 assert.deepEqual(legalTokens({...s,die:5}),[]);
 assert.deepEqual(legalTokens({...s,die:6}),[0,1,2,3]);
 const next=applyGame({...s,die:6},'a',{type:'token',index:0}) as LudoState;
 assert.equal(next.tokens[0][0],0);assert.equal(next.turn,0);assert.equal(next.die,null);
 assert.deepEqual(legalTokens({...s,tokens:[[55,56,-1,-1],s.tokens[1]],die:2}),[]);
 assert.throws(()=>applyGame(s,'b',{type:'roll'}));
});
test('ludo captures on unsafe squares and finishes',()=>{
 const s=initialGame('Ludo',['a','b']) as LudoState;
 const capture=applyGame({...s,tokens:[[0,-1,-1,-1],[27,-1,-1,-1]],die:1},'a',{type:'token',index:0}) as LudoState;
 assert.equal(capture.tokens[1][0],-1);
 const win=applyGame({...s,tokens:[[56,56,56,55],[-1,-1,-1,-1]],die:1},'a',{type:'token',index:3});
 assert.equal(win.winner,'a');
});
test('chess preserves repetition history across turns',()=>{
 let s=initialGame('Chess',['a','b']);
 for(let i=0;i<2;i++) {
  for(const [u,from,to] of [['a','g1','f3'],['b','g8','f6'],['a','f3','g1'],['b','f6','g8']]) s=applyGame(s,u,{from,to});
 }
 assert.equal((s as ChessState).over,true);
 assert.equal(s.winner,null);
});
test('pagination handles a database response limit smaller than the request',async()=>{
 const source=[1,2,3,4,5];
 const rows=await readPages(async(start)=>({data:source.slice(start,start+2),error:null}));
 assert.deepEqual(rows,source);
});
test('pagination propagates database errors',async()=>{
 await assert.rejects(readPages(async()=>({data:null,error:{message:'Unavailable'}})),/Unavailable/);
});
test('ludo keeps opponents on safe squares and rejects unavailable tokens',()=>{
 const s=initialGame('Ludo',['a','b']) as LudoState;
 // Player zero moves to global square 8, which is safe.
 const next=applyGame({...s,tokens:[[7,-1,-1,-1],[34,-1,-1,-1]],die:1},'a',{type:'token',index:0}) as LudoState;
 assert.equal(next.tokens[1][0],34);
 assert.equal(next.turn,1);
 assert.throws(()=>applyGame({...s,die:3},'a',{type:'token',index:0}),/Illegal token/);
 assert.throws(()=>applyGame({...s,die:6},'a',{type:'roll'}),/Move a token first/);
});
test('ludo only offers tokens that can reach home exactly',()=>{
 const s=initialGame('Ludo',['a','b']) as LudoState;
 assert.deepEqual(legalTokens({...s,tokens:[[53,55,56,-1],s.tokens[1]],die:2}),[0]);
});
