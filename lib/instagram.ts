export const IG_AUTH_URL = 'https://www.instagram.com/oauth/authorize';
export const IG_TOKEN_URL = 'https://api.instagram.com/oauth/access_token';
export const IG_GRAPH = 'https://graph.instagram.com';

export const SCOPES = [
  'instagram_business_basic',
  'instagram_business_content_publish',
  'instagram_business_manage_insights',
].join(',');

export function redirectUri() {
  return `${process.env.NEXT_PUBLIC_BASE_URL}/api/instagram/callback`;
}

export type Connection = {
  id: string;
  username: string;
  userId: string;
  accessToken: string;
  tokenType: 'short' | 'long';
  expiresAt: number;
  connectedAt: number;
};

export async function fetchReelViews(igMediaId: string, accessToken: string): Promise<number> {
  const url = new URL(`${IG_GRAPH}/${igMediaId}/insights`);
  url.searchParams.set('metric', 'views');
  url.searchParams.set('access_token', accessToken);
  const res = await fetch(url.toString());
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || 'Falha ao buscar insights');
  const v = data?.data?.find((d: { name: string }) => d.name === 'views');
  return v?.total_value ?? v?.values?.[0]?.value ?? 0;
}
