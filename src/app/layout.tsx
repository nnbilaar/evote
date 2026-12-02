import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/figtree";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "AJAK MAIN — Voting Kampus", template: "%s — AJAK MAIN" },
  description:
    "Belanja di AJAK MAIN, dapatkan kode ballot, lalu dukung kandidat favoritmu. Hasil voting tampil langsung.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <header className="site-header">
          <div className="wrap">
            <Link href="/" className="brand">
              <span className="brand-mark" aria-hidden="true" />
              AJAK MAIN
            </Link>
            <nav className="nav" aria-label="Navigasi utama">
              <Link href="/">Event</Link>
              <Link href="/vote">Pakai ballot</Link>
              <Link href="/orders">Riwayat pesanan</Link>
            </nav>
          </div>
        </header>
        <main className="wrap">{children}</main>
        <footer className="site-footer">
          <div className="wrap">
            <span>AJAK MAIN · Voting Kampus — satu ballot, satu suara.</span>
            <Link href="/admin">Admin</Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
