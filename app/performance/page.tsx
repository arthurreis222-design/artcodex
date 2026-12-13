'use client';
import { useState } from 'react';
import { Account, Post, mean, median, useLocal } from '@/lib/store';
import type { Connection } from '@/lib/instagram';

function Stars({ n }: { n: number }) {
  return <span style={{ color: '#f5b942' }}>{'★'.repeat(n)}{'☆'.repeat(5 - n)}</span>;
}

export default function Performance() {
  const [accs] = useLocal<Account[]>('accs', []);
  const [posts, setPosts] = useLocal<Post[]>('posts', []);
  const [conns] = useLocal<Connection[]>('ig_connections', []);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState('');

  const setField = (id: string, patch: Partial<Post>) => setPosts((l) => l.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const connFor = (accountId: string) => {
    const a = accs.find((x) => x.id === accountId);
    return a ? conns.find((c) => c.username.toLowerCase() === a.user.toLowerCase()) : undefined;
  };

  async function buscarViews(p: Post) {
    const conn = connFor(p.accountId);
    if (!p.igMediaId) { setMsg('Cole o ID da mídia do Instagram antes de buscar.'); return; }
    if (!conn) { setMsg('Essa conta ainda não está conectada em Conexões.'); return; }
    setBusy(p.id); setMsg('');
    try {
      const res = await fetch('/api/instagram/insights', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ igMediaId: p.igMediaId, accessToken: conn.accessToken }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setField(p.id, { views: data.views, viewsUpdatedAt: Date.now(), status: 'publicado' });
    } catch (e) { setMsg(e instanceof Error ? e.message : 'Erro ao buscar views'); }
    setBusy(null);
  }

  async function buscarTodas() {
    const alvo = reels.filter((p) => p.igMediaId && connFor(p.accountId));
    for (const p of alvo) { await buscarViews(p); await new Promise((r) => setTimeout(r, 300)); }
  }

  const reels = posts.filter((p) => p.type === 'reel');
  const byAcc = accs.map((a) => {
    const rs = reels.filter((p) => p.accountId === a.id && p.status === 'publicado');
    const views = rs.map((p) => p.views ?? 0);
    const total = views.reduce((x, y) => x + y, 0);
    return { a, count: rs.length, total, med: median(views), best: Math.max(0, ...views) };
  }).filter((r) => r.count > 0).sort((a, b) => b.total - a.total);

  const geral = median(byAcc.map((r) => r.med).filter(Boolean));
  const linha = (med: number) => { if (!geral) return 3; const r = med / geral; return r >= 1.8 ? 5 : r >= 1.2 ? 4 : r >= 0.6 ? 3 : r >= 0.3 ? 2 : 1; };
  const porConta = (id: string) => accs.find((a) => a.id === id)?.user ?? '?';

  return (
    <div className="page"><h1>Performance dos Reels</h1>
      <p className="hint">As views vêm da API do Instagram, pelo token da conta conectada em Conexões, a partir do ID da mídia do Reel.</p>
      <button className="btn main" style={{ width: 'auto', marginTop: 10 }} onClick={buscarTodas}>Atualizar todas as views</button>
      {msg && <div className="note">{msg}</div>}

      <div className="card" style={{ marginTop: 14 }}>
        <h2 style={{ fontSize: 15 }}>Views por conta</h2>
        <table><thead><tr><th>Conta</th><th>Fornecedor</th><th>Reels</th><th>Views total</th><th>Mediana por reel</th><th>Melhor reel</th><th>Desempenho</th></tr></thead>
          <tbody>{byAcc.map((r) => (<tr key={r.a.id}>
            <td>@{r.a.user}</td><td>{r.a.fornecedor}</td><td>{r.count}</td>
            <td>{r.total.toLocaleString('pt-BR')}</td><td>{Math.round(r.med).toLocaleString('pt-BR')}</td>
            <td>{r.best.toLocaleString('pt-BR')}</td><td><Stars n={linha(r.med)} /></td>
          </tr>))}</tbody></table>
        {!byAcc.length && <p className="hint">Nenhum reel com views ainda.</p>}
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h2 style={{ fontSize: 15 }}>Reels</h2>
        <table><thead><tr><th>Quando</th><th>Conta</th><th>Material</th><th>ID da mídia</th><th>Views</th><th>Atualizado</th><th /></tr></thead>
          <tbody>{[...reels].sort((a, b) => b.at - a.at).map((p) => (<tr key={p.id}>
            <td>{new Date(p.at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</td>
            <td>@{porConta(p.accountId)} {!connFor(p.accountId) && <small style={{ color: 'var(--muted)' }}>(não conectada)</small>}</td>
            <td>{p.mediaName}</td>
            <td><input type="text" placeholder="17895..." value={p.igMediaId ?? ''} onChange={(e) => setField(p.id, { igMediaId: e.target.value })} style={{ width: 160 }} /></td>
            <td>{(p.views ?? 0).toLocaleString('pt-BR')}</td>
            <td>{p.viewsUpdatedAt ? new Date(p.viewsUpdatedAt).toLocaleTimeString('pt-BR') : '-'}</td>
            <td><button className="btn" disabled={busy === p.id} onClick={() => buscarViews(p)}>{busy === p.id ? '...' : 'Buscar'}</button></td>
          </tr>))}</tbody></table>
        {!reels.length && <p className="hint">Nenhum reel agendado ainda.</p>}
      </div>
    </div>
  );
}
