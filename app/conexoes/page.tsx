'use client';
import { useLocal } from '@/lib/store';
import type { Connection } from '@/lib/instagram';

export default function Conexoes() {
  const [conns, setConns] = useLocal<Connection[]>('ig_connections', []);
  const diasRestantes = (ms: number) => Math.max(0, Math.round((ms - Date.now()) / 864e5));
  return (
    <div className="page"><h1>Conexões</h1>
      <p className="hint">Cada conta autoriza pelo login oficial do Instagram. Nenhuma senha passa pelo seu sistema.</p>
      <div className="row" style={{ marginTop: 10, maxWidth: 420 }}>
        <a href="/api/instagram/connect"><button className="btn main">Conectar nova conta</button></a>
        <a href="https://www.instagram.com/accounts/manage_access/" target="_blank" rel="noopener noreferrer">
          <button className="btn">Aceitar convite de testador</button>
        </a>
      </div>
      <p className="hint">O botão &quot;Aceitar convite&quot; abre o Instagram num site; o convite de testador só aparece de fato dentro do app do Instagram no celular, em Configurações e atividade {'>'} Como usamos seus dados {'>'} Convites de testador.</p>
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
