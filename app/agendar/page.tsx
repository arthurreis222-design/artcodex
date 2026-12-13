'use client';
import { useEffect, useState } from 'react';
import { Account, Media, Post, mediaAll, toLocalInput, uid, useLocal } from '@/lib/store';

export default function Agendar() {
  const [accs] = useLocal<Account[]>('accs', []);
  const [posts, setPosts] = useLocal<Post[]>('posts', []);
  const [media, setMedia] = useState<(Media & { url: string })[]>([]);
  const [type, setType] = useState<'reel' | 'story'>('reel');
  const [mid, setMid] = useState(''); const [caption, setCaption] = useState('');
  const [sel, setSel] = useState<string[]>([]);
  const [start, setStart] = useState(toLocalInput(Date.now() + 10 * 6e4));
  const [gap, setGap] = useState(5); const [jitter, setJitter] = useState(true);
  const [useLink, setUseLink] = useState(false);
  const [link, setLink] = useState({ text: 'Saiba mais', url: '', x: 0.5, y: 0.75, scale: 1 });

  useEffect(() => { mediaAll().then((l) => setMedia(l.map((m) => ({ ...m, url: URL.createObjectURL(m.blob) })))); }, []);
  const vivas = accs.filter((a) => a.status === 'viva');
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const m = media.find((x) => x.id === mid);

  function agendar() {
    if (!m || !sel.length) return;
    const t0 = new Date(start).getTime();
    const novos = sel.map((accountId, i): Post => ({
      id: uid(), type, mediaId: m.id, mediaName: m.name, caption, accountId, status: 'agendado',
      at: t0 + i * gap * 6e4 + (jitter ? Math.round((Math.random() * 2 - 1) * 2 * 6e4) : 0),
      link: type === 'story' && useLink ? link : undefined,
    }));
    setPosts((l) => [...l, ...novos]);
  }
  const user = (id: string) => accs.find((a) => a.id === id)?.user ?? '?';

  return (
    <div className="page"><h1>Agendar</h1>
      <div className="grid2" style={{ marginTop: 14 }}>
        <div className="card form">
          <div className="row">
            <button className={'btn' + (type === 'reel' ? ' on' : '')} onClick={() => setType('reel')}>Reel</button>
            <button className={'btn' + (type === 'story' ? ' on' : '')} onClick={() => setType('story')}>Story</button>
          </div>
          <label>Material</label>
          <div className="media" style={{ maxHeight: 260, overflow: 'auto' }}>
            {media.filter((x) => type === 'reel' ? x.kind === 'video' : true).map((x) => (
              <div key={x.id} className={'m' + (x.id === mid ? ' on' : '')} onClick={() => setMid(x.id)}>
                {x.kind === 'video' ? <video src={x.url} muted /> : <img src={x.url} alt="" />}<span>{x.name}</span></div>))}
          </div>
          {!media.length && <p className="hint">Suba material na Biblioteca primeiro.</p>}
          {type === 'reel' && <><label>Legenda</label><textarea rows={3} value={caption} onChange={(e) => setCaption(e.target.value)} /></>}
          {type === 'story' && <>
            <label style={{ display: 'flex', gap: 8 }}><input type="checkbox" checked={useLink} onChange={(e) => setUseLink(e.target.checked)} /> Colocar link na imagem</label>
            {useLink && <>
              <input type="text" value={link.text} onChange={(e) => setLink({ ...link, text: e.target.value })} />
              <label>Endereço (URL)</label>
              <input type="text" placeholder="https://..." value={link.url} onChange={(e) => setLink({ ...link, url: e.target.value })} />
              <label>Tamanho</label><input type="range" min={0.4} max={3.5} step={0.01} value={link.scale} onChange={(e) => setLink({ ...link, scale: +e.target.value })} />
              <label>Horizontal</label><input type="range" min={0} max={1} step={0.005} value={link.x} onChange={(e) => setLink({ ...link, x: +e.target.value })} />
              <label>Vertical</label><input type="range" min={0} max={1} step={0.005} value={link.y} onChange={(e) => setLink({ ...link, y: +e.target.value })} />
              <p className="hint">Use a página “Link nos Stories” para ver a posição exata.</p></>}
          </>}
        </div>
        <div className="card form">
          <label>Contas ({sel.length} de {vivas.length} vivas)</label>
          <div className="row"><button className="btn" onClick={() => setSel(vivas.map((a) => a.id))}>Todas vivas</button><button className="btn" onClick={() => setSel([])}>Limpar</button></div>
          <div className="accs">{vivas.map((a) => (<label key={a.id}><input type="checkbox" checked={sel.includes(a.id)} onChange={() => toggle(a.id)} />@{a.user} <small style={{ color: 'var(--muted)' }}>{a.fornecedor}</small></label>))}</div>
          <label>Início</label><input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
          <label>Intervalo entre contas (min)</label><input type="number" min={0} value={gap} onChange={(e) => setGap(+e.target.value)} />
          <label style={{ display: 'flex', gap: 8 }}><input type="checkbox" checked={jitter} onChange={(e) => setJitter(e.target.checked)} /> Variar o horário de cada conta em até 2 min</label>
          <button className="btn main" onClick={agendar} disabled={!m || !sel.length}>Agendar em {sel.length} contas</button>
        </div>
      </div>
      <div className="card" style={{ marginTop: 16 }}><h2 style={{ fontSize: 15 }}>Fila ({posts.length})</h2>
        <table><thead><tr><th>Quando</th><th>Conta</th><th>Tipo</th><th>Material</th><th>Link</th><th>Status</th><th /></tr></thead>
          <tbody>{[...posts].sort((a, b) => a.at - b.at).map((p) => (<tr key={p.id}>
            <td>{new Date(p.at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</td><td>@{user(p.accountId)}</td><td>{p.type}</td><td>{p.mediaName}</td><td>{p.link ? (<a href={p.link.url || undefined} target="_blank" rel="noreferrer">{p.link.text}</a>) : '-'}</td>
            <td><span className="tag warn">{p.status}</span></td><td><button className="btn" onClick={() => setPosts((l) => l.filter((x) => x.id !== p.id))}>×</button></td></tr>))}</tbody></table>
      </div>
      <div className="note">A publicação automática pela API do Instagram ainda não está ligada: os posts ficam na fila como “agendado”.</div>
    </div>
  );
}
