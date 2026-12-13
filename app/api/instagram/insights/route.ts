import { NextRequest, NextResponse } from 'next/server';
import { fetchReelViews } from '@/lib/instagram';

export async function POST(req: NextRequest) {
  const { igMediaId, accessToken } = await req.json();
  if (!igMediaId || !accessToken) return NextResponse.json({ error: 'igMediaId e accessToken são obrigatórios' }, { status: 400 });
  try {
    const views = await fetchReelViews(igMediaId, accessToken);
    return NextResponse.json({ views });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Erro desconhecido' }, { status: 500 });
  }
}
