import { clsx, type ClassValue } from 'clsx'
import { format, parseISO } from 'date-fns'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function pct(completed: number, total: number) {
  if (!total) return 0
  return Math.round((completed / total) * 1000) / 10
}

export function formatDate(value: string | Date | null | undefined) {
  if (!value) return '—'
  let d: Date
  if (typeof value === 'string') {
    d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? parseISO(value) : new Date(value)
  } else {
    d = value
  }
  if (Number.isNaN(d.getTime())) return '—'
  return format(d, 'MMM d, yyyy')
}

export function toLocalISODate(date: Date) {
  return format(date, 'yyyy-MM-dd')
}

export function todayISO() {
  return format(new Date(), 'yyyy-MM-dd')
}

export function startOfWeekISO(date = new Date()) {
  const d = new Date(date)
  const day = d.getDay()
  const diff = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diff)
  return format(d, 'yyyy-MM-dd')
}

export function xpForDifficulty(difficulty: string) {
  if (difficulty === 'hard') return 30
  if (difficulty === 'medium') return 20
  return 10
}

export function statusLabel(status: string) {
  if (status === 'completed') return 'Completed'
  if (status === 'in_progress') return 'In Progress'
  return 'Not Started'
}

export function priorityLabel(priority: string) {
  if (priority === 'high') return 'High'
  if (priority === 'low') return 'Low'
  return 'Medium'
}

export function difficultyLabel(difficulty: string) {
  if (difficulty === 'hard') return 'Hard'
  if (difficulty === 'medium') return 'Medium'
  return 'Normal'
}

const LEVELS = [
  { level: 1, title: 'Initiate', minXp: 0 },
  { level: 2, title: 'Builder', minXp: 150 },
  { level: 3, title: 'Solver', minXp: 450 },
  { level: 4, title: 'Engineer', minXp: 1000 },
  { level: 5, title: 'Architect', minXp: 2000 },
  { level: 6, title: 'Specialist', minXp: 3500 },
  { level: 7, title: 'Placement Ready', minXp: 5500 },
]

export function xpLevelInfo(totalXp: number) {
  let current = LEVELS[0]
  let next: (typeof LEVELS)[number] | null = LEVELS[1]
  for (let i = 0; i < LEVELS.length; i += 1) {
    if (totalXp >= LEVELS[i].minXp) {
      current = LEVELS[i]
      next = LEVELS[i + 1] ?? null
    }
  }
  const progress = next
    ? Math.min(100, Math.round(((totalXp - current.minXp) / (next.minXp - current.minXp)) * 100))
    : 100
  return { current, next, progress }
}
