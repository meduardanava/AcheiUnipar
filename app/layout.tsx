import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "AcheiUnipar",
  description: "Achou algo perdido? Poste a foto. Perdeu algo? Veja se alguém achou.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <header>
          <Link href="/" className="logo">Achei<span>Unipar</span></Link>
          <nav>
            <Link href="/">Mural</Link>
            <Link href="/postar">Postar um achado</Link>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
