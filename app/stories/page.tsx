'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

type Theme = 'claro' | 'escuro' | 'destaque';
type Sticker = { text: string; url: string; x: number; y: number; scale: number; theme: Theme };
type Item = { id: string; name: string; src: string; img: HTMLImageElement; sticker: Sticker };

const W = 1080, H = 1920;
const SAFE_TOP = 250, SAFE_BOTTOM = 340; // áreas cobertas pela interface do Instagram
const DEFAULT: Sticker = { text: 'Saiba mais', url: '', x: 0.5, y: 0.75, scale: 1, theme: 'claro' };
const THEMES: Record<Theme, { bg: string; fg: string }> = {
  claro: { bg: '#ffffff', fg: '#111111' },
  escuro: { bg: '#161616', fg: '#ffffff' },
  destaque: { bg: '#3b82f6', fg: '#ffffff' },
};

function measure(ctx: CanvasRenderingContext2D, s: Sticker) {
  const fs = 44 * s.scale;
  ctx.font = `700 ${fs}px system-ui, -apple-system, sans-serif`;
  const tw = ctx.measureText(s.text || ' ').width;
  const icon = fs * 1.1, padX = fs * 0.65, gap = fs * 0.35, h = fs * 2.1;
  return { fs, icon, padX, gap, h, w: padX * 2 + icon + gap + tw };
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function draw(ctx: CanvasRenderingContext2D, img: HTMLImageElement, s: Sticker, guides: boolean) {
  ctx.clearRect(0, 0, W, H);
  const r = Math.max(W / img.width, H / img.height);
  const dw = img.width * r, dh = img.height * r;
  ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);

  const m = measure(ctx, s), t = THEMES[s.theme];
  const x = s.x * W - m.w / 2, y = s.y * H - m.h / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 6;
  ctx.fillStyle = t.bg; rr(ctx, x, y, m.w, m.h, m.h / 2); ctx.fill();
  ctx.restore();

  // ícone de link (duas argolas inclinadas)
  ctx.save();
  ctx.translate(x + m.padX + m.icon / 2, y + m.h / 2); ctx.rotate(-Math.PI / 4);
  ctx.strokeStyle = t.fg; ctx.lineWidth = m.fs * 0.12; ctx.lineCap = 'round';
  const lw = m.icon * 0.62, lh = m.icon * 0.34;
  rr(ctx, -lw + lw * 0.22, -lh / 2, lw, lh, lh / 2); ctx.stroke();
  rr(ctx, -lw * 0.22, -lh / 2, lw, lh, lh / 2); ctx.stroke();
  ctx.restore();

  ctx.fillStyle = t.fg; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.font = `700 ${m.fs}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(s.text, x + m.padX + m.icon + m.gap, y + m.h / 2 + m.fs * 0.04);

  if (guides) {
    ctx.fillStyle = 'rgba(255,60,60,.18)';
    ctx.fillRect(0, 0, W, SAFE_TOP); ctx.fillRect(0, H - SAFE_BOTTOM, W, SAFE_BOTTOM);
    ctx.setLineDash([14, 10]); ctx.lineWidth = 4; ctx.strokeStyle = '#4f8cff';
    ctx.strokeRect(x - 10, y - 10, m.w + 20, m.h + 20); ctx.setLineDash([]);
    ctx.fillStyle = '#4f8cff'; ctx.beginPath();
    ctx.arc(x + m.w + 10, y + m.h + 10, 22, 0, Math.PI * 2); ctx.fill();
  }
}

function renderToBlob(item: Item): Promise<Blob | null> {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  draw(c.getContext('2d')!, item.img, item.sticker, false);
  return new Promise((res) => c.toBlob(res, 'image/png'));
}

async function save(item: Item) {
  const blob = await renderToBlob(item);
  if (!blob) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = item.name.replace(/\.[^.]+$/, '') + '-story.png';
  a.click(); URL.revokeObjectURL(a.href);
}

export default function Page() {
  const [items, setItems] = useState<Item[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mode = useRef<null | { kind: 'drag' | 'resize'; dx: number; dy: number }>(null);
  const cur = items.find((i) => i.id === sel) ?? null;

  const patch = useCallback((id: string, p: Partial<Sticker>) =>
    setItems((l) => l.map((i) => (i.id === id ? { ...i, sticker: { ...i.sticker, ...p } } : i))), []);

  useEffect(() => {
    const c = canvasRef.current;
    if (c && cur) draw(c.getContext('2d')!, cur.img, cur.sticker, true);
  }, [cur]);

  async function onFiles(files: FileList | null) {
    if (!files) return;
    const added: Item[] = await Promise.all(Array.from(files).map((f) => new Promise<Item>((res) => {
      const img = new Image(); const src = URL.createObjectURL(f);
      img.onload = () => res({ id: crypto.randomUUID(), name: f.name, src, img, sticker: { ...(cur?.sticker ?? DEFAULT) } });
      img.src = src;
    })));
    setItems((l) => [...l, ...added]);
    if (!sel && added[0]) setSel(added[0].id);
  }

  function pt(e: React.PointerEvent) {
    const r = canvasRef.current!.getBoundingClientRect();
    return { px: ((e.clientX - r.left) / r.width) * W, py: ((e.clientY - r.top) / r.height) * H };
  }

  function down(e: React.PointerEvent) {
    if (!cur) return;
    const { px, py } = pt(e); const s = cur.sticker;
    const m = measure(canvasRef.current!.getContext('2d')!, s);
    const cx = s.x * W, cy = s.y * H;
    const hx = cx + m.w / 2 + 10, hy = cy + m.h / 2 + 10;
    if (Math.hypot(px - hx, py - hy) < 50) mode.current = { kind: 'resize', dx: 0, dy: 0 };
    else if (Math.abs(px - cx) < m.w / 2 + 20 && Math.abs(py - cy) < m.h / 2 + 20) mode.current = { kind: 'drag', dx: px - cx, dy: py - cy };
    else return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }

  function move(e: React.PointerEvent) {
    if (!cur || !mode.current) return;
    const { px, py } = pt(e); const s = cur.sticker;
    if (mode.current.kind === 'drag') {
      patch(cur.id, { x: Math.min(1, Math.max(0, (px - mode.current.dx) / W)), y: Math.min(1, Math.max(0, (py - mode.current.dy) / H)) });
    } else {
      const base = measure(canvasRef.current!.getContext('2d')!, { ...s, scale: 1 });
      const nextScale = (2 * Math.abs(px - s.x * W)) / base.w;
      patch(cur.id, { scale: Math.min(3.5, Math.max(0.4, nextScale)) });
    }
  }

  function applyAll() {
    if (!cur) return;
    setItems((l) => l.map((i) => ({ ...i, sticker: { ...cur.sticker } })));
  }

  async function saveAll() {
    for (const i of items) { await save(i); await new Promise((r) => setTimeout(r, 350)); }
  }

  return (
    <>
      <header>
        <h1>Link nos Stories</h1>
        <p>Suba as imagens, arraste o link para onde quiser e ajuste o tamanho. O link é desenhado na própria imagem.</p>
      </header>
      <div className="app">
        <aside className="panel">
          <h2>Imagens ({items.length})</h2>
          <input type="file" accept="image/*" multiple onChange={(e) => onFiles(e.target.files)} />
          <div className="list" style={{ marginTop: 10 }}>
            {items.map((i) => (
              <button key={i.id} className={'thumb' + (i.id === sel ? ' on' : '')} onClick={() => setSel(i.id)}>
                <img src={i.src} alt="" /><span>{i.name}</span>
              </button>
            ))}
          </div>
        </aside>

        <main className="stage">
          {cur ? (
            <canvas ref={canvasRef} width={W} height={H} onPointerDown={down} onPointerMove={move}
              onPointerUp={() => (mode.current = null)} onPointerCancel={() => (mode.current = null)} />
          ) : (<div className="panel empty">Suba uma imagem para começar.</div>)}
        </main>

        <aside className="panel">
          <h2>Link</h2>
          {cur ? (<>
            <label>Texto do link</label>
            <input type="text" value={cur.sticker.text} maxLength={30} onChange={(e) => patch(cur.id, { text: e.target.value })} />
            <label>Endereço (URL)</label>
            <input type="text" placeholder="https://..." value={cur.sticker.url} onChange={(e) => patch(cur.id, { url: e.target.value })} />
            <p className="hint">Guardado para referência: cole no link da bio ou em outro lugar, já que o botão na imagem não é clicável.</p>
            <label>Cor</label>
            <div className="row">
              {(['claro', 'escuro', 'destaque'] as Theme[]).map((t) => (
                <button key={t} className={'btn' + (cur.sticker.theme === t ? ' on' : '')} onClick={() => patch(cur.id, { theme: t })}>{t}</button>
              ))}
            </div>
            <label>Tamanho</label>
            <input type="range" min={0.4} max={3.5} step={0.01} value={cur.sticker.scale} onChange={(e) => patch(cur.id, { scale: +e.target.value })} />
            <label>Posição horizontal</label>
            <input type="range" min={0} max={1} step={0.005} value={cur.sticker.x} onChange={(e) => patch(cur.id, { x: +e.target.value })} />
            <label>Posição vertical</label>
            <input type="range" min={0} max={1} step={0.005} value={cur.sticker.y} onChange={(e) => patch(cur.id, { y: +e.target.value })} />
            <div className="stack">
              <button className="btn" onClick={applyAll}>Aplicar a todas as imagens</button>
              <button className="btn main" onClick={() => save(cur)}>Baixar esta</button>
              <button className="btn" onClick={saveAll}>Baixar todas</button>
            </div>
            <p className="hint">Arraste o link na imagem e use o círculo azul para redimensionar. As faixas vermelhas são as áreas cobertas pela interface do Instagram.</p>
          </>) : (<p className="hint">Selecione uma imagem.</p>)}
        </aside>
      </div>
    </>
  );
}
