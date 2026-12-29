import type { Metadata } from 'next';
import './globals.css';
export const metadata:Metadata={title:'X MATCH — Play • Compete • Win',description:'Free competitive gaming tournaments every 10 minutes.'};
export default function Layout({children}:{children:React.ReactNode}) {return <html lang="en"><body>{children}</body></html>;}
