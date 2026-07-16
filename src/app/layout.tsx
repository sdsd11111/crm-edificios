import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "CRM Edificio + Inventario",
  description: "Sistema de gestión de edificio e inventario",
};

function Navigation() {
  return (
    <nav className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex space-x-8">
            <Link
              href="/"
              className="inline-flex items-center px-1 pt-1 text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent-gold)] border-b-2 border-[var(--accent-gold)]"
            >
              Dashboard
            </Link>
            <Link
              href="/edificio"
              className="inline-flex items-center px-1 pt-1 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent-gold)] border-b-2 border-transparent hover:border-[var(--accent-gold)] transition-colors"
            >
              Edificio
            </Link>
            <Link
              href="/inventario"
              className="inline-flex items-center px-1 pt-1 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent-gold)] border-b-2 border-transparent hover:border-[var(--accent-gold)] transition-colors"
            >
              Inventario
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="h-full">
      <body className="min-h-full flex flex-col bg-[var(--bg-base)] text-[var(--text-primary)]">
        <Navigation />
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
