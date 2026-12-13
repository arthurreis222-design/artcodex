import './globals.css';
import Link from 'next/link';
export const metadata = { title: 'Painel de postagens' };
const nav = [['/', 'Painel'], ['/contas', 'Contas'], ['/biblioteca', 'Biblioteca'], ['/agendar', 'Agendar'], ['/conexoes', 'Conexões'], ['/performance', 'Performance'], ['/stories', 'Link nos Stories']];
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR"><body>
      <div className="shell">
        <nav className="side"><b>Postagens</b>{nav.map(([h, t]) => <Link key={h} href={h}>{t}</Link>)}</nav>
        <div>{children}</div>
      </div>
    </body></html>
  );
}
