'use client';
import { useEffect, useState } from 'react';
import { Media, mediaAll, mediaDel, mediaPut, uid } from '@/lib/store';

export default function Biblioteca() {
  const [items, setItems] = useState<(Media & { url: string })[]>([]);
  const load = async () => setItems((await mediaAll()).sort((a, b) => b.added - a.added).map((m) => ({ ...m, url: URL.createObjectURL(m.blob) })));
  useEffect(() => { load(); }, []);
  async function up(files: FileList | null) {
    if (!files) return;
    for (const f of Array.from(files)) await mediaPut({ id: uid(), name: f.name, kind: f.type.startsWith('video') ? 'video' : 'image', blob: f, added: Date.now() });
    load();
  }
  return (
    <div className="page"><h1>Biblioteca</h1>
      <p className="hint">Vídeos e fotos ficam salvos neste navegador.</p>
      <input type="file" accept="image/*,video/*" multiple onChange={(e) => up(e.target.files)} style={{ margin: '12px 0' }} />
      <div className="media">{items.map((m) => (
        <div className="m" key={m.id}>
          {m.kind === 'video' ? <video src={m.url} muted /> : <img src={m.url} alt="" />}
          <span>{m.name}</span>
          <button className="x" onClick={async () => { await mediaDel(m.id); load(); }}>×</button>
        </div>))}</div>
      {!items.length && <p className="hint">Biblioteca vazia.</p>}
    </div>
  );
}
