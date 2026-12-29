import { NextRequest, NextResponse } from 'next/server';
import { sessionClient, configured } from '@/lib/supabase';
export async function GET(req:NextRequest) {
 const code=req.nextUrl.searchParams.get('code');
 if(code&&configured()) {const c=await sessionClient();await c.auth.exchangeCodeForSession(code);}
 return NextResponse.redirect(new URL('/',req.url));
}
