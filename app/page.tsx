'use client';
import { Account, Post, useLocal, demo, fmtDur, mean, median, pct } from '@/lib/store';

export default function Painel() {
  const [accs, setAccs] = useLocal<Account[]>('accs', []);
  const [posts] = useLocal<Post[]>('posts', []);
  const now = Date.now();
  const vivas = accs.filter((a) => a.status === 'viva');
  const ban = accs.filter((a) => a.status === 'banida');
  const aguard = accs.filter((a) => a.status === 'aguardando' || a.status === 'pausada');
  const life = (a: Account) => (a.bannedAt ?? now) - a.createdAt;
  const lifes = accs.map(life);
  const ativos = new Set(posts.filter((p) => p.status !== 'erro').map((p) => p.accountId));
  const postando = vivas.filter((a) => ativos.has(a.id)).length;
  const dia = new Date(); dia.setHours(0, 0, 0, 0);
  const hoje = posts.filter((p) => p.status === 'publicado' && p.at >= +dia).length;
  const agendados = posts.filter((p) => p.status === 'agendado').length;

  const cards: [string, string, string, string][] = [
    ['Contas postando', String(postando), `de ${vivas.length} vivas`, ''],
    ['Tempo de vida (mediana)', fmtDur(median(lifes)), `média ${fmtDur(mean(lifes))}`, ''],
    ['Mortalidade confirmada', `${pct(ban.length, accs.length)}%`, `${ban.length} de ${accs.length} caíram`, 'bad'],
    ['Aguardando / pausadas', String(aguard.length), 'saíram de Vivas, não contam como banidas', 'warn'],
    ['Publicados hoje', String(hoje), 'posts que saíram', ''],
    ['Agendados', String(agendados), 'na fila', ''],
    ['Banidas', String(ban.length), 'fora do rodízio', ''],
  ];

  const forn = [...new Set(accs.map((a) => a.fornecedor))].map((f) => {
    const l = accs.filter((a) => a.fornecedor === f);
    const b = l.filter((a) => a.status === 'banida').length;
    const g = l.filter((a) => a.status === 'aguardando' || a.status === 'pausada').length;
    return { f, n: l.length, v: l.filter((a) => a.status === 'viva').length, g, b, mc: pct(b, l.length), fora: pct(b + g, l.length), vida: median(l.map(life)) };
  });
  const levas = [...new Set(accs.map((a) => a.leva))].map((n) => {
    const l = accs.filter((a) => a.leva === n);
    return { n, t: Math.min(...l.map((a) => a.createdAt)), f: l[0].fornecedor, c: l.length, v: l.filter((a) => a.status === 'viva').length, mc: pct(l.filter((a) => a.status === 'banida').length, l.length) };
  }).sort((a, b) => b.t - a.t).slice(0, 10);
  const tone = (p: number) => (p >= 70 ? 'bad' : p >= 40 ? 'warn' : 'ok');

  return (
    <div className="page">
      <h1>Painel</h1>
      <p style={{ color: 'var(--muted)', margin: '4px 0' }}>Vida das contas, mortalidade e fornecedores</p>
      {!accs.length && <div className="note">Nenhuma conta ainda. Cadastre em Contas ou <button className="btn" style={{ width: 'auto' }} onClick={() => setAccs(demo())}>carregar dados de exemplo</button></div>}
      <div className="cards">{cards.map(([t, v, s, c]) => (
        <div key={t} className={'card ' + c}><small>{t}</small><div className="v">{v}</div><small>{s}</small></div>
      ))}</div>
      <div className="grid2">
        <div className="card"><h2 style={{ fontSize: 15 }}>Fornecedores</h2>
          <table><thead><tr><th>Fornecedor</th><th>Contas</th><th>Vivas</th><th>Aguard.</th><th>Banidas</th><th>Morte</th><th>Fora</th><th>Vida</th></tr></thead>
            <tbody>{forn.map((r) => (<tr key={r.f}><td><b>{r.f}</b></td><td>{r.n}</td><td>{r.v}</td><td>{r.g}</td><td>{r.b}</td>
              <td><span className={'tag ' + tone(r.mc)}>{r.mc}%</span></td><td><span className={'tag ' + tone(r.fora)}>{r.fora}%</span></td><td>{fmtDur(r.vida)}</td></tr>))}</tbody></table>
        </div>
        <div className="card"><h2 style={{ fontSize: 15 }}>Levas recentes</h2>
          <table><thead><tr><th>Hora</th><th>Leva</th><th>Fornecedor</th><th>Contas</th><th>Vivas</th><th>Morte</th></tr></thead>
            <tbody>{levas.map((r) => (<tr key={r.n}><td>{new Date(r.t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</td><td><b>{r.n}</b></td><td>{r.f}</td><td>{r.c}</td><td>{r.v}</td><td><span className={'tag ' + tone(r.mc)}>{r.mc}%</span></td></tr>))}</tbody></table>
        </div>
      </div>
    </div>
  );
}
