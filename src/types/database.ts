export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Difficulty = 'normal' | 'medium' | 'hard'
export type TaskStatus = 'not_started' | 'in_progress' | 'completed'
export type Priority = 'high' | 'medium' | 'low'
export type ThemeMode = 'dark' | 'light'
export type SpecRole = 'primary' | 'secondary'

export type Phase = {
  id: string
  slug: string
  name: string
  description: string | null
  sort_order: number
}

export type Track = {
  id: string
  phase_id: string
  slug: string
  name: string
  description: string | null
  sort_order: number
}

export type Topic = {
  id: string
  track_id: string
  title: string
  group_label: string | null
  default_difficulty: Difficulty
  sort_order: number
}

export type Profile = {
  id: string
  display_name: string
  theme: ThemeMode
}

export type UserTask = {
  id: string
  user_id: string
  topic_id: string | null
  phase_id: string | null
  track_id: string | null
  title: string
  description: string | null
  status: TaskStatus
  priority: Priority
  difficulty: Difficulty
  start_date: string | null
  deadline: string | null
  completion_date: string | null
  first_completed_at: string | null
  notes: string | null
  estimated_hours: number | null
  actual_hours: number | null
  is_custom: boolean
  created_at: string
  updated_at: string
}

export type DailyTask = {
  id: string
  user_id: string
  task_date: string
  user_task_id: string | null
  topic_id: string | null
  title: string
  estimated_minutes: number
  actual_minutes: number
  status: TaskStatus
  notes: string | null
}

export type StudySession = {
  id: string
  user_id: string
  session_date: string
  minutes: number
  notes: string | null
  source: 'manual' | 'daily' | 'task'
  related_id?: string | null
  created_at?: string
}

export type XpTransaction = {
  id: string
  user_id: string
  amount: number
  reason: string
  source_type: 'topic' | 'track' | 'phase' | 'achievement' | 'custom'
  source_id: string | null
  created_at: string
}

export type Achievement = {
  id: string
  slug: string
  name: string
  description: string
  icon: string
}

export type UserAchievement = {
  id: string
  user_id: string
  achievement_id: string
  earned_at: string
}

export type Specialization = {
  id: string
  track_id: string
  slug: string
  name: string
}

export type UserSpecialization = {
  id: string
  user_id: string
  specialization_id: string
  role: SpecRole
}

export type Database = {
  public: {
    Tables: {
      phases: { Row: Phase; Insert: Partial<Phase> & { slug: string; name: string; sort_order: number }; Update: Partial<Phase> }
      tracks: { Row: Track; Insert: Partial<Track> & { phase_id: string; slug: string; name: string; sort_order: number }; Update: Partial<Track> }
      topics: { Row: Topic; Insert: Partial<Topic> & { track_id: string; title: string; sort_order: number }; Update: Partial<Topic> }
      profiles: { Row: Profile; Insert: Partial<Profile> & { id: string }; Update: Partial<Profile> }
      user_tasks: { Row: UserTask; Insert: Partial<UserTask> & { user_id: string; title: string }; Update: Partial<UserTask> }
      daily_tasks: { Row: DailyTask; Insert: Partial<DailyTask> & { user_id: string; task_date: string; title: string }; Update: Partial<DailyTask> }
      study_sessions: { Row: StudySession; Insert: Partial<StudySession> & { user_id: string; session_date: string; minutes: number }; Update: Partial<StudySession> }
      xp_transactions: { Row: XpTransaction; Insert: Partial<XpTransaction> & { user_id: string; amount: number; reason: string; source_type: XpTransaction['source_type'] }; Update: Partial<XpTransaction> }
      achievements: { Row: Achievement; Insert: Partial<Achievement> & { slug: string; name: string; description: string }; Update: Partial<Achievement> }
      user_achievements: { Row: UserAchievement; Insert: Partial<UserAchievement> & { user_id: string; achievement_id: string }; Update: Partial<UserAchievement> }
      specializations: { Row: Specialization; Insert: Partial<Specialization> & { track_id: string; slug: string; name: string }; Update: Partial<Specialization> }
      user_specializations: { Row: UserSpecialization; Insert: Partial<UserSpecialization> & { user_id: string; specialization_id: string; role: SpecRole }; Update: Partial<UserSpecialization> }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
  }
}

export type TopicView = Topic & {
  phase: Phase
  track: Track
  task: UserTask | null
  status: TaskStatus
}
