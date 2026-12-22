import { useQuery } from '@tanstack/react-query';
import {
  Briefcase,
  Building2,
  LayoutDashboard,
  SquareKanban,
  Users,
} from 'lucide-react';
import { NavLink, Outlet, ScrollRestoration } from 'react-router';
import { api } from '@/shared/api';
import { Toaster } from '@/shared/ui/Toaster';
import styles from './Layout.module.css';

const SECTIONS = [
  { to: '/', label: 'Dashboard', Icon: LayoutDashboard },
  { to: '/organizations', label: 'Organizations', Icon: Building2 },
  { to: '/contacts', label: 'Contacts', Icon: Users },
  { to: '/deals', label: 'Deals', Icon: Briefcase },
  { to: '/pipeline', label: 'Pipeline', Icon: SquareKanban },
];

export function Layout() {
  const health = useQuery({ queryKey: ['health'], queryFn: () => api.get('/health') });

  return (
    <div className={styles.app}>
      <aside className={styles.rail}>
        <div className={styles.mark} aria-hidden="true">
          A
        </div>
        <nav aria-label="Sections" className={styles.nav}>
          {SECTIONS.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => (isActive ? `${styles.item} ${styles.on}` : styles.item)}
            >
              <Icon size={20} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className={styles.main}>
        {health.isError && (
          <p role="alert" className={styles.down}>
            Accountable isn't running. Start it with npm run dev, then refresh this page.
          </p>
        )}
        <Outlet />
      </main>
      <ScrollRestoration />
      <Toaster />
    </div>
  );
}
