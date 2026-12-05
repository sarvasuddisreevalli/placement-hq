import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { useAuth } from '@/context/auth-context'
import { DataContext, type DataContextValue, type TaskDraft } from '@/context/data-context'
import {
  computeStreak,
  countsFor,
  currentPhase,
  topicStatus,
  topicsForPhase,
  topicsForTrack,
} from '@/lib/progress'
import { supabase } from '@/lib/supabase'
import { todayISO, xpForDifficulty } from '@/lib/utils'
import type {
  Achievement,
  DailyTask,
  Difficulty,
  Phase,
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

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [phases, setPhases] = useState<Phase[]>([])
  const [tracks, setTracks] = useState<Track[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [tasks, setTasks] = useState<UserTask[]>([])
  const [daily, setDaily] = useState<DailyTask[]>([])
  const [sessions, setSessions] = useState<StudySession[]>([])
  const [xp, setXp] = useState<XpTransaction[]>([])
  const [achievements, setAchievements] = useState<Achievement[]>([])
  const [userAchievements, setUserAchievements] = useState<UserAchievement[]>([])
  const [specializations, setSpecs] = useState<Specialization[]>([])
  const [userSpecializations, setUserSpecs] = useState<UserSpecialization[]>([])

  const refresh = useCallback(async () => {
    if (!user) return
    setLoading(true)
    const [
      profileRes,
      phasesRes,
      tracksRes,
      topicsRes,
      tasksRes,
      dailyRes,
      sessionsRes,
      xpRes,
      achRes,
      uachRes,
      specRes,
      uspecRes,
    ] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      supabase.from('phases').select('*').order('sort_order'),
      supabase.from('tracks').select('*').order('sort_order'),
      supabase.from('topics').select('*').order('sort_order'),
      supabase.from('user_tasks').select('*').eq('user_id', user.id),
      supabase.from('daily_tasks').select('*').eq('user_id', user.id).order('task_date', { ascending: false }),
      supabase.from('study_sessions').select('*').eq('user_id', user.id).order('session_date', { ascending: false }),
      supabase.from('xp_transactions').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('achievements').select('*'),
      supabase.from('user_achievements').select('*').eq('user_id', user.id),
      supabase.from('specializations').select('*'),
      supabase.from('user_specializations').select('*').eq('user_id', user.id),
    ])

    if (!profileRes.data) {
      await supabase.from('profiles').insert({ id: user.id, display_name: 'Sreevalli' })
      const created = await supabase.from('profiles').select('*').eq('id', user.id).single()
      setProfile(created.data as Profile)
    } else {
      setProfile(profileRes.data as Profile)
    }

    setPhases((phasesRes.data as Phase[]) ?? [])
    setTracks((tracksRes.data as Track[]) ?? [])
    setTopics((topicsRes.data as Topic[]) ?? [])
    setTasks((tasksRes.data as UserTask[]) ?? [])
    setDaily((dailyRes.data as DailyTask[]) ?? [])
    setSessions((sessionsRes.data as StudySession[]) ?? [])
    setXp((xpRes.data as XpTransaction[]) ?? [])
    setAchievements((achRes.data as Achievement[]) ?? [])
    setUserAchievements((uachRes.data as UserAchievement[]) ?? [])
    setSpecs((specRes.data as Specialization[]) ?? [])
    setUserSpecs((uspecRes.data as UserSpecialization[]) ?? [])
    setLoading(false)
  }, [user])

  useEffect(() => {
    if (!user) return
    let active = true
    const timer = window.setTimeout(() => {
      if (active) void refresh()
    }, 0)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [user, refresh])

  const awardXp = useCallback(
    async (amount: number, reason: string, source_type: XpTransaction['source_type'], source_id: string | null) => {
      if (!user) return
      const { data, error } = await supabase
        .from('xp_transactions')
        .insert({ user_id: user.id, amount, reason, source_type, source_id })
        .select('*')
        .maybeSingle()
      if (error) {
        if (error.code === '23505') return
        toast.error(error.message)
        return
      }
      if (data) setXp((prev) => [data as XpTransaction, ...prev])
    },
    [user],
  )

  const unlockAchievement = useCallback(
    async (slug: string) => {
      if (!user) return
      const ach = achievements.find((a) => a.slug === slug)
      if (!ach) return
      if (userAchievements.some((u) => u.achievement_id === ach.id)) return
      const { data, error } = await supabase
        .from('user_achievements')
        .insert({ user_id: user.id, achievement_id: ach.id })
        .select('*')
        .maybeSingle()
      if (error) {
        if (error.code === '23505') return
        return
      }
      if (data) {
        setUserAchievements((prev) =>
          prev.some((u) => u.achievement_id === ach.id) ? prev : [...prev, data as UserAchievement],
        )
        toast.success(`Badge unlocked: ${ach.name}`)
        await awardXp(50, `achievement:${slug}`, 'achievement', ach.id)
      }
    },
    [user, achievements, userAchievements, awardXp],
  )

  const evaluateProgressAwards = useCallback(
    async (nextTasks: UserTask[], nextDaily = daily, nextSessions = sessions) => {
      const completedTopics = topics.filter((t) => topicStatus(t.id, nextTasks) === 'completed')
      if (completedTopics.length >= 1) await unlockAchievement('first-step')

      if (computeStreak(nextSessions, nextDaily, nextTasks) >= 7) {
        await unlockAchievement('consistent-learner')
      }

      for (const track of tracks) {
        const trackTopics = topicsForTrack(track.id, topics)
        if (!trackTopics.length) continue
        const allDone = trackTopics.every((t) => topicStatus(t.id, nextTasks) === 'completed')
        if (!allDone) continue
        await awardXp(100, `track-complete:${track.slug}`, 'track', track.id)
        if (track.slug === 'dsa') await unlockAchievement('dsa-warrior')
        if (track.slug === 'fullstack') await unlockAchievement('full-stack-developer')
        if (track.slug === 'ai-ml') await unlockAchievement('ai-explorer')
        if (track.slug === 'devops-cloud') await unlockAchievement('cloud-beginner')
        if (track.slug === 'placement-preparation') await unlockAchievement('placement-ready')
      }

      for (const phase of phases) {
        const phaseTopics = topicsForPhase(phase.id, tracks, topics)
        if (!phaseTopics.length) continue
        const allDone = phaseTopics.every((t) => topicStatus(t.id, nextTasks) === 'completed')
        if (allDone) {
          await awardXp(500, `phase-complete:${phase.slug}`, 'phase', phase.id)
          await unlockAchievement('phase-champion')
        }
      }
    },
    [topics, tracks, phases, daily, sessions, awardXp, unlockAchievement],
  )

  const setTopicStatus = useCallback(
    async (topic: Topic, status: TaskStatus) => {
      if (!user) return
      const track = tracks.find((t) => t.id === topic.track_id)
      const existing = tasks.find((t) => t.topic_id === topic.id)
      const now = new Date().toISOString()
      const payload = {
        user_id: user.id,
        topic_id: topic.id,
        phase_id: track?.phase_id ?? null,
        track_id: topic.track_id,
        title: topic.title,
        status,
        difficulty: (existing?.difficulty ?? topic.default_difficulty) as Difficulty,
        completion_date: status === 'completed' ? now : existing?.completion_date ?? null,
        first_completed_at:
          status === 'completed'
            ? existing?.first_completed_at ?? now
            : existing?.first_completed_at ?? null,
        is_custom: false,
        priority: existing?.priority ?? 'medium',
      }
      const query = existing
        ? supabase.from('user_tasks').update(payload).eq('id', existing.id).select('*').single()
        : supabase.from('user_tasks').insert(payload).select('*').single()
      const { data, error } = await query
      if (error || !data) {
        toast.error(error?.message ?? 'Could not update topic')
        return
      }
      const row = data as UserTask
      const next = existing ? tasks.map((t) => (t.id === row.id ? row : t)) : [...tasks, row]
      setTasks(next)
      if (status === 'completed') {
        if (!existing?.first_completed_at) {
          await awardXp(xpForDifficulty(row.difficulty), `topic:${topic.id}`, 'topic', topic.id)
          toast.success('One more topic completed!')
        }
        await evaluateProgressAwards(next)
      }
    },
    [user, tracks, tasks, awardXp, evaluateProgressAwards],
  )

  const saveTask = useCallback(
    async (draft: TaskDraft) => {
      if (!user) return
      const existing = tasks.find(
        (t) => (draft.id && t.id === draft.id) || (draft.topic_id && t.topic_id === draft.topic_id),
      )
      const now = new Date().toISOString()
      const payload = {
        user_id: user.id,
        title: draft.title.trim(),
        description: draft.description ?? null,
        phase_id: draft.phase_id ?? null,
        track_id: draft.track_id ?? null,
        topic_id: draft.topic_id ?? null,
        status: draft.status,
        priority: draft.priority,
        difficulty: draft.difficulty,
        start_date: draft.start_date || null,
        deadline: draft.deadline || null,
        notes: draft.notes ?? null,
        estimated_hours: draft.estimated_hours ?? 0,
        actual_hours: draft.actual_hours ?? 0,
        is_custom: draft.is_custom ?? !draft.topic_id,
        completion_date:
          draft.status === 'completed' ? now : existing?.completion_date ?? null,
        first_completed_at:
          draft.status === 'completed'
            ? existing?.first_completed_at ?? now
            : existing?.first_completed_at ?? null,
      }
      const query = existing
        ? supabase.from('user_tasks').update(payload).eq('id', existing.id).select('*').single()
        : supabase.from('user_tasks').insert(payload).select('*').single()
      const { data, error } = await query
      if (error || !data) {
        toast.error(error?.message ?? 'Could not save task')
        return
      }
      const row = data as UserTask
      const next = existing ? tasks.map((t) => (t.id === row.id ? row : t)) : [...tasks, row]
      setTasks(next)
      if (row.status === 'completed') {
        if (row.topic_id && !existing?.first_completed_at) {
          await awardXp(xpForDifficulty(row.difficulty), `topic:${row.topic_id}`, 'topic', row.topic_id)
        } else if (row.is_custom && !existing?.first_completed_at) {
          await awardXp(xpForDifficulty(row.difficulty), `custom:${row.id}`, 'custom', row.id)
        }
        await evaluateProgressAwards(next)
      }
      toast.success('Task saved')
    },
    [user, tasks, awardXp, evaluateProgressAwards],
  )

  const deleteTask = useCallback(async (id: string) => {
    const { error } = await supabase.from('user_tasks').delete().eq('id', id)
    if (error) {
      toast.error(error.message)
      return
    }
    setTasks((prev) => prev.filter((t) => t.id !== id))
    toast.success('Task deleted')
  }, [])

  const saveDaily = useCallback(
    async (row: Partial<DailyTask> & { title: string; task_date: string }) => {
      if (!user) return
      const payload = {
        user_id: user.id,
        task_date: row.task_date,
        title: row.title.trim(),
        user_task_id: row.user_task_id ?? null,
        topic_id: row.topic_id ?? null,
        estimated_minutes: Math.max(0, row.estimated_minutes ?? 60),
        actual_minutes: Math.max(0, row.actual_minutes ?? 0),
        status: row.status ?? 'not_started',
        notes: row.notes ?? null,
      }
      const query = row.id
        ? supabase.from('daily_tasks').update(payload).eq('id', row.id).select('*').single()
        : supabase.from('daily_tasks').insert(payload).select('*').single()
      const { data, error } = await query
      if (error || !data) {
        toast.error(error?.message ?? 'Could not save planner item')
        return
      }
      const saved = data as DailyTask
      const nextDaily = daily.some((d) => d.id === saved.id)
        ? daily.map((d) => (d.id === saved.id ? saved : d))
        : [saved, ...daily]
      setDaily(nextDaily)

      // Keep a single study_sessions record per daily planner item
      const existingSession = sessions.find((s) => s.source === 'daily' && s.related_id === saved.id)
      let nextSessions = sessions

      if (saved.status === 'completed' && saved.actual_minutes > 0) {
        if (existingSession) {
          const { data: updatedSession } = await supabase
            .from('study_sessions')
            .update({ session_date: saved.task_date, minutes: saved.actual_minutes })
            .eq('id', existingSession.id)
            .select('*')
            .single()
          if (updatedSession) {
            nextSessions = sessions.map((s) =>
              s.id === existingSession.id ? (updatedSession as StudySession) : s,
            )
            setSessions(nextSessions)
          }
        } else {
          const { data: insertedSession } = await supabase
            .from('study_sessions')
            .insert({
              user_id: user.id,
              session_date: saved.task_date,
              minutes: saved.actual_minutes,
              source: 'daily',
              related_id: saved.id,
            })
            .select('*')
            .single()
          if (insertedSession) {
            nextSessions = [insertedSession as StudySession, ...sessions]
            setSessions(nextSessions)
          }
        }
      } else if (existingSession) {
        await supabase.from('study_sessions').delete().eq('id', existingSession.id)
        nextSessions = sessions.filter((s) => s.id !== existingSession.id)
        setSessions(nextSessions)
      }

      if (computeStreak(nextSessions, nextDaily, tasks) >= 7) {
        await unlockAchievement('consistent-learner')
      }
    },
    [user, sessions, daily, tasks, unlockAchievement],
  )

  const deleteDaily = useCallback(
    async (id: string) => {
      const existingSession = sessions.find((s) => s.source === 'daily' && s.related_id === id)
      const { error } = await supabase.from('daily_tasks').delete().eq('id', id)
      if (error) {
        toast.error(error.message)
        return
      }
      if (existingSession) {
        await supabase.from('study_sessions').delete().eq('id', existingSession.id)
        setSessions((prev) => prev.filter((s) => s.id !== existingSession.id))
      }
      setDaily((prev) => prev.filter((d) => d.id !== id))
    },
    [sessions],
  )

  const logHours = useCallback(
    async (minutes: number, notes?: string) => {
      if (!user || minutes <= 0) return
      const { data, error } = await supabase
        .from('study_sessions')
        .insert({
          user_id: user.id,
          session_date: todayISO(),
          minutes,
          notes: notes ?? null,
          source: 'manual',
        })
        .select('*')
        .single()
      if (error || !data) {
        toast.error(error?.message ?? 'Could not log hours')
        return
      }
      const nextSessions = [data as StudySession, ...sessions]
      setSessions(nextSessions)
      if (computeStreak(nextSessions, daily, tasks) >= 7) {
        await unlockAchievement('consistent-learner')
      }
      toast.success(`Logged ${minutes} minutes`)
    },
    [user, sessions, daily, tasks, unlockAchievement],
  )

  const setSpecializations = useCallback(
    async (primaryId: string | null, secondaryId: string | null) => {
      if (!user) return
      await supabase.from('user_specializations').delete().eq('user_id', user.id)
      const rows: { user_id: string; specialization_id: string; role: 'primary' | 'secondary' }[] = []
      if (primaryId) rows.push({ user_id: user.id, specialization_id: primaryId, role: 'primary' })
      if (secondaryId) rows.push({ user_id: user.id, specialization_id: secondaryId, role: 'secondary' })
      if (rows.length) {
        const { data, error } = await supabase.from('user_specializations').insert(rows).select('*')
        if (error) {
          toast.error(error.message)
          return
        }
        setUserSpecs((data as UserSpecialization[]) ?? [])
      } else {
        setUserSpecs([])
      }
      toast.success('Specializations saved')
    },
    [user],
  )

  const updateProfile = useCallback(
    async (patch: Partial<Profile>) => {
      if (!user) return
      const { data, error } = await supabase.from('profiles').update(patch).eq('id', user.id).select('*').single()
      if (error || !data) {
        toast.error(error?.message ?? 'Could not update profile')
        return
      }
      setProfile(data as Profile)
      toast.success('Settings saved')
    },
    [user],
  )

  const resetProgress = useCallback(async () => {
    if (!user) return
    await Promise.all([
      supabase.from('user_tasks').delete().eq('user_id', user.id),
      supabase.from('daily_tasks').delete().eq('user_id', user.id),
      supabase.from('study_sessions').delete().eq('user_id', user.id),
      supabase.from('xp_transactions').delete().eq('user_id', user.id),
      supabase.from('user_achievements').delete().eq('user_id', user.id),
      supabase.from('user_specializations').delete().eq('user_id', user.id),
    ])
    setTasks([])
    setDaily([])
    setSessions([])
    setXp([])
    setUserAchievements([])
    setUserSpecs([])
    toast.success('Progress reset')
  }, [user])

  const stats = useMemo(() => countsFor(topics, tasks), [topics, tasks])
  const streak = useMemo(() => computeStreak(sessions, daily, tasks), [sessions, daily, tasks])
  const totalXp = useMemo(() => xp.reduce((sum, row) => sum + row.amount, 0), [xp])
  const activePhase = useMemo(
    () => currentPhase(phases, tracks, topics, tasks),
    [phases, tracks, topics, tasks],
  )

  const exportPayload = useCallback(
    () => ({
      exportedAt: new Date().toISOString(),
      profile,
      tasks,
      daily,
      sessions,
      xp,
      userAchievements,
      userSpecializations,
      stats,
      totalXp,
      streak,
    }),
    [profile, tasks, daily, sessions, xp, userAchievements, userSpecializations, stats, totalXp, streak],
  )

  const value = useMemo<DataContextValue>(
    () => ({
      loading,
      profile,
      phases,
      tracks,
      topics,
      tasks,
      daily,
      sessions,
      xp,
      achievements,
      userAchievements,
      specializations,
      userSpecializations,
      totalXp,
      streak,
      stats,
      activePhase,
      refresh,
      setTopicStatus,
      saveTask,
      deleteTask,
      saveDaily,
      deleteDaily,
      logHours,
      setSpecializations,
      updateProfile,
      resetProgress,
      exportPayload,
    }),
    [
      loading,
      profile,
      phases,
      tracks,
      topics,
      tasks,
      daily,
      sessions,
      xp,
      achievements,
      userAchievements,
      specializations,
      userSpecializations,
      totalXp,
      streak,
      stats,
      activePhase,
      refresh,
      setTopicStatus,
      saveTask,
      deleteTask,
      saveDaily,
      deleteDaily,
      logHours,
      setSpecializations,
      updateProfile,
      resetProgress,
      exportPayload,
    ],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}
