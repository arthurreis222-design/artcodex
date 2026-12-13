'use client';
import { useState } from 'react';
import { Account, Status, uid, useLocal } from '@/lib/store';

export default function Contas() {
  const [accs, setAccs] = useLocal<Account[]>('accs', []);
  const [users, setUsers] = useState(''); const [forn, setForn] = useState(''); const [leva, setLeva] = useState('');
  function add() {
    const names = users.split(/[\s,;]+/).map((u) => u.replace('@', '').trim()).filter(Boolean);
    if (!names.length || !forn || !leva) return;
    const now = Date.now();
    setAccs((l) => [...l, ...names.map((user): Account => ({ id: uid(), user, fornecedor: forn, leva, status: 'viva', createdAt: now }))]);
    setUsers('');
  }
  const setStatus = (id: string, s: Status) => setAccs((l) => l.map((a) => a.id === id ? { ...a, status: s, bannedAt: s === 'banida' ? Date.now() : undefined } : a));
  return (
    <div className="page"><h1>Contas</h1>
      <div className="card" style={{ margin: '14px 0' }}>
        <div className="form">
          <label>Usuários (um por linha ou separados por vírgula)</label>
          <textarea rows={4} value={users} onChange={(e) => setUsers(e.target.value)} />
          <div className="row"><input type="text" placeholder="Fornecedor" value={forn} onChange={(e) => setForn(e.target.value)} />
            <input type="text" placeholder="Nome da leva" value={leva} onChange={(e) => setLeva(e.target.value)} /></div>
          <button className="btn main" onClick={add}>Adicionar contas</button>
        </div>
      </div>
      <div className="card"><table><thead><tr><th>Conta</th><th>Fornecedor</th><th>Leva</th><th>Status</th><th /></tr></thead>
        <tbody>{accs.map((a) => (<tr key={a.id}><td>@{a.user}</td><td>{a.fornecedor}</td><td>{a.leva}</td>
          <td><select value={a.status} onChange={(e) => setStatus(a.id, e.target.value as Status)}>
            {['viva', 'aguardando', 'pausada', 'banida'].map((s) => <option key={s}>{s}</option>)}</select></td>
          <td><button className="btn" onClick={() => setAccs((l) => l.filter((x) => x.id !== a.id))}>Remover</button></td></tr>))}</tbody></table>
        {!accs.length && <p className="hint">Nenhuma conta cadastrada.</p>}
      </div>
    </div>
  );
}
