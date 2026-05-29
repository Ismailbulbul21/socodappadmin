import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { cn } from '../lib/utils'

const links = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/history', label: 'History' },
  { to: '/users', label: 'Users' },
  { to: '/analytics', label: 'Analytics' },
  { to: '/sessions', label: 'Sessions' },
  { to: '/system', label: 'System' },
  { to: '/settings', label: 'Settings' },
]

export function Layout() {
  const { user, signOut } = useAuth()

  return (
    <div className="flex min-h-screen bg-navy-950">
      <aside className="hidden w-64 shrink-0 border-r border-navy-700 bg-navy-900 lg:flex lg:flex-col">
        <div className="border-b border-navy-700 px-6 py-5">
          <div className="text-lg font-semibold text-white">SocodApp</div>
          <div className="text-xs uppercase tracking-widest text-cyan-brand">Admin Console</div>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                cn(
                  'block rounded-lg px-3 py-2 text-sm transition',
                  isActive
                    ? 'bg-indigo-brand/20 text-cyan-brand'
                    : 'text-slate-400 hover:bg-navy-800 hover:text-white',
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-navy-700 p-4 text-xs text-slate-500">
          {user?.email}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-navy-700 bg-navy-900 px-4 py-3 lg:px-8">
          <div className="text-sm text-slate-400 lg:hidden">SocodApp Admin</div>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-sm text-slate-400 sm:inline">{user?.email}</span>
            <button
              type="button"
              onClick={() => signOut()}
              className="rounded-lg border border-navy-700 px-3 py-1.5 text-sm text-slate-300 hover:border-cyan-brand/40 hover:text-cyan-brand"
            >
              Log out
            </button>
          </div>
        </header>
        <main className="flex-1 overflow-auto p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
