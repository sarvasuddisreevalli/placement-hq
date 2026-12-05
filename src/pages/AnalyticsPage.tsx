import { format, parseISO, subDays } from 'date-fns'
import { useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartTooltip } from '@/components/ChartTooltip'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { useData } from '@/context/data-context'
import { countsFor, topicsForPhase, topicsForTrack } from '@/lib/progress'
import { todayISO } from '@/lib/utils'

export function AnalyticsPage() {
  const { stats, totalXp, streak, phases, tracks, topics, tasks, sessions, xp, daily } = useData()
  const [phaseTab, setPhaseTab] = useState<string>('all')

  const today = todayISO()
  const overdue = tasks.filter((t) => t.deadline && t.deadline < today && t.status !== 'completed').length
  const studyHours = Math.round((sessions.reduce((n, s) => n + s.minutes, 0) / 60) * 10) / 10

  const dailyChart = useMemo(() => {
    const anchor = parseISO(today)
    return Array.from({ length: 14 }, (_, i) => {
      const day = format(subDays(anchor, 13 - i), 'yyyy-MM-dd')
      return {
        day: format(parseISO(day), 'MM/dd'),
        completions: tasks.filter(
          (t) => t.completion_date && format(new Date(t.completion_date), 'yyyy-MM-dd') === day,
        ).length,
        minutes: sessions.filter((s) => s.session_date === day).reduce((n, s) => n + s.minutes, 0),
      }
    })
  }, [tasks, sessions, today])

  const weekly = useMemo(() => {
    const anchor = parseISO(today)
    return Array.from({ length: 8 }, (_, i) => {
      const start = subDays(anchor, (7 - i) * 7 + 6)
      const end = subDays(anchor, (7 - i) * 7)
      const label = format(start, 'MMM d')
      const startStr = format(start, 'yyyy-MM-dd')
      const endStr = format(end, 'yyyy-MM-dd')
      const completions = tasks.filter((t) => {
        if (!t.completion_date) return false
        const d = format(new Date(t.completion_date), 'yyyy-MM-dd')
        return d >= startStr && d <= endStr
      }).length
      const hours =
        Math.round(
          (sessions
            .filter((s) => s.session_date >= startStr && s.session_date <= endStr)
            .reduce((n, s) => n + s.minutes, 0) /
            60) *
            10,
        ) / 10
      return { label, completions, hours }
    })
  }, [tasks, sessions, today])

  const trends = useMemo(() => {
    const anchor = parseISO(today)
    const startWindow = format(subDays(anchor, 29), 'yyyy-MM-dd')
    let runningTopics = tasks.filter(
      (t) =>
        t.topic_id &&
        t.status === 'completed' &&
        t.completion_date &&
        format(new Date(t.completion_date), 'yyyy-MM-dd') < startWindow,
    ).length
    let runningXp = xp
      .filter((x) => format(new Date(x.created_at), 'yyyy-MM-dd') < startWindow)
      .reduce((n, x) => n + x.amount, 0)

    const points: { day: string; cumulativeTopics: number; cumulativeXp: number }[] = []
    for (let i = 0; i < 30; i += 1) {
      const dayDate = subDays(anchor, 29 - i)
      const day = format(dayDate, 'yyyy-MM-dd')
      runningTopics += tasks.filter(
        (t) =>
          t.topic_id &&
          t.status === 'completed' &&
          t.completion_date &&
          format(new Date(t.completion_date), 'yyyy-MM-dd') === day,
      ).length
      runningXp += xp
        .filter((x) => format(new Date(x.created_at), 'yyyy-MM-dd') === day)
        .reduce((n, x) => n + x.amount, 0)
      points.push({
        day: format(dayDate, 'MMM d'),
        cumulativeTopics: runningTopics,
        cumulativeXp: runningXp,
      })
    }
    return points
  }, [tasks, xp, today])

  const filteredTracks = useMemo(() => {
    if (phaseTab === 'all') return tracks
    return tracks.filter((t) => t.phase_id === phaseTab)
  }, [tracks, phaseTab])

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Analytics</h2>
        <p className="text-sm text-muted-foreground">
          Live completion, study velocity, and XP metrics from your Supabase records.
        </p>
      </div>

      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        <Metric label="Total XP" value={totalXp.toLocaleString()} />
        <Metric label="Overall completion" value={`${stats.percent}%`} />
        <Metric label="Study hours" value={`${studyHours}h`} />
        <Metric label="Learning streak" value={`${streak}d`} />
        <Metric label="Pending tasks" value={stats.pending} />
        <Metric label="Overdue tasks" value={overdue} />
        <Metric label="In progress" value={stats.inProgress} />
        <Metric label="Planner blocks" value={daily.length} />
      </div>

      <Card>
        <CardTitle>Phase-wise Completion</CardTitle>
        <CardDescription>Breakdown across all four roadmap phases</CardDescription>
        <div className="mt-4 space-y-3.5">
          {phases.map((phase) => {
            const c = countsFor(topicsForPhase(phase.id, tracks, topics), tasks)
            return (
              <div key={phase.id}>
                <div className="mb-1 flex justify-between gap-2 text-sm">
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

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardTitle>Daily Productivity (14 Days)</CardTitle>
          <CardDescription>Study minutes and completed tasks per day</CardDescription>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="day" fontSize={11} stroke="var(--muted-foreground)" />
                <YAxis fontSize={11} stroke="var(--muted-foreground)" width={34} />
                <Tooltip content={<ChartTooltip />} />
                <Legend />
                <Area type="monotone" dataKey="minutes" name="Minutes" stroke="#38bdf8" fill="#38bdf833" />
                <Area type="monotone" dataKey="completions" name="Completions" stroke="#8b7cff" fill="#8b7cff33" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardTitle>Tasks Completed Per Week</CardTitle>
          <CardDescription>8-week execution cadence</CardDescription>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekly}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="label" fontSize={11} stroke="var(--muted-foreground)" />
                <YAxis allowDecimals={false} fontSize={11} stroke="var(--muted-foreground)" width={30} />
                <Tooltip content={<ChartTooltip />} />
                <Legend />
                <Bar dataKey="completions" name="Completed Tasks" fill="#8b7cff" radius={[6, 6, 0, 0]} />
                <Bar dataKey="hours" name="Study Hours" fill="#38bdf8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card>
        <CardTitle>30-Day Completion & XP Trend</CardTitle>
        <CardDescription>Cumulative roadmap topics completed and total XP growth</CardDescription>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trends}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="day" fontSize={11} stroke="var(--muted-foreground)" minTickGap={20} />
              <YAxis yAxisId="left" allowDecimals={false} fontSize={11} stroke="var(--muted-foreground)" width={34} />
              <YAxis yAxisId="right" orientation="right" allowDecimals={false} fontSize={11} stroke="var(--muted-foreground)" width={44} />
              <Tooltip content={<ChartTooltip />} />
              <Legend />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="cumulativeTopics"
                name="Topics Completed"
                stroke="#34d399"
                strokeWidth={2}
                dot={false}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="cumulativeXp"
                name="Total XP"
                stroke="#8b7cff"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Track-wise Completion</CardTitle>
            <CardDescription>Filter by phase to inspect individual tracks</CardDescription>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Button
              size="sm"
              variant={phaseTab === 'all' ? 'default' : 'outline'}
              onClick={() => setPhaseTab('all')}
            >
              All ({tracks.length})
            </Button>
            {phases.map((p) => (
              <Button
                key={p.id}
                size="sm"
                variant={phaseTab === p.id ? 'default' : 'outline'}
                onClick={() => setPhaseTab(p.id)}
              >
                {p.name.split(':')[0]}
              </Button>
            ))}
          </div>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {filteredTracks.map((track) => {
            const c = countsFor(topicsForTrack(track.id, topics), tasks)
            return (
              <div key={track.id}>
                <div className="mb-1 flex justify-between gap-2 text-xs">
                  <span className="truncate font-medium">{track.name}</span>
                  <span className="shrink-0 text-muted-foreground">
                    {c.completed}/{c.total} · {c.percent}%
                  </span>
                </div>
                <Progress value={c.percent} />
              </div>
            )
          })}
        </div>
      </Card>
    </div>
  )
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <Card>
      <p className="text-xs font-medium text-muted-foreground uppercase">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
    </Card>
  )
}
