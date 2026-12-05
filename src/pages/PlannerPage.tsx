import { format, parseISO, subDays } from 'date-fns'
import { CheckCircle2, Clock, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Select } from '@/components/ui/select'
import { useData } from '@/context/data-context'
import { todayISO } from '@/lib/utils'
import type { DailyTask, TaskStatus } from '@/types/database'

export function PlannerPage() {
  const { daily, topics, tracks, tasks, saveDaily, deleteDaily, logHours, setTopicStatus } = useData()
  const [date, setDate] = useState(todayISO())
  const [title, setTitle] = useState('')
  const [topicId, setTopicId] = useState('')
  const [estimated, setEstimated] = useState(60)
  const [sessionMinutes, setSessionMinutes] = useState(30)
  const [sessionNotes, setSessionNotes] = useState('')

  const trackNameById = useMemo(() => new Map(tracks.map((t) => [t.id, t.name])), [tracks])
  const completedTopicIds = useMemo(
    () => new Set(tasks.filter((t) => t.status === 'completed' && t.topic_id).map((t) => t.topic_id!)),
    [tasks],
  )

  const items = daily.filter((d) => d.task_date === date)
  const completed = items.filter((d) => d.status === 'completed')
  const score = items.length ? Math.round((completed.length / items.length) * 100) : 0
  const plannedMinutes = items.reduce((sum, i) => sum + i.estimated_minutes, 0)
  const actualMinutes = items.reduce((sum, i) => sum + i.actual_minutes, 0)

  const weekly = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const day = format(subDays(parseISO(date), 6 - i), 'yyyy-MM-dd')
      const rows = daily.filter((d) => d.task_date === day)
      const done = rows.filter((d) => d.status === 'completed').length
      return {
        day,
        label: format(parseISO(day), 'EEE'),
        dateNum: format(parseISO(day), 'd'),
        done,
        total: rows.length,
        leftover: rows.filter((d) => d.status !== 'completed').length,
      }
    })
  }, [daily, date])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Daily Planner</h2>
          <p className="text-sm text-muted-foreground">
            Unfinished tasks remain on their planned date. Nothing is auto-completed or discarded.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setDate(todayISO())}>
          Jump to Today
        </Button>
      </div>

      <Card className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1">
          <Label htmlFor="planner-date">Selected date</Label>
          <Input
            id="planner-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value || todayISO())}
          />
        </div>
        <div className="rounded-md bg-muted/60 px-3.5 py-2.5">
          <p className="text-xs text-muted-foreground">Daily completion score</p>
          <p className="mt-1 text-lg font-semibold">{score}%</p>
          <Progress value={score} className="mt-1.5 h-1.5" />
        </div>
        <div className="rounded-md bg-muted/60 px-3.5 py-2.5">
          <p className="text-xs text-muted-foreground">Tasks completed</p>
          <p className="mt-1 text-lg font-semibold">
            {completed.length} / {items.length}
          </p>
          <p className="text-xs text-muted-foreground">
            {items.length - completed.length} still open
          </p>
        </div>
        <div className="rounded-md bg-muted/60 px-3.5 py-2.5">
          <p className="text-xs text-muted-foreground">Time planned vs actual</p>
          <p className="mt-1 text-lg font-semibold">
            {actualMinutes}m / {plannedMinutes}m
          </p>
          <p className="text-xs text-muted-foreground">Logged for {format(parseISO(date), 'MMM d')}</p>
        </div>
      </Card>

      <Card className="space-y-3">
        <CardTitle>Schedule a task for {format(parseISO(date), 'MMM d, yyyy')}</CardTitle>
        <div className="grid gap-3 md:grid-cols-[1fr_1fr_130px_auto]">
          <Input
            placeholder="Task title (e.g. Solve 3 Graph problems)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Select
            value={topicId}
            onChange={(e) => {
              const id = e.target.value
              setTopicId(id)
              if (!title.trim() && id) {
                const selected = topics.find((t) => t.id === id)
                if (selected) setTitle(selected.title)
              }
            }}
          >
            <option value="">Assign roadmap topic (optional)</option>
            {topics.map((t) => (
              <option key={t.id} value={t.id}>
                {trackNameById.get(t.track_id) ?? 'Topic'} — {t.title}
              </option>
            ))}
          </Select>
          <Input
            type="number"
            min={5}
            step={5}
            value={estimated}
            onChange={(e) => setEstimated(Number(e.target.value))}
            title="Estimated minutes"
            placeholder="Est. mins"
          />
          <Button
            onClick={() => {
              const topic = topics.find((t) => t.id === topicId)
              const resolvedTitle = title.trim() || topic?.title
              if (!resolvedTitle) return
              void saveDaily({
                title: resolvedTitle,
                task_date: date,
                topic_id: topicId || null,
                estimated_minutes: Math.max(5, estimated),
                status: 'not_started',
              })
              setTitle('')
              setTopicId('')
            }}
          >
            <Plus className="h-4 w-4" />
            Add task
          </Button>
        </div>
      </Card>

      <div className="space-y-2.5">
        {items.length === 0 ? (
          <Card className="py-8 text-center text-sm text-muted-foreground">
            No tasks planned for {format(parseISO(date), 'MMM d, yyyy')}.
          </Card>
        ) : (
          items.map((item) => {
            const linkedTopic = item.topic_id ? topics.find((t) => t.id === item.topic_id) : undefined
            const topicAlreadyDone = Boolean(item.topic_id && completedTopicIds.has(item.topic_id))
            return (
              <DailyItemCard
                key={`${item.id}-${item.actual_minutes}-${item.notes ?? ''}-${item.status}`}
                item={item}
                linkedTopicTitle={linkedTopic?.title}
                topicAlreadyDone={topicAlreadyDone}
                onSave={(patch) => void saveDaily({ ...item, ...patch })}
                onDelete={() => void deleteDaily(item.id)}
                onCompleteTopic={
                  linkedTopic && !topicAlreadyDone
                    ? () => void setTopicStatus(linkedTopic, 'completed')
                    : undefined
                }
                onCopyToday={
                  date !== todayISO() && item.status !== 'completed'
                    ? () =>
                        void saveDaily({
                          title: item.title,
                          task_date: todayISO(),
                          topic_id: item.topic_id,
                          user_task_id: item.user_task_id,
                          estimated_minutes: item.estimated_minutes,
                          status: 'not_started',
                          notes: item.notes,
                        })
                    : undefined
                }
              />
            )
          })
        )}
      </div>

      <Card>
        <CardTitle>Weekly Summary</CardTitle>
        <p className="mt-1 text-xs text-muted-foreground">Click any day to inspect or plan</p>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-7">
          {weekly.map((d) => {
            const active = d.day === date
            return (
              <button
                key={d.day}
                type="button"
                onClick={() => setDate(d.day)}
                className={`rounded-lg border p-2.5 text-center text-xs transition-colors ${
                  active
                    ? 'border-primary bg-primary/15 text-foreground'
                    : 'border-border/60 bg-muted/50 hover:bg-muted'
                }`}
              >
                <p className="font-semibold">
                  {d.label} {d.dateNum}
                </p>
                <p className="mt-1 text-sm font-medium">
                  {d.done}/{d.total}
                </p>
                {d.leftover > 0 ? (
                  <p className="mt-0.5 text-amber-400">{d.leftover} open</p>
                ) : d.total > 0 ? (
                  <p className="mt-0.5 text-emerald-400">All done</p>
                ) : (
                  <p className="mt-0.5 text-muted-foreground">—</p>
                )}
              </button>
            )
          })}
        </div>
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-accent" />
          <CardTitle>Log Quick Study Session (Today)</CardTitle>
        </div>
        <div className="grid gap-3 sm:grid-cols-[140px_1fr_auto]">
          <Input
            type="number"
            min={1}
            value={sessionMinutes}
            onChange={(e) => setSessionMinutes(Number(e.target.value))}
            placeholder="Minutes"
          />
          <Input
            placeholder="Optional session notes (e.g. Solved 4 DP mediums)"
            value={sessionNotes}
            onChange={(e) => setSessionNotes(e.target.value)}
          />
          <Button
            onClick={() => {
              if (sessionMinutes <= 0) return
              void logHours(sessionMinutes, sessionNotes.trim() || undefined)
              setSessionNotes('')
            }}
          >
            Record session
          </Button>
        </div>
      </Card>
    </div>
  )
}

function DailyItemCard({
  item,
  linkedTopicTitle,
  topicAlreadyDone,
  onSave,
  onDelete,
  onCompleteTopic,
  onCopyToday,
}: {
  item: DailyTask
  linkedTopicTitle?: string
  topicAlreadyDone: boolean
  onSave: (patch: Partial<DailyTask>) => void
  onDelete: () => void
  onCompleteTopic?: () => void
  onCopyToday?: () => void
}) {
  const [minutes, setMinutes] = useState(item.actual_minutes)
  const [notes, setNotes] = useState(item.notes ?? '')
  const isDone = item.status === 'completed'

  return (
    <Card className="space-y-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          <Checkbox
            checked={isDone}
            onCheckedChange={() =>
              onSave({
                status: isDone ? 'in_progress' : 'completed',
                actual_minutes: minutes,
                notes: notes || null,
              })
            }
          />
          <div className="min-w-0">
            <p className={`font-medium ${isDone ? 'text-muted-foreground line-through' : ''}`}>
              {item.title}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>Est. {item.estimated_minutes}m</span>
              <span>·</span>
              <span>Actual {item.actual_minutes}m</span>
              {linkedTopicTitle ? (
                <Badge variant="outline">Topic: {linkedTopicTitle}</Badge>
              ) : null}
              {topicAlreadyDone ? <Badge variant="success">Topic Completed</Badge> : null}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {onCopyToday ? (
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs"
              onClick={onCopyToday}
              title="Copy unfinished task to today"
            >
              Copy to Today
            </Button>
          ) : null}
          {onCompleteTopic ? (
            <Button
              size="sm"
              variant="outline"
              className="h-8 gap-1 text-xs"
              onClick={onCompleteTopic}
              title="Mark linked roadmap topic as completed"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Complete Topic</span>
            </Button>
          ) : null}
          <Button
            size="sm"
            variant="ghost"
            aria-label={`Remove ${item.title}`}
            onClick={onDelete}
          >
            <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
          </Button>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-[160px_140px_1fr]">
        <Select
          value={item.status}
          onChange={(e) =>
            onSave({
              status: e.target.value as TaskStatus,
              actual_minutes: minutes,
              notes: notes || null,
            })
          }
        >
          <option value="not_started">Not Started</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </Select>
        <Input
          type="number"
          min={0}
          value={minutes}
          onChange={(e) => setMinutes(Number(e.target.value))}
          onBlur={() => {
            if (minutes !== item.actual_minutes) {
              onSave({ actual_minutes: minutes })
            }
          }}
          placeholder="Actual mins"
          title="Actual minutes spent (saves on blur)"
        />
        <Input
          placeholder="Session notes (saves on blur)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={() => {
            if (notes !== (item.notes ?? '')) {
              onSave({ notes: notes || null })
            }
          }}
        />
      </div>
    </Card>
  )
}
