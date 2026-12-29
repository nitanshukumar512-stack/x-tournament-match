export const games = ['BGMI', 'Free Fire', 'Chess', 'Ludo', 'Other Games'] as const;
export type Game = typeof games[number];
export type Tournament = { id:string; game:Game; title:string; starts_at:string; ends_at:string; capacity:number; status:'scheduled'|'cancelled'|'completed'; joined:number; description:string };
export type Profile = { id:string; username:string; role:'user'|'admin'; points:number; banned:boolean };
export type Entry = { tournament_id:string; user_id:string; joined_at:string; rank:number|null; points:number; tournaments?:Tournament };
export const gameInfo:Record<Game,{short:string; color:string; mode:string}> = {
  BGMI:{short:'BG',color:'#f4a340',mode:'External game'},
  'Free Fire':{short:'FF',color:'#ff5d74',mode:'External game'},
  Chess:{short:'♞',color:'#a78bfa',mode:'Play online'},
  Ludo:{short:'✣',color:'#38bdf8',mode:'Play online'},
  'Other Games':{short:'✦',color:'#34d399',mode:'External game'}
};
export function phase(t:Tournament, now=Date.now()) { return t.status==='cancelled'?'Cancelled':t.status==='completed'||now>=Date.parse(t.ends_at)?'Ended':now>=Date.parse(t.starts_at)?'Live':'Upcoming'; }
