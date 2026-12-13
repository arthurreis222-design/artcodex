'use client';
import { useLocal } from '@/lib/store';
import type { Connection } from '@/lib/instagram';

export default function Conexoes() {
  const [conns, setConns] = useLocal<Connection[]>('ig_connections', []);
  const diasRestantes = (ms: number) => Math.max(0, Math.round((ms - Date.now()) / 864e5));
  return (
    <div className="page"><h1>Conexões</h1>
      <p className="hint">Cada conta autoriza pelo login oficial do Instagram. Nenhuma senha passa pelo seu sistema.</p>
      <a href="/api/instagram/connect"><button className="btn main" style={{ width: 'auto', marginTop: 10 }}>Conectar nova conta</button></a>
      <div className="card" style={{ marginTop: 16 }}>
        <table><thead><tr><th>Conta</th><th>Conectada em</th><th>Token expira em</th><th /></tr></thead>
          <tbody>{conns.map((c) => (<tr key={c.id}>
            <td>@{c.username}</td>
            <td>{new Date(c.connectedAt).toLocaleDateString('pt-BR')}</td>
            <td><span className={'tag ' + (diasRestantes(c.expiresAt) < 10 ? 'bad' : 'ok')}>{diasRestantes(c.expiresAt)} dias</span></td>
            <td><button className="btn" onClick={() => setConns((l) => l.filter((x) => x.id !== c.id))}>Desconectar</button></td>
          </tr>))}</tbody></table>
        {!conns.length && <p className="hint">Nenhuma conta conectada ainda.</p>}
      </div>
      <div className="note">O token dura cerca de 60 dias e precisa ser renovado antes de vencer, ou a conta para de publicar.</div>
    </div>
  );
}
