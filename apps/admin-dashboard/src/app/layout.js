import Link from 'next/link';
import './globals.css';
import { AdminTokenGate } from '@/components/admin-token-gate';

const navItems = [
  { href: '/', label: 'Dashboard' },
  { href: '/members', label: 'Members' },
  { href: '/memories', label: 'Memories' },
  { href: '/reminders', label: 'Reminders' },
  { href: '/messages', label: 'Messages' },
  { href: '/ai-logs', label: 'AI Logs' },
];

export const metadata = {
  title: 'SAVIA Admin Dashboard',
  description: 'Admin panel for SAVIA family AI operations',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>
        <main className="container py-8">
          <header className="mb-8 rounded-lg border border-border bg-card/90 p-5 shadow-card backdrop-blur">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.35em] text-muted-foreground">SAVIA</p>
                <h1 className="text-2xl font-semibold">Admin Dashboard</h1>
              </div>
              <p className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
                Family AI Control Plane
              </p>
            </div>
            <nav className="flex flex-wrap gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-md border border-border bg-background px-3 py-2 text-sm font-medium hover:bg-muted"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </header>
          <AdminTokenGate />
          {children}
        </main>
      </body>
    </html>
  );
}