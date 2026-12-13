import { NextRequest, NextResponse } from 'next/server';
import { IG_GRAPH, IG_TOKEN_URL, redirectUri } from '@/lib/instagram';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const error = sp.get('error_description') || sp.get('error');
  if (error) return html(`Autorização recusada: ${error}`);

  const code = sp.get('code');
  const state = sp.get('state');
  const savedState = req.cookies.get('ig_oauth_state')?.value;
  if (!code) return html('Faltou o código de autorização na volta da Meta.');
  if (!state || state !== savedState) return html('State não confere — reinicie a conexão pela tela de Conexões.');

  const appId = process.env.META_APP_ID!, appSecret = process.env.META_APP_SECRET!;

  // 1) troca o código por um token de curta duração
  const form = new URLSearchParams({
    client_id: appId, client_secret: appSecret, grant_type: 'authorization_code',
    redirect_uri: redirectUri(), code,
  });
  const shortRes = await fetch(IG_TOKEN_URL, { method: 'POST', body: form });
  const short = await shortRes.json();
  if (!shortRes.ok) return html(`Erro ao trocar o código: ${JSON.stringify(short)}`);

  // 2) troca pelo token de longa duração (~60 dias)
  const longUrl = new URL(`${IG_GRAPH}/access_token`);
  longUrl.searchParams.set('grant_type', 'ig_exchange_token');
  longUrl.searchParams.set('client_secret', appSecret);
  longUrl.searchParams.set('access_token', short.access_token);
  const longRes = await fetch(longUrl.toString());
  const long = await longRes.json();
  if (!longRes.ok) return html(`Erro ao gerar o token de longa duração: ${JSON.stringify(long)}`);

  // 3) dados básicos da conta
  const meUrl = new URL(`${IG_GRAPH}/me`);
  meUrl.searchParams.set('fields', 'user_id,username');
  meUrl.searchParams.set('access_token', long.access_token);
  const meRes = await fetch(meUrl.toString());
  const me = await meRes.json();

  const connection = {
    id: crypto.randomUUID(),
    username: me.username ?? '(desconhecido)',
    userId: String(me.user_id ?? short.user_id ?? ''),
    accessToken: long.access_token,
    tokenType: 'long' as const,
    expiresAt: Date.now() + (long.expires_in ?? 5184000) * 1000,
    connectedAt: Date.now(),
  };

  return html(
    `Conta @${connection.username} conectada. Volte para a tela de Conexões — o token foi passado para salvar no navegador.`,
    connection,
  );
}

function html(message: string, connection?: unknown) {
  const body = `<!doctype html><html lang="pt-BR"><body style="font-family:system-ui;background:#0a0a0f;color:#e8e8ee;padding:40px">
    <p>${message}</p>
    ${connection ? `<script>
      try {
        const c = ${JSON.stringify(connection)};
        const key = 'ig_connections';
        const cur = JSON.parse(localStorage.getItem(key) || '[]');
        localStorage.setItem(key, JSON.stringify([...cur.filter(x => x.userId !== c.userId), c]));
      } catch (e) {}
      setTimeout(() => { window.location.href = '/conexoes'; }, 1200);
    </script>` : ''}
  </body></html>`;
  return new NextResponse(body, { headers: { 'content-type': 'text/html; charset=utf-8' } });
}
