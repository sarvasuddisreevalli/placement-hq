import { format, parseISO, subDays } from 'date-fns'
import type { DailyTask, Phase, StudySession, TaskStatus, Topic, Track, UserTask } from '@/types/database'
import { pct, todayISO } from '@/lib/utils'

export function topicStatus(topicId: string, tasks: UserTask[]): TaskStatus {
  return tasks.find((t) => t.topic_id === topicId)?.status ?? 'not_started'
}

export function countsFor(topics: Topic[], tasks: UserTask[]) {
  const statusMap = new Map<string, TaskStatus>()
  for (const task of tasks) {
    if (task.topic_id) statusMap.set(task.topic_id, task.status)
  }
  let completed = 0
  let inProgress = 0
  for (const topic of topics) {
    const status = statusMap.get(topic.id) ?? 'not_started'
    if (status === 'completed') completed += 1
    else if (status === 'in_progress') inProgress += 1
  }
  const total = topics.length
  return {
    total,
    completed,
    inProgress,
    pending: total - completed - inProgress,
    percent: pct(completed, total),
  }
}

export function currentPhase(phases: Phase[], tracks: Track[], topics: Topic[], tasks: UserTask[]) {
  const sorted = [...phases].sort((a, b) => a.sort_order - b.sort_order)
  for (const phase of sorted) {
    const phaseTopics = topicsForPhase(phase.id, tracks, topics)
    const { percent } = countsFor(phaseTopics, tasks)
    if (percent < 100) return phase
  }
  return sorted[sorted.length - 1] ?? null
}

export function topicsForPhase(phaseId: string, tracks: Track[], topics: Topic[]) {
  const trackIds = new Set(tracks.filter((t) => t.phase_id === phaseId).map((t) => t.id))
  return topics.filter((t) => trackIds.has(t.track_id))
}

export function topicsForTrack(trackId: string, topics: Topic[]) {
  return topics.filter((t) => t.track_id === trackId)
}

export function computeStreak(sessions: StudySession[], daily: DailyTask[], tasks: UserTask[]) {
  const days = new Set<string>()
  for (const s of sessions) {
    if (s.minutes > 0) days.add(s.session_date)
  }
  for (const d of daily) {
    if (d.status === 'completed') days.add(d.task_date)
  }
  for (const t of tasks) {
    if (t.completion_date) {
      const localDay = format(new Date(t.completion_date), 'yyyy-MM-dd')
      days.add(localDay)
    }
  }
  const today = todayISO()
  let cursor = parseISO(today)
  // If no activity logged today yet, check if yesterday kept the streak alive
  if (!days.has(today)) {
    const yesterday = format(subDays(cursor, 1), 'yyyy-MM-dd')
    if (!days.has(yesterday)) return 0
    cursor = subDays(cursor, 1)
  }
  let streak = 0
  while (days.has(format(cursor, 'yyyy-MM-dd'))) {
    streak += 1
    cursor = subDays(cursor, 1)
  }
  return streak
}

export function motivationalCopy(percent: number, streak: number, overdue: number) {
  if (overdue > 0) {
    return {
      headline: 'Time to focus on your pending tasks.',
      subtext: `You have ${overdue} overdue ${overdue === 1 ? 'task' : 'tasks'}. Clear one priority item to regain momentum.`,
    }
  }
  if (percent >= 80) {
    return {
      headline: 'Excellent progress! Keep going.',
      subtext: 'You are in the final stretch of your placement roadmap. Stay sharp with mock interviews and projects.',
    }
  }
  if (streak >= 7) {
    return {
      headline: 'Your consistency is improving.',
      subtext: `${streak} consecutive days of focused execution. Daily compounding beats last-minute cramming.`,
    }
  }
  if (percent > 0) {
    return {
      headline: 'One more topic completed!',
      subtext: 'Steady progress across your tracks builds lasting confidence. Pick your next high-leverage topic.',
    }
  }
  return {
    headline: 'Ready to launch your placement sprint.',
    subtext: 'Start with one topic today or schedule your first study block in Daily Planner.',
  }
}
