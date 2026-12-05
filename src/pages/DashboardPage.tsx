import { format, parseISO, subDays } from 'date-fns'
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Layers,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartTooltip } from '@/components/ChartTooltip'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import { useData } from '@/context/data-context'
import { countsFor as topicCounts, motivationalCopy, topicsForPhase, topicsForTrack } from '@/lib/progress'
import { formatDate, todayISO, xpLevelInfo } from '@/lib/utils'

export function DashboardPage() {
  const {
    profile,
    stats,
    phases,
    tracks,
    topics,
    tasks,
    daily,
    sessions,
    streak,
    totalXp,
    activePhase,
    userAchievements,
    achievements,
    specializations,
    userSpecializations,
    setTopicStatus,
    saveTask,
    saveDaily,
  } = useData()

  const [selectedPhaseSlug, setSelectedPhaseSlug] = useState<string>('phase-1')

  const today = todayISO()
  const todayItems = daily.filter((d) => d.task_date === today)
  const overdue = tasks.filter(
    (t) => t.deadline && t.deadline < today && t.status !== 'completed',
  )
  const upcoming = tasks
    .filter((t) => t.deadline && t.deadline >= today && t.status !== 'completed')
    .sort((a, b) => (a.deadline ?? '').localeCompare(b.deadline ?? ''))
    .slice(0, 5)
  const completedToday = tasks.filter(
    (t) =>
      t.status === 'completed' &&
      t.completion_date &&
      format(new Date(t.completion_date), 'yyyy-MM-dd') === today,
  )

  const dailyActivity = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const day = format(subDays(new Date(), 6 - i), 'yyyy-MM-dd')
        const completedCount = tasks.filter(
          (t) => t.completion_date && format(new Date(t.completion_date), 'yyyy-MM-dd') === day,
        ).length
        const studyMinutes = sessions
          .filter((s) => s.session_date === day)
          .reduce((n, s) => n + s.minutes, 0)
        return {
          day: format(parseISO(day), 'EEE'),
          completed: completedCount,
          minutes: studyMinutes,
        }
      }),
    [tasks, sessions],
  )

  const weeklyCompletions = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => {
        const start = subDays(new Date(), (5 - i) * 7 + 6)
        const end = subDays(new Date(), (5 - i) * 7)
        const startStr = format(start, 'yyyy-MM-dd')
        const endStr = format(end, 'yyyy-MM-dd')
        const completed = tasks.filter((t) => {
          if (!t.completion_date) return false
          const d = format(new Date(t.completion_date), 'yyyy-MM-dd')
          return d >= startStr && d <= endStr
        }).length
        return {
          week: format(start, 'MMM d'),
          completed,
        }
      }),
    [tasks],
  )

  const message = motivationalCopy(stats.percent, streak, overdue.length)
  const earned = userAchievements.length
  const levelInfo = xpLevelInfo(totalXp)

  const activeTabPhase =
    phases.find((p) => p.slug === selectedPhaseSlug) ?? phases[0] ?? null
  const phaseTracks = activeTabPhase
    ? tracks.filter((t) => t.phase_id === activeTabPhase.id)
    : []

  const specRoleByTrack = useMemo(() => {
    const map = new Map<string, 'primary' | 'secondary'>()
    for (const us of userSpecializations) {
      const spec = specializations.find((s) => s.id === us.specialization_id)
      if (spec) map.set(spec.track_id, us.role)
    }
    return map
  }, [specializations, userSpecializations])

  const pendingTopics = useMemo(
    () =>
      topics
        .filter((t) => {
          const task = tasks.find((x) => x.topic_id === t.id)
          return !task || task.status !== 'completed'
        })
        .slice(0, 8),
    [topics, tasks],
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            Welcome back, {profile?.display_name ?? 'Sreevalli'}
          </p>
          <h2 className="text-2xl font-semibold tracking-tight">Placement Command Center</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/roadmap">Open Roadmap</Link>
          </Button>
          <Button asChild size="sm">
            <Link to="/planner">Plan Today</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Overall completion"
          value={`${stats.percent}%`}
          hint={`${stats.completed} of ${stats.total} topics`}
          icon={<CheckCircle2 className="h-4 w-4 text-emerald-400" />}
        />
        <Stat
          label="Current phase"
          value={activePhase ? activePhase.name.split(':')[0] : '—'}
          hint={activePhase ? activePhase.name.split(':')[1]?.trim() ?? activePhase.name : 'All phases complete'}
          icon={<Layers className="h-4 w-4 text-accent" />}
        />
        <Stat
          label="Learning streak"
          value={`${streak} ${streak === 1 ? 'day' : 'days'}`}
          hint="Consecutive active days"
          icon={<Flame className="h-4 w-4 text-amber-400" />}
        />
        <Stat
          label="Total XP"
          value={totalXp.toLocaleString()}
          hint={`Lv.${levelInfo.current.level} ${levelInfo.current.title} · ${earned}/${achievements.length} badges`}
          icon={<Trophy className="h-4 w-4 text-primary" />}
        />
      </div>

      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        <Mini label="Total Topics" value={stats.total} accent="text-foreground" />
        <Mini label="Completed" value={stats.completed} accent="text-emerald-400" />
        <Mini label="In Progress" value={stats.inProgress} accent="text-amber-400" />
        <Mini label="Pending" value={stats.pending} accent="text-muted-foreground" />
      </div>

      <Card className="border-primary/25 bg-gradient-to-r from-primary/12 via-card to-accent/10">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-primary/20 p-2">
            <Sparkles className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <CardTitle>{message.headline}</CardTitle>
            <CardDescription className="mt-1">{message.subtext}</CardDescription>
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Overall Roadmap Progress</CardTitle>
            <CardDescription>
              {stats.completed} completed · {stats.inProgress} in progress · {stats.pending} pending
            </CardDescription>
          </div>
          <Badge variant="default" className="text-sm">
            {stats.percent}%
          </Badge>
        </div>
        <Progress value={stats.percent} className="mt-3 h-2.5" />
        {userSpecializations.length > 0 ? (
          <div className="mt-4 grid gap-3 border-t border-border/70 pt-3 sm:grid-cols-2">
            {userSpecializations.map((us) => {
              const spec = specializations.find((s) => s.id === us.specialization_id)
              if (!spec) return null
              const c = topicCounts(topicsForTrack(spec.track_id, topics), tasks)
              return (
                <div key={us.id}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Badge variant={us.role === 'primary' ? 'default' : 'warn'}>
                        {us.role === 'primary' ? 'Primary' : 'Secondary'}
                      </Badge>
                      {spec.name}
                    </span>
                    <span className="text-muted-foreground">
                      {c.completed}/{c.total} ({c.percent}%)
                    </span>
                  </div>
                  <Progress value={c.percent} className="h-1.5" />
                </div>
              )
            })}
          </div>
        ) : null}
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardTitle>Phase-wise Progress</CardTitle>
          <div className="mt-4 space-y-4">
            {phases.map((phase) => {
              const c = topicCounts(topicsForPhase(phase.id, tracks, topics), tasks)
              return (
                <div key={phase.id}>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                    <span className="truncate font-medium">{phase.name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {c.completed}/{c.total} ({c.percent}%)
                    </span>
                  </div>
                  <Progress value={c.percent} />
                </div>
              )
            })}
          </div>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-2">
          <Card>
            <CardTitle>Weekly Completions</CardTitle>
            <CardDescription>Topics completed per week</CardDescription>
            <div className="mt-3 h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyCompletions}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="week" stroke="var(--muted-foreground)" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="var(--muted-foreground)" fontSize={11} width={28} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="completed" name="Completed" fill="#8b7cff" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <CardTitle>Daily Activity</CardTitle>
            <CardDescription>Study minutes (last 7 days)</CardDescription>
            <div className="mt-3 h-48">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyActivity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="day" stroke="var(--muted-foreground)" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="var(--muted-foreground)" fontSize={11} width={32} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="minutes"
                    name="Minutes"
                    stroke="#38bdf8"
                    fill="#38bdf833"
                  />
                  <Area
                    type="monotone"
                    dataKey="completed"
                    name="Completed"
                    stroke="#8b7cff"
                    fill="#8b7cff33"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </div>

      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Track-wise Progress</CardTitle>
            <CardDescription>Switch phases to inspect every track</CardDescription>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {phases.map((phase) => (
              <Button
                key={phase.id}
                size="sm"
                variant={activeTabPhase?.id === phase.id ? 'default' : 'outline'}
                onClick={() => setSelectedPhaseSlug(phase.slug)}
              >
                {phase.name.split(':')[0]}
              </Button>
            ))}
          </div>
        </div>
        <div className="mt-4 grid gap-3.5 md:grid-cols-2">
          {phaseTracks.map((track) => {
            const c = topicCounts(topicsForTrack(track.id, topics), tasks)
            const specRole = specRoleByTrack.get(track.id)
            return (
              <div key={track.id}>
                <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate">{track.name}</span>
                    {specRole ? (
                      <Badge variant={specRole === 'primary' ? 'default' : 'warn'}>
                        {specRole === 'primary' ? 'Primary' : 'Secondary'}
                      </Badge>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {c.completed}/{c.total} · {c.percent}%
                  </span>
                </div>
                <Progress value={c.percent} />
              </div>
            )
          })}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between">
            <CardTitle>Today's Tasks</CardTitle>
            <Badge variant={todayItems.length && todayItems.every((t) => t.status === 'completed') ? 'success' : 'default'}>
              {todayItems.filter((t) => t.status === 'completed').length}/{todayItems.length} done
            </Badge>
          </div>
          <div className="mt-3 space-y-2">
            {todayItems.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nothing scheduled for today yet.{' '}
                <Link to="/planner" className="text-primary underline-offset-4 hover:underline">
                  Add tasks in Daily Planner
                </Link>
                .
              </p>
            ) : (
              todayItems.map((item) => {
                const done = item.status === 'completed'
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-md border border-border/60 bg-muted/40 px-2.5 py-1.5"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <Checkbox
                        checked={done}
                        onCheckedChange={() =>
                          void saveDaily({
                            ...item,
                            status: done ? 'in_progress' : 'completed',
                          })
                        }
                      />
                      <div className="min-w-0">
                        <p className={`truncate text-sm ${done ? 'text-muted-foreground line-through' : ''}`}>
                          {item.title}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Est. {item.estimated_minutes}m
                          {item.actual_minutes ? ` · Actual ${item.actual_minutes}m` : ''}
                        </p>
                      </div>
                    </div>
                    <Badge variant={done ? 'success' : item.status === 'in_progress' ? 'warn' : 'muted'}>
                      {item.status.replace('_', ' ')}
                    </Badge>
                  </div>
                )
              })
            )}
          </div>

          <div className="mt-5 border-t border-border pt-4">
            <p className="mb-2 text-sm font-medium">Quick Complete Roadmap Topics</p>
            <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
              {pendingTopics.length === 0 ? (
                <p className="text-sm text-emerald-400">All roadmap topics completed!</p>
              ) : (
                pendingTopics.map((topic) => (
                  <div
                    key={topic.id}
                    className="flex items-center justify-between gap-2 rounded-md px-2 py-0.5 hover:bg-muted/40"
                  >
                    <span className="truncate text-sm">{topic.title}</span>
                    <Checkbox
                      checked={false}
                      onCheckedChange={() => void setTopicStatus(topic, 'completed')}
                    />
                  </div>
                ))
              )}
            </div>
          </div>
        </Card>

        <Card>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-4 w-4 text-primary" /> Deadlines & Today's Wins
          </CardTitle>
          <div className="mt-4 space-y-4">
            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-destructive uppercase">
                <AlertTriangle className="h-3.5 w-3.5" /> Overdue ({overdue.length})
              </p>
              {overdue.length === 0 ? (
                <p className="text-sm text-muted-foreground">No overdue tasks.</p>
              ) : (
                <div className="space-y-1.5">
                  {overdue.slice(0, 5).map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-2.5 py-1.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm text-foreground">{t.title}</p>
                        <p className="text-[11px] text-destructive">Due {formatDate(t.deadline)}</p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 shrink-0 text-xs"
                        onClick={() =>
                          void saveTask({
                            id: t.id,
                            title: t.title,
                            description: t.description ?? undefined,
                            phase_id: t.phase_id,
                            track_id: t.track_id,
                            topic_id: t.topic_id,
                            status: 'completed',
                            priority: t.priority,
                            difficulty: t.difficulty,
                            start_date: t.start_date,
                            deadline: t.deadline,
                            notes: t.notes,
                            estimated_hours: t.estimated_hours,
                            actual_hours: t.actual_hours,
                            is_custom: t.is_custom,
                          })
                        }
                      >
                        Done
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase">
                <Clock className="h-3.5 w-3.5" /> Upcoming Deadlines
              </p>
              {upcoming.length === 0 ? (
                <p className="text-sm text-muted-foreground">No upcoming deadlines set.</p>
              ) : (
                <div className="space-y-1.5">
                  {upcoming.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-2 rounded-md bg-muted/40 px-2.5 py-1.5"
                    >
                      <span className="truncate text-sm">{t.title}</span>
                      <Badge variant="outline">{formatDate(t.deadline)}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-400 uppercase">
                <CheckCircle2 className="h-3.5 w-3.5" /> Completed Today ({completedToday.length})
              </p>
              {completedToday.length === 0 ? (
                <p className="text-sm text-muted-foreground">No roadmap completions yet today.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {completedToday.map((t) => (
                    <Badge key={t.id} variant="success">
                      {t.title}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Award className="h-4 w-4 text-primary" /> Achievement Badges
          </CardTitle>
          <Link to="/achievements" className="text-xs text-primary hover:underline">
            View all ({earned}/{achievements.length})
          </Link>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {achievements.map((a) => {
            const owned = userAchievements.some((u) => u.achievement_id === a.id)
            return (
              <Badge key={a.id} variant={owned ? 'default' : 'outline'} className={owned ? '' : 'opacity-55'}>
                {a.name}
              </Badge>
            )
          })}
        </div>
      </Card>
    </div>
  )
}

function Stat({
  label,
  value,
  hint,
  icon,
}: {
  label: string
  value: string
  hint: string
  icon?: ReactNode
}) {
  return (
    <Card>
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-muted-foreground uppercase">{label}</p>
        {icon}
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
      <p className="mt-0.5 truncate text-xs text-muted-foreground">{hint}</p>
    </Card>
  )
}

function Mini({ label, value, accent }: { label: string; value: number; accent: string }) {
  return (
    <Card className="py-3.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`mt-1 text-xl font-semibold ${accent}`}>{value}</p>
    </Card>
  )
}
