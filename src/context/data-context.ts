import { createContext, useContext } from 'react'
import type { countsFor } from '@/lib/progress'
import type {
  Achievement,
  DailyTask,
  Difficulty,
  Phase,
  Priority,
  Profile,
  Specialization,
  StudySession,
  TaskStatus,
  Topic,
  Track,
  UserAchievement,
  UserSpecialization,
  UserTask,
  XpTransaction,
} from '@/types/database'

export type TaskDraft = {
  id?: string
  title: string
  description?: string
  phase_id?: string | null
  track_id?: string | null
  topic_id?: string | null
  status: TaskStatus
  priority: Priority
  difficulty: Difficulty
  start_date?: string | null
  deadline?: string | null
  notes?: string | null
  estimated_hours?: number | null
  actual_hours?: number | null
  is_custom?: boolean
}

export type DataContextValue = {
  loading: boolean
  profile: Profile | null
  phases: Phase[]
  tracks: Track[]
  topics: Topic[]
  tasks: UserTask[]
  daily: DailyTask[]
  sessions: StudySession[]
  xp: XpTransaction[]
  achievements: Achievement[]
  userAchievements: UserAchievement[]
  specializations: Specialization[]
  userSpecializations: UserSpecialization[]
  totalXp: number
  streak: number
  stats: ReturnType<typeof countsFor>
  activePhase: Phase | null
  refresh: () => Promise<void>
  setTopicStatus: (topic: Topic, status: TaskStatus) => Promise<void>
  saveTask: (draft: TaskDraft) => Promise<void>
  deleteTask: (id: string) => Promise<void>
  saveDaily: (row: Partial<DailyTask> & { title: string; task_date: string }) => Promise<void>
  deleteDaily: (id: string) => Promise<void>
  logHours: (minutes: number, notes?: string) => Promise<void>
  setSpecializations: (primaryId: string | null, secondaryId: string | null) => Promise<void>
  updateProfile: (patch: Partial<Profile>) => Promise<void>
  resetProgress: () => Promise<void>
  exportPayload: () => Record<string, unknown>
}

export const DataContext = createContext<DataContextValue | null>(null)

export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used within DataProvider')
  return ctx
}
