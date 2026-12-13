import { NextResponse } from 'next/server';
import { IG_AUTH_URL, SCOPES, redirectUri } from '@/lib/instagram';

export async function GET() {
  const appId = process.env.META_APP_ID;
  if (!appId) return NextResponse.json({ error: 'META_APP_ID não configurado em .env.local' }, { status: 500 });
  const state = crypto.randomUUID();
  const url = new URL(IG_AUTH_URL);
  url.searchParams.set('client_id', appId);
  url.searchParams.set('redirect_uri', redirectUri());
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', SCOPES);
  url.searchParams.set('state', state);
  const res = NextResponse.redirect(url.toString());
  res.cookies.set('ig_oauth_state', state, { httpOnly: true, maxAge: 300, path: '/' });
  return res;
}
