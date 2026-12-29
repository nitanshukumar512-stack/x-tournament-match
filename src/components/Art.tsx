'use client';
import {useId} from 'react';
import {gameInfo,type Game} from '@/lib/types';
const paths:Record<string,React.ReactNode>={
 grid:<><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
 trophy:<><path d="M8 3h8v7a4 4 0 0 1-8 0zM8 5H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4M12 14v5m-5 2h10"/></>,
 calendar:<><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h3m3 0h3"/></>,
 chart:<><path d="M4 20h17M7 16v-5m5 5V5m5 11V8"/></>,
 user:<><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></>,
 settings:<><path d="M12 3l2 3 4-1 1 4 3 3-3 2-1 5-4-1-2 3-3-3-4 1-1-5-2-2 3-3 1-4 4 1z"/><circle cx="12" cy="12" r="3"/></>,
 bolt:<path d="M13 2L4 14h7l-1 8 10-13h-7z"/>,
 clock:<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
 arrow:<path d="M4 12h15m-6-6 6 6-6 6"/>,
 users:<><circle cx="9" cy="8" r="3"/><path d="M2 20v-2a7 7 0 0 1 14 0v2m1-15a3 3 0 0 1 0 6m2 3a6 6 0 0 1 3 6"/></>,
 menu:<path d="M3 6h18M3 12h18M3 18h18"/>,
 close:<path d="M5 5l14 14M19 5L5 19"/>,
 shield:<><path d="M12 2l8 4v6c0 5-4 8-8 10-4-2-8-5-8-10V6z"/><path d="M8 12l3 3 5-6"/></>,
 game:<><path d="M7 7h10c3 0 4 3 5 9 1 5-3 6-6 1H8c-3 5-7 4-6-1 1-6 2-9 5-9zM7 10v5m-2-2h5"/><circle cx="16" cy="11" r="1"/><circle cx="19" cy="14" r="1"/></>
};
export function Icon({name,size=20}:{name:string;size?:number}) {return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;}
export function Brand() {return <span className="brand"><svg viewBox="0 0 44 44" aria-hidden="true"><defs><linearGradient id="brandg" x2="1" y2="1"><stop stopColor="#e1c5ff"/><stop offset=".48" stopColor="#a855f7"/><stop offset="1" stopColor="#467bff"/></linearGradient></defs><path fill="url(#brandg)" d="M2 5h12l9 11L33 5h10L28 22l15 17H30L21 28 11 39H1l15-17z"/><path fill="#fff" opacity=".65" d="M3 5h11l9 11-4 4z"/></svg><span>X<span className="brand-match">MATCH</span></span></span>;}
export function HeroArt() {return <svg className="hero-art" viewBox="0 0 650 330" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
 <defs>
  <linearGradient id="hx" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f2d5ff"/><stop offset=".19" stopColor="#ce84ff"/><stop offset=".48" stopColor="#8438ff"/><stop offset=".76" stopColor="#5365ff"/><stop offset="1" stopColor="#29d5ff"/></linearGradient>
  <linearGradient id="edge" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#f5baff"/><stop offset=".5" stopColor="#7235ed"/><stop offset="1" stopColor="#39d9ff"/></linearGradient>
  <radialGradient id="glow"><stop stopColor="#763aff" stopOpacity=".72"/><stop offset="1" stopColor="#4829bf" stopOpacity="0"/></radialGradient>
  <filter id="blur"><feGaussianBlur stdDeviation="11"/></filter>
  <pattern id="dots" width="23" height="23" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#af8dff" opacity=".4"/></pattern>
 </defs>
 <ellipse cx="370" cy="159" rx="270" ry="155" fill="url(#glow)"/>
 <path d="M70 0h580v330H70z" fill="url(#dots)" opacity=".48"/>
 <g fill="none" stroke="#7858cc" opacity=".38"><path d="M0 255h650M0 278h650M0 307h650M90 330l210-75m-95 75 120-75m-12 75 45-75m67 75-42-75m165 75-135-75m250 75-214-75"/><path d="M90 36l82 0 41 45m310-54h87l40 44M70 200l58-58h49m341 81 57-57h75"/></g>
 <g fill="none" stroke="#9e6dff" opacity=".35"><path d="M160 74l42-45h101m208 205 49-50h75"/><path d="M195 113l-32 33m380-54 46-47"/></g>
 <path d="M230 39h91l64 77 71-77h80L419 165l116 125h-94l-67-81-76 81h-81l117-126z" fill="#8d46ff" opacity=".8" filter="url(#blur)"/>
 <path d="M230 48h85l68 80 70-80h79L416 172l112 116h-86l-70-80-74 80h-82l117-119z" fill="#261550" stroke="#5e38b9" strokeWidth="4" transform="translate(5 9)"/>
 <path d="M230 39h86l68 81 71-81h81L418 164l113 121h-88l-70-82-75 82h-83l118-124z" fill="url(#hx)" stroke="url(#edge)" strokeWidth="2"/>
 <path d="M230 39h86l68 81-14 17-66-82h-59z" fill="#f3c9ff" opacity=".65"/>
 <path d="M455 39h81l-23 23h-48l-73 79-8-21z" fill="#d2b0ff" opacity=".5"/>
 <path d="M215 285h83l75-82-12-15-75 80h-55z" fill="#6335dc" opacity=".7"/>
 <path d="M443 285h88l-113-121-11 13 102 106z" fill="#4acbff" opacity=".52"/>
 <g fill="#bfa5ff"><circle cx="182" cy="53" r="2"/><circle cx="563" cy="103" r="2"/><circle cx="202" cy="220" r="2"/><circle cx="592" cy="57" r="2"/></g>
 <path d="M168 91l24-24m355 151 22-22M186 255l14-14" stroke="#47baff" strokeWidth="3"/>
 </svg>;}
export function GameArt({game}:{game:Game}) {
 const id=useId().replace(/:/g,''); const c=gameInfo[game].color;
 return <svg className="game-art" viewBox="0 0 220 105" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
 <defs><radialGradient id={id+'g'}><stop stopColor={c} stopOpacity=".48"/><stop offset="1" stopColor={c} stopOpacity=".04"/></radialGradient><linearGradient id={id+'m'} x2=".8" y2="1"><stop stopColor="#fff" stopOpacity=".95"/><stop offset=".35" stopColor={c}/><stop offset="1" stopColor={c} stopOpacity=".4"/></linearGradient></defs>
 <rect width="220" height="105" fill={'url(#'+id+'g)'}/>
 <g stroke={c} opacity=".19" fill="none"><path d="M0 85h220M0 98h220M10 105l65-30m-15 30 30-30m35 30-9-30m59 30-38-30m83 30-60-30M0 29l30-20h44m90 80 35-35h21"/></g>
 <g transform="translate(75 5)" fill={'url(#'+id+'m)'} stroke={c} strokeWidth="1.5" strokeLinejoin="round">
 {game==='BGMI'?<><path d="M8 50C7 27 22 12 43 12c22 0 36 16 35 37l-11 8H13z"/><path d="M13 48l51-5 15 8-9 13-13 2-5 15H25l-4-16-10-6z" fill="#32231d"/><path d="M14 47l51-6 14 8-4 7-62 3z"/><path d="M31 64h27l-6 13H33z"/><path d="M22 31c5-10 12-15 23-17" fill="none" stroke="#fff0c8" strokeWidth="3"/></>:
 game==='Free Fire'?<><path d="M45 6c8 22 22 24 25 44 4 18-9 33-28 35-21-1-32-13-30-30 1-13 11-23 19-33-2 17 4 22 7 24 10-13 11-23 7-40z"/><path d="M46 41c1 14 14 20 12 30-2 8-9 12-17 12-11-1-16-10-13-19 3-7 9-12 11-18 0 12 3 15 5 17 4-8 4-14 2-22z" fill="#ffdc96"/></>:
 game==='Chess'?<><path d="M17 79h52l-4-9H22zM23 66h40l-4-8H28zM30 58c1-11 5-18 13-24l-13 7-13-4 4-12 16-12 6-9 5 11c17 4 24 19 18 43z"/><circle cx="34" cy="25" r="2.5" fill="#211536" stroke="none"/><path d="M49 18c10 7 14 18 11 32" fill="none" stroke="#e9d5ff" strokeWidth="3"/></>:
 game==='Ludo'?<><g transform="rotate(-12 43 45)"><rect x="10" y="13" width="66" height="66" rx="8"/><rect x="15" y="18" width="23" height="23" rx="3" fill="#ba83ff"/><rect x="48" y="18" width="23" height="23" rx="3" fill="#ff8297"/><rect x="15" y="51" width="23" height="23" rx="3" fill="#4ed5ff"/><rect x="48" y="51" width="23" height="23" rx="3" fill="#78e4b5"/><path d="M39 18h8v24h24v8H47v24h-8V50H15v-8h24z" fill="#dbf3ff"/></g></>:
 <><path d="M43 8l9 25 25 10-25 10-9 26-10-26-25-10 25-10z"/><path d="M43 22v44M20 43h46" fill="none" stroke="#d1fae5"/></>}
 </g></svg>;
}
