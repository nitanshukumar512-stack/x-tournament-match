import type { LudoState } from './games';

export function legalTokens(s:LudoState):number[] {
 if(!s.die) return [];
 return s.tokens[s.turn].flatMap((p,i)=>((p===-1 && s.die===6)||(p>=0 && p+s.die!<=56))?[i]:[]);
}
