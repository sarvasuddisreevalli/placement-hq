import {
  BookOpen,
  Calendar,
  ChevronDown,
  FileText,
  Pencil,
  Search,
  Sparkles,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { TaskEditorDialog } from '@/components/TaskEditorDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { Select } from '@/components/ui/select'
import { useData, type TaskDraft } from '@/context/data-context'
import { countsFor, topicsForPhase, topicsForTrack } from '@/lib/progress'
import { difficultyLabel, formatDate, statusLabel, xpForDifficulty } from '@/lib/utils'
import type { TaskStatus, Topic, UserTask } from '@/types/database'

const emptyDraft: TaskDraft = {
  title: '',
  status: 'not_started',
  priority: 'medium',
  difficulty: 'medium',
  is_custom: false,
}

export function RoadmapPage() {
  const {
    phases,
    tracks,
    topics,
    tasks,
    stats: overallStats,
    specializations,
    userSpecializations,
    setTopicStatus,
    saveTask,
    setSpecializations,
  } = useData()

  const [phaseToggles, setPhaseToggles] = useState<Record<string, boolean>>({})
  const [openTracks, setOpenTracks] = useState<Record<string, boolean>>({})
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all')
  const [editorOpen, setEditorOpen] = useState(false)
  const [draft, setDraft] = useState<TaskDraft>(emptyDraft)

  const primary = userSpecializations.find((s) => s.role === 'primary')?.specialization_id ?? ''
  const secondary = userSpecializations.find((s) => s.role === 'secondary')?.specialization_id ?? ''

  const specByTrack = useMemo(() => {
    const map = new Map<string, { role: 'primary' | 'secondary'; name: string }>()
    for (const us of userSpecializations) {
      const spec = specializations.find((s) => s.id === us.specialization_id)
      if (spec) map.set(spec.track_id, { role: us.role, name: spec.name })
    }
    return map
  }, [specializations, userSpecializations])

  const taskByTopicId = useMemo(() => {
    const map = new Map<string, UserTask>()
    for (const t of tasks) {
      if (t.topic_id) map.set(t.topic_id, t)
    }
    return map
  }, [tasks])

  const grouped = useMemo(() => {
    const query = search.trim().toLowerCase()
    return phases.map((phase) => {
      const allPhaseTopics = topicsForPhase(phase.id, tracks, topics)
      const phaseStats = countsFor(allPhaseTopics, tasks)
      const phaseTracks = tracks
        .filter((t) => t.phase_id === phase.id)
        .map((track) => {
          const allTrackTopics = topicsForTrack(track.id, topics)
          const trackStats = countsFor(allTrackTopics, tasks)
          const filteredTopics = allTrackTopics.filter((topic) => {
            const st = taskByTopicId.get(topic.id)?.status ?? 'not_started'
            if (statusFilter !== 'all' && st !== statusFilter) return false
            if (query && !topic.title.toLowerCase().includes(query) && !track.name.toLowerCase().includes(query)) {
              return false
            }
            return true
          })

          // Group by group_label preserving order
          const groups: { label: string | null; items: Topic[] }[] = []
          for (const topic of filteredTopics) {
            const last = groups[groups.length - 1]
            if (last && last.label === topic.group_label) {
              last.items.push(topic)
            } else {
              groups.push({ label: topic.group_label, items: [topic] })
            }
          }

          return { track, groups, filteredCount: filteredTopics.length, stats: trackStats }
        })
        .filter((item) => (!query && statusFilter === 'all') || item.filteredCount > 0)

      return { phase, tracks: phaseTracks, stats: phaseStats }
    })
  }, [phases, tracks, topics, tasks, taskByTopicId, search, statusFilter])

  function isPhaseOpen(phaseId: string, sortOrder: number) {
    if (search.trim() || statusFilter !== 'all') return true
    if (phaseId in phaseToggles) return phaseToggles[phaseId]
    return sortOrder === 1
  }

  function togglePhase(phaseId: string, sortOrder: number) {
    const currentlyOpen = isPhaseOpen(phaseId, sortOrder)
    setPhaseToggles((prev) => ({ ...prev, [phaseId]: !currentlyOpen }))
  }

  function expandAll() {
    setPhaseToggles(Object.fromEntries(phases.map((p) => [p.id, true])))
    setOpenTracks(Object.fromEntries(tracks.map((t) => [t.id, true])))
  }

  function collapseAll() {
    setPhaseToggles(Object.fromEntries(phases.map((p) => [p.id, false])))
    setOpenTracks({})
  }

  function openTopicEditor(topic: Topic) {
    const existing = taskByTopicId.get(topic.id)
    const track = tracks.find((tr) => tr.id === topic.track_id)
    if (existing) {
      setDraft({
        id: existing.id,
        title: existing.title,
        description: existing.description ?? '',
        phase_id: existing.phase_id,
        track_id: existing.track_id,
        topic_id: existing.topic_id,
        status: existing.status,
        priority: existing.priority,
        difficulty: existing.difficulty,
        start_date: existing.start_date,
        deadline: existing.deadline,
        notes: existing.notes,
        estimated_hours: existing.estimated_hours,
        actual_hours: existing.actual_hours,
        is_custom: false,
      })
    } else {
      setDraft({
        title: topic.title,
        topic_id: topic.id,
        phase_id: track?.phase_id ?? null,
        track_id: topic.track_id,
        status: 'not_started',
        priority: 'medium',
        difficulty: topic.default_difficulty,
        is_custom: false,
      })
    }
    setEditorOpen(true)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">My Roadmap</h2>
          <p className="text-sm text-muted-foreground">
            Four-phase curriculum · {overallStats.completed} of {overallStats.total} topics completed ({overallStats.percent}%)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={expandAll}>
            Expand all
          </Button>
          <Button variant="outline" size="sm" onClick={collapseAll}>
            Collapse all
          </Button>
          <Badge variant="default" className="gap-1.5 px-3 py-1">
            <BookOpen className="h-3.5 w-3.5" />
            {overallStats.inProgress} in progress
          </Badge>
        </div>
      </div>

      <Card className="space-y-4">
        <div className="grid gap-3 md:grid-cols-[1fr_200px]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search topics or tracks (e.g. Dynamic Programming, Docker, RAG)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | TaskStatus)}
          >
            <option value="all">All statuses</option>
            <option value="not_started">Not Started</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </Select>
        </div>
      </Card>

      <Card className="border-primary/25 bg-gradient-to-br from-primary/10 via-card to-accent/5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <h3 className="font-semibold">Phase 3 Specialization Focus</h3>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          All five Phase 3 specialization tracks remain independent. Choose your primary and secondary targets.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">Primary Specialization</span>
            <Select
              value={primary}
              onChange={(e) =>
                void setSpecializations(
                  e.target.value || null,
                  secondary && secondary !== e.target.value ? secondary : null,
                )
              }
            >
              <option value="">Select primary specialization</option>
              {specializations.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">Secondary Specialization</span>
            <Select
              value={secondary}
              onChange={(e) =>
                void setSpecializations(
                  primary || null,
                  e.target.value && e.target.value !== primary ? e.target.value : null,
                )
              }
            >
              <option value="">Select secondary specialization</option>
              {specializations.map((s) => (
                <option key={s.id} value={s.id} disabled={s.id === primary}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </Card>

      <div className="space-y-4">
        {grouped.map(({ phase, tracks: phaseTracks, stats }) => {
          const expanded = isPhaseOpen(phase.id, phase.sort_order)
          return (
            <Card key={phase.id} className="overflow-hidden p-0">
              <button
                type="button"
                className="flex w-full items-center justify-between gap-4 p-4 text-left transition-colors hover:bg-muted/30 sm:p-5"
                onClick={() => togglePhase(phase.id, phase.sort_order)}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold sm:text-lg">{phase.name}</h3>
                    <Badge variant={stats.percent === 100 ? 'success' : 'default'}>
                      {stats.percent}%
                    </Badge>
                  </div>
                  {phase.description ? (
                    <p className="mt-1 text-sm text-muted-foreground">{phase.description}</p>
                  ) : null}
                  <div className="mt-3 max-w-xl">
                    <Progress value={stats.percent} />
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {stats.completed}/{stats.total} completed · {stats.inProgress} in progress · {stats.pending} pending
                    </p>
                  </div>
                </div>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200 ${
                    expanded ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {expanded ? (
                <div className="space-y-2.5 border-t border-border bg-background/40 p-3 sm:p-4">
                  {phaseTracks.length === 0 ? (
                    <p className="py-4 text-center text-sm text-muted-foreground">
                      No topics match your current filter in this phase.
                    </p>
                  ) : (
                    phaseTracks.map(({ track, groups, stats: trackStats }) => {
                      const tOpen = Boolean(
                        openTracks[track.id] || search.trim() || statusFilter !== 'all',
                      )
                      const specFocus = specByTrack.get(track.id)
                      return (
                        <div
                          key={track.id}
                          className="overflow-hidden rounded-lg border border-border/70 bg-card/60"
                        >
                          <button
                            type="button"
                            className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors hover:bg-muted/40"
                            onClick={() =>
                              setOpenTracks((prev) => ({ ...prev, [track.id]: !prev[track.id] }))
                            }
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-medium">{track.name}</p>
                                {specFocus ? (
                                  <Badge variant={specFocus.role === 'primary' ? 'default' : 'warn'}>
                                    {specFocus.role === 'primary' ? 'Primary' : 'Secondary'}
                                  </Badge>
                                ) : null}
                                {trackStats.percent === 100 ? (
                                  <Badge variant="success">Complete</Badge>
                                ) : null}
                              </div>
                              <div className="mt-1.5 flex items-center gap-3">
                                <Progress value={trackStats.percent} className="h-1.5 max-w-44" />
                                <span className="text-xs text-muted-foreground">
                                  {trackStats.completed}/{trackStats.total} · {trackStats.percent}%
                                </span>
                              </div>
                            </div>
                            <ChevronDown
                              className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                                tOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </button>

                          {tOpen ? (
                            <div className="space-y-3 border-t border-border/60 px-2.5 py-3 sm:px-3.5">
                              {groups.map((group) => (
                                <div key={group.label ?? 'default'} className="space-y-1.5">
                                  {group.label ? (
                                    <p className="px-2 pt-1 text-xs font-semibold tracking-wider text-primary uppercase">
                                      {group.label}
                                    </p>
                                  ) : null}
                                  <div className="divide-y divide-border/40 rounded-md border border-border/50 bg-background/50">
                                    {group.items.map((topic) => {
                                      const task = taskByTopicId.get(topic.id)
                                      const status = task?.status ?? 'not_started'
                                      const difficulty = task?.difficulty ?? topic.default_difficulty
                                      const displayTitle =
                                        group.label && topic.title.startsWith(`${group.label}: `)
                                          ? topic.title.slice(group.label.length + 2)
                                          : topic.title
                                      const isDone = status === 'completed'

                                      return (
                                        <div
                                          key={topic.id}
                                          className="flex flex-col gap-2 px-2.5 py-2 transition-colors hover:bg-muted/25 sm:flex-row sm:items-center sm:justify-between"
                                        >
                                          <div className="flex min-w-0 items-center gap-2">
                                            <Checkbox
                                              checked={isDone}
                                              onCheckedChange={() =>
                                                void setTopicStatus(
                                                  topic,
                                                  isDone ? 'in_progress' : 'completed',
                                                )
                                              }
                                            />
                                            <div className="min-w-0 flex-1">
                                              <p
                                                className={`text-sm font-medium ${
                                                  isDone ? 'text-muted-foreground line-through' : ''
                                                }`}
                                              >
                                                {displayTitle}
                                              </p>
                                              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                                                <Badge
                                                  variant={
                                                    status === 'completed'
                                                      ? 'success'
                                                      : status === 'in_progress'
                                                        ? 'warn'
                                                        : 'muted'
                                                  }
                                                >
                                                  {statusLabel(status)}
                                                </Badge>
                                                <span className="rounded bg-muted/70 px-1.5 py-0.5">
                                                  {difficultyLabel(difficulty)} · {xpForDifficulty(difficulty)} XP
                                                </span>
                                                {task?.priority === 'high' ? (
                                                  <Badge variant="warn">High Priority</Badge>
                                                ) : null}
                                                {task?.deadline ? (
                                                  <span className="inline-flex items-center gap-1 text-accent">
                                                    <Calendar className="h-3 w-3" />
                                                    {formatDate(task.deadline)}
                                                  </span>
                                                ) : null}
                                                {task?.notes ? (
                                                  <span
                                                    className="inline-flex items-center gap-1 text-primary"
                                                    title={task.notes}
                                                  >
                                                    <FileText className="h-3 w-3" />
                                                    Note
                                                  </span>
                                                ) : null}
                                              </div>
                                            </div>
                                          </div>

                                          <div className="flex items-center gap-2 pl-11 sm:pl-0">
                                            <Select
                                              aria-label={`Status for ${topic.title}`}
                                              className="h-8 w-32 text-xs"
                                              value={status}
                                              onChange={(e) =>
                                                void setTopicStatus(topic, e.target.value as TaskStatus)
                                              }
                                            >
                                              <option value="not_started">Not Started</option>
                                              <option value="in_progress">In Progress</option>
                                              <option value="completed">Completed</option>
                                            </Select>
                                            <Button
                                              size="sm"
                                              variant="ghost"
                                              className="h-8 px-2"
                                              onClick={() => openTopicEditor(topic)}
                                              aria-label={`Edit ${topic.title}`}
                                            >
                                              <Pencil className="h-3.5 w-3.5" />
                                            </Button>
                                          </div>
                                        </div>
                                      )
                                    })}
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      )
                    })
                  )}
                </div>
              ) : null}
            </Card>
          )
        })}
      </div>

      <TaskEditorDialog
        open={editorOpen}
        onOpenChange={setEditorOpen}
        draft={draft}
        setDraft={setDraft}
        onSave={saveTask}
      />
    </div>
  )
}
