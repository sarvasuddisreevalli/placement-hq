import { Calendar, Clock, FileText, Plus, Search, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { TaskEditorDialog } from '@/components/TaskEditorDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { useData, type TaskDraft } from '@/context/data-context'
import { difficultyLabel, formatDate, priorityLabel, statusLabel, todayISO } from '@/lib/utils'
import type { Priority, TaskStatus } from '@/types/database'

const emptyDraft: TaskDraft = {
  title: '',
  status: 'not_started',
  priority: 'medium',
  difficulty: 'medium',
  is_custom: true,
}

const PAGE_SIZE = 50

export function TasksPage() {
  const { tasks, topics, phases, tracks, saveTask, deleteTask, setTopicStatus } = useData()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [priority, setPriority] = useState('all')
  const [phaseFilter, setPhaseFilter] = useState('all')
  const [trackFilter, setTrackFilter] = useState('all')
  const [sort, setSort] = useState('deadline')
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<TaskDraft>(emptyDraft)

  const today = todayISO()

  const availableTracks = useMemo(() => {
    if (phaseFilter === 'all' || phaseFilter === 'custom') return tracks
    return tracks.filter((t) => t.phase_id === phaseFilter)
  }, [tracks, phaseFilter])

  const rows = useMemo(() => {
    const custom = tasks.filter((t) => t.is_custom || !t.topic_id)
    const topicRows = topics.map((topic) => {
      const existing = tasks.find((t) => t.topic_id === topic.id)
      const track = tracks.find((tr) => tr.id === topic.track_id)
      const phase = phases.find((p) => p.id === track?.phase_id)
      return {
        id: existing?.id ?? topic.id,
        title: topic.title,
        status: (existing?.status ?? 'not_started') as TaskStatus,
        priority: (existing?.priority ?? 'medium') as Priority,
        difficulty: existing?.difficulty ?? topic.default_difficulty,
        deadline: existing?.deadline ?? null,
        completionDate: existing?.completion_date ?? null,
        notes: existing?.notes ?? null,
        estimatedHours: existing?.estimated_hours ?? 0,
        actualHours: existing?.actual_hours ?? 0,
        topicId: topic.id,
        phaseId: phase?.id ?? null,
        trackId: track?.id ?? null,
        isCustom: false,
        phaseName: phase?.name ?? '',
        trackName: track?.name ?? '',
        task: existing,
      }
    })
    const customRows = custom.map((t) => ({
      id: t.id,
      title: t.title,
      status: t.status,
      priority: t.priority,
      difficulty: t.difficulty,
      deadline: t.deadline,
      completionDate: t.completion_date,
      notes: t.notes,
      estimatedHours: t.estimated_hours ?? 0,
      actualHours: t.actual_hours ?? 0,
      topicId: null as string | null,
      phaseId: t.phase_id,
      trackId: t.track_id,
      isCustom: true,
      phaseName: phases.find((p) => p.id === t.phase_id)?.name ?? 'Custom',
      trackName: tracks.find((tr) => tr.id === t.track_id)?.name ?? 'Personal Task',
      task: t,
    }))

    let all = [...customRows, ...topicRows]
    const query = q.trim().toLowerCase()
    if (query) {
      all = all.filter(
        (r) =>
          r.title.toLowerCase().includes(query) ||
          r.trackName.toLowerCase().includes(query) ||
          r.phaseName.toLowerCase().includes(query) ||
          (r.notes?.toLowerCase().includes(query) ?? false),
      )
    }
    if (status !== 'all') all = all.filter((r) => r.status === status)
    if (priority !== 'all') all = all.filter((r) => r.priority === priority)
    if (phaseFilter === 'custom') {
      all = all.filter((r) => r.isCustom)
    } else if (phaseFilter !== 'all') {
      all = all.filter((r) => r.phaseId === phaseFilter)
    }
    if (trackFilter !== 'all') {
      all = all.filter((r) => r.trackId === trackFilter)
    }

    all.sort((a, b) => {
      if (sort === 'priority') {
        const order: Record<Priority, number> = { high: 0, medium: 1, low: 2 }
        return order[a.priority] - order[b.priority]
      }
      if (sort === 'status') {
        const order: Record<TaskStatus, number> = { in_progress: 0, not_started: 1, completed: 2 }
        return order[a.status] - order[b.status]
      }
      if (sort === 'title') {
        return a.title.localeCompare(b.title)
      }
      return (a.deadline ?? '9999-12-31').localeCompare(b.deadline ?? '9999-12-31')
    })
    return all
  }, [tasks, topics, tracks, phases, q, status, priority, phaseFilter, trackFilter, sort])

  function openEdit(row: (typeof rows)[number]) {
    if (row.task) {
      setDraft({
        id: row.task.id,
        title: row.task.title,
        description: row.task.description ?? '',
        phase_id: row.task.phase_id,
        track_id: row.task.track_id,
        topic_id: row.task.topic_id,
        status: row.task.status,
        priority: row.task.priority,
        difficulty: row.task.difficulty,
        start_date: row.task.start_date,
        deadline: row.task.deadline,
        notes: row.task.notes,
        estimated_hours: row.task.estimated_hours,
        actual_hours: row.task.actual_hours,
        is_custom: row.task.is_custom,
      })
    } else {
      const topic = topics.find((t) => t.id === row.topicId)
      const track = tracks.find((tr) => tr.id === topic?.track_id)
      setDraft({
        title: row.title,
        topic_id: row.topicId,
        phase_id: track?.phase_id ?? null,
        track_id: topic?.track_id ?? null,
        status: 'not_started',
        priority: 'medium',
        difficulty: topic?.default_difficulty ?? 'medium',
        is_custom: false,
      })
    }
    setOpen(true)
  }

  function handleQuickStatus(row: (typeof rows)[number], nextStatus: TaskStatus) {
    if (row.topicId) {
      const topic = topics.find((t) => t.id === row.topicId)
      if (topic) void setTopicStatus(topic, nextStatus)
      return
    }
    if (row.task) {
      void saveTask({
        id: row.task.id,
        title: row.task.title,
        description: row.task.description ?? undefined,
        phase_id: row.task.phase_id,
        track_id: row.task.track_id,
        topic_id: null,
        status: nextStatus,
        priority: row.task.priority,
        difficulty: row.task.difficulty,
        start_date: row.task.start_date,
        deadline: row.task.deadline,
        notes: row.task.notes,
        estimated_hours: row.task.estimated_hours,
        actual_hours: row.task.actual_hours,
        is_custom: true,
      })
    }
  }

  const visibleRows = rows.slice(0, limit)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">My Tasks</h2>
          <p className="text-sm text-muted-foreground">
            Every roadmap topic is an independent task alongside your custom tasks.
          </p>
        </div>
        <Button
          onClick={() => {
            setDraft(emptyDraft)
            setOpen(true)
          }}
        >
          <Plus className="h-4 w-4" />
          Add custom task
        </Button>
      </div>

      <Card className="space-y-3">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative md:col-span-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search tasks, tracks, notes..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setLimit(PAGE_SIZE)
              }}
            />
          </div>
          <Select
            value={phaseFilter}
            onChange={(e) => {
              setPhaseFilter(e.target.value)
              setTrackFilter('all')
              setLimit(PAGE_SIZE)
            }}
          >
            <option value="all">All phases & custom</option>
            <option value="custom">Custom tasks only</option>
            {phases.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
          <Select
            value={trackFilter}
            onChange={(e) => {
              setTrackFilter(e.target.value)
              setLimit(PAGE_SIZE)
            }}
          >
            <option value="all">All tracks</option>
            {availableTracks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setLimit(PAGE_SIZE)
            }}
          >
            <option value="all">All statuses</option>
            <option value="not_started">Not Started</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </Select>
          <Select
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value)
              setLimit(PAGE_SIZE)
            }}
          >
            <option value="all">All priorities</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </Select>
          <Select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="deadline">Sort by deadline</option>
            <option value="priority">Sort by priority</option>
            <option value="status">Sort by status</option>
            <option value="title">Sort alphabetically</option>
          </Select>
        </div>
        {q || status !== 'all' || priority !== 'all' || phaseFilter !== 'all' || trackFilter !== 'all' ? (
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setQ('')
                setStatus('all')
                setPriority('all')
                setPhaseFilter('all')
                setTrackFilter('all')
                setLimit(PAGE_SIZE)
              }}
            >
              Reset filters
            </Button>
          </div>
        ) : null}
      </Card>

      <div className="space-y-2">
        {visibleRows.length === 0 ? (
          <Card className="py-10 text-center text-sm text-muted-foreground">
            No tasks match your filters.
          </Card>
        ) : (
          visibleRows.map((row) => {
            const isOverdue = Boolean(row.deadline && row.deadline < today && row.status !== 'completed')
            const isDone = row.status === 'completed'
            return (
              <Card
                key={row.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <Checkbox
                    checked={isDone}
                    onCheckedChange={() =>
                      handleQuickStatus(row, isDone ? 'in_progress' : 'completed')
                    }
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={`font-medium ${isDone ? 'text-muted-foreground line-through' : ''}`}>
                        {row.title}
                      </p>
                      {row.isCustom ? <Badge variant="default">Custom</Badge> : null}
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {row.phaseName} · {row.trackName}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                      <Badge
                        variant={
                          row.status === 'completed'
                            ? 'success'
                            : row.status === 'in_progress'
                              ? 'warn'
                              : 'muted'
                        }
                      >
                        {statusLabel(row.status)}
                      </Badge>
                      <Badge variant={row.priority === 'high' ? 'warn' : 'outline'}>
                        {priorityLabel(row.priority)}
                      </Badge>
                      <Badge variant="outline">{difficultyLabel(row.difficulty)}</Badge>
                      {row.deadline ? (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] ${
                            isOverdue
                              ? 'bg-destructive/15 text-destructive'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          <Calendar className="h-3 w-3" />
                          Due {formatDate(row.deadline)}
                        </span>
                      ) : null}
                      {(row.estimatedHours > 0 || row.actualHours > 0) ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {row.actualHours}/{row.estimatedHours}h
                        </span>
                      ) : null}
                      {row.notes ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-primary">
                          <FileText className="h-3 w-3" />
                          Has notes
                        </span>
                      ) : null}
                      {row.completionDate ? (
                        <span className="text-[11px] text-emerald-400">
                          Completed {formatDate(row.completionDate)}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pl-11 sm:pl-0">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleQuickStatus(row, isDone ? 'in_progress' : 'completed')}
                  >
                    {isDone ? 'Reopen' : 'Complete'}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => openEdit(row)}>
                    Edit
                  </Button>
                  {row.isCustom ? (
                    <Button
                      size="sm"
                      variant="destructive"
                      aria-label={`Delete ${row.title}`}
                      onClick={() => void deleteTask(row.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  ) : null}
                </div>
              </Card>
            )
          })
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          Showing {visibleRows.length} of {rows.length} tasks
        </span>
        {visibleRows.length < rows.length ? (
          <Button variant="outline" size="sm" onClick={() => setLimit((n) => n + PAGE_SIZE)}>
            Show more ({Math.min(PAGE_SIZE, rows.length - visibleRows.length)} more)
          </Button>
        ) : null}
      </div>

      <TaskEditorDialog
        open={open}
        onOpenChange={setOpen}
        draft={draft}
        setDraft={setDraft}
        onSave={saveTask}
      />
    </div>
  )
}
