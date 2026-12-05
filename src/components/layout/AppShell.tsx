import {
  Award,
  BarChart3,
  CalendarDays,
  Flame,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Map,
  Settings,
  Trophy,
} from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { Progress } from '@/components/ui/progress'
import { useAuth } from '@/context/auth-context'
import { useData } from '@/context/data-context'
import { cn } from '@/lib/utils'

const links = [
  { to: '/', label: 'Dashboard', mobileLabel: 'Home', icon: LayoutDashboard },
  { to: '/roadmap', label: 'My Roadmap', mobileLabel: 'Roadmap', icon: Map },
  { to: '/planner', label: 'Daily Planner', mobileLabel: 'Planner', icon: CalendarDays },
  { to: '/tasks', label: 'My Tasks', mobileLabel: 'Tasks', icon: ListTodo },
  { to: '/analytics', label: 'Analytics', mobileLabel: 'Analytics', icon: BarChart3 },
  { to: '/achievements', label: 'Achievements', mobileLabel: 'Badges', icon: Award },
  { to: '/settings', label: 'Settings', mobileLabel: 'Settings', icon: Settings },
]

export function AppShell() {
  const { signOut, user } = useAuth()
  const { profile, stats, totalXp, streak } = useData()

  return (
    <div className="min-h-svh md:grid md:grid-cols-[256px_1fr]">
      <aside className="hidden border-r border-border bg-card/40 backdrop-blur md:sticky md:top-0 md:flex md:h-svh md:flex-col md:p-4">
        <div className="mb-5 rounded-lg border border-border/70 bg-background/50 p-3">
          <p className="text-[10px] font-semibold tracking-[0.2em] text-primary uppercase">
            Private HQ
          </p>
          <h1 className="mt-1 text-base font-semibold leading-snug">Sreevalli's Placement HQ</h1>
          <div className="mt-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Roadmap</span>
              <span className="font-semibold text-foreground">{stats.percent}%</span>
            </div>
            <Progress value={stats.percent} className="h-1.5" />
          </div>
          <div className="mt-2.5 flex items-center justify-between text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Trophy className="h-3 w-3 text-primary" />
              {totalXp} XP
            </span>
            <span className="inline-flex items-center gap-1">
              <Flame className="h-3 w-3 text-amber-400" />
              {streak}d streak
            </span>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-1">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground',
                  isActive && 'bg-primary/15 text-foreground shadow-xs',
                )
              }
            >
              <link.icon className="h-4 w-4 shrink-0" />
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-4 border-t border-border pt-3">
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
          <p className="mt-2 truncate px-3 text-xs text-muted-foreground">
            {profile?.display_name ?? 'Sreevalli'} · {user?.email}
          </p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-background/85 px-4 py-3 backdrop-blur md:hidden">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold tracking-[0.18em] text-primary uppercase">
              Placement HQ
            </p>
            <h1 className="truncate text-sm font-semibold">
              {profile?.display_name ?? 'Sreevalli'}
            </h1>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1 text-primary font-medium">
              <Trophy className="h-3.5 w-3.5" />
              {totalXp}
            </span>
            <span className="rounded-full bg-muted px-2.5 py-0.5 font-semibold">
              {stats.percent}%
            </span>
          </div>
        </header>
        <main className="min-w-0 flex-1 px-4 py-5 pb-24 md:px-8 md:py-7 md:pb-10">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-7 border-t border-border bg-background/95 px-0.5 py-1 backdrop-blur md:hidden">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/'}
            className={({ isActive }) =>
              cn(
                'flex min-h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded px-0.5 text-[10px] text-muted-foreground transition-colors',
                isActive && 'text-primary font-medium',
              )
            }
          >
            <link.icon className="h-4 w-4 shrink-0" />
            <span className="w-full truncate text-center">{link.mobileLabel}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
