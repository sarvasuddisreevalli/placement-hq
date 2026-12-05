import {
  Award,
  Brain,
  Briefcase,
  Cloud,
  Flame,
  Footprints,
  Layers,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react'
import { useMemo } from 'react'
import { Badge } from '@/components/ui/badge'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { useData } from '@/context/data-context'
import { countsFor, topicsForPhase, topicsForTrack } from '@/lib/progress'
import { formatDate, xpLevelInfo } from '@/lib/utils'

const icons: Record<string, typeof Award> = {
  award: Award,
  footprints: Footprints,
  flame: Flame,
  swords: Swords,
  layers: Layers,
  brain: Brain,
  cloud: Cloud,
  trophy: Trophy,
  briefcase: Briefcase,
}

export function AchievementsPage() {
  const {
    achievements,
    userAchievements,
    totalXp,
    streak,
    xp,
    stats,
    phases,
    tracks,
    topics,
    tasks,
  } = useData()

  const levelInfo = xpLevelInfo(totalXp)

  const progressForSlug = useMemo(() => {
    const trackPct = (slug: string) => {
      const tr = tracks.find((t) => t.slug === slug)
      if (!tr) return { completed: 0, total: 0, percent: 0 }
      return countsFor(topicsForTrack(tr.id, topics), tasks)
    }
    const bestPhase = phases.reduce(
      (best, p) => {
        const c = countsFor(topicsForPhase(p.id, tracks, topics), tasks)
        return c.percent > best.percent ? c : best
      },
      { completed: 0, total: 0, percent: 0 },
    )
    return (slug: string): { label: string; percent: number } => {
      if (slug === 'first-step') {
        const done = Math.min(1, stats.completed)
        return { label: `${done}/1 topic`, percent: done * 100 }
      }
      if (slug === 'consistent-learner') {
        return { label: `${Math.min(streak, 7)}/7 days`, percent: Math.min(100, Math.round((streak / 7) * 100)) }
      }
      if (slug === 'dsa-warrior') {
        const c = trackPct('dsa')
        return { label: `${c.completed}/${c.total} topics`, percent: c.percent }
      }
      if (slug === 'full-stack-developer') {
        const c = trackPct('fullstack')
        return { label: `${c.completed}/${c.total} topics`, percent: c.percent }
      }
      if (slug === 'ai-explorer') {
        const c = trackPct('ai-ml')
        return { label: `${c.completed}/${c.total} topics`, percent: c.percent }
      }
      if (slug === 'cloud-beginner') {
        const c = trackPct('devops-cloud')
        return { label: `${c.completed}/${c.total} topics`, percent: c.percent }
      }
      if (slug === 'phase-champion') {
        return { label: `${bestPhase.percent}% best phase`, percent: bestPhase.percent }
      }
      if (slug === 'placement-ready') {
        const c = trackPct('placement-preparation')
        return { label: `${c.completed}/${c.total} milestones`, percent: c.percent }
      }
      return { label: '—', percent: 0 }
    }
  }, [tracks, topics, tasks, phases, stats.completed, streak])

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Achievements & XP</h2>
        <p className="text-sm text-muted-foreground">
          {userAchievements.length}/{achievements.length} badges unlocked · {totalXp.toLocaleString()} XP · {streak}-day streak
        </p>
      </div>

      <Card className="border-primary/25 bg-gradient-to-r from-primary/12 via-card to-accent/10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary/20 p-3">
              <Sparkles className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-xs font-medium text-primary uppercase">
                Level {levelInfo.current.level} · {levelInfo.current.title}
              </p>
              <h3 className="text-xl font-semibold">{totalXp.toLocaleString()} XP Earned</h3>
              <p className="text-xs text-muted-foreground">
                Normal: +10 XP · Medium: +20 XP · Hard: +30 XP · Track Bonus: +100 XP · Phase Bonus: +500 XP
              </p>
            </div>
          </div>
          {levelInfo.next ? (
            <Badge variant="outline" className="self-start sm:self-center">
              {levelInfo.next.minXp - totalXp} XP to Lv.{levelInfo.next.level} {levelInfo.next.title}
            </Badge>
          ) : (
            <Badge variant="success">Max Rank Reached</Badge>
          )}
        </div>
        <Progress value={levelInfo.progress} className="mt-4 h-2" />
      </Card>

      <div className="grid gap-3 md:grid-cols-2">
        {achievements.map((a) => {
          const earned = userAchievements.find((u) => u.achievement_id === a.id)
          const Icon = icons[a.icon] ?? Award
          const prog = progressForSlug(a.slug)
          return (
            <Card key={a.id} className={earned ? 'border-primary/30' : 'opacity-80'}>
              <div className="flex items-start gap-3">
                <div className={`rounded-lg p-2.5 ${earned ? 'bg-primary/20' : 'bg-muted'}`}>
                  <Icon className={`h-5 w-5 ${earned ? 'text-primary' : 'text-muted-foreground'}`} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold">{a.name}</h3>
                    <Badge variant={earned ? 'success' : 'muted'}>
                      {earned ? 'Unlocked' : prog.label}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-sm text-muted-foreground">{a.description}</p>
                  <Progress value={earned ? 100 : prog.percent} className="mt-3 h-1.5" />
                  <p className="mt-2 text-xs text-muted-foreground">
                    {earned ? `Earned ${formatDate(earned.earned_at)} (+50 XP)` : 'Keep progressing to unlock'}
                  </p>
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      <Card>
        <CardTitle>XP Transaction History</CardTitle>
        <CardDescription>Immutable ledger preventing duplicate awards on reopen</CardDescription>
        {xp.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            Complete your first topic to start earning XP!
          </p>
        ) : (
          <div className="mt-4 max-h-80 divide-y divide-border/60 overflow-y-auto">
            {xp.slice(0, 40).map((row) => (
              <div key={row.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{formatXpReason(row.reason, topics, tracks, phases)}</p>
                  <p className="text-xs text-muted-foreground">
                    {row.source_type.toUpperCase()} · {formatDate(row.created_at)}
                  </p>
                </div>
                <Badge variant="default">+{row.amount} XP</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}

function formatXpReason(
  reason: string,
  topics: { id: string; title: string }[],
  tracks: { slug: string; name: string }[],
  phases: { slug: string; name: string }[],
) {
  if (reason.startsWith('topic:')) {
    const id = reason.slice(6)
    return `Completed topic: ${topics.find((t) => t.id === id)?.title ?? 'Topic'}`
  }
  if (reason.startsWith('track-complete:')) {
    const slug = reason.slice(15)
    return `Track Bonus: ${tracks.find((t) => t.slug === slug)?.name ?? slug}`
  }
  if (reason.startsWith('phase-complete:')) {
    const slug = reason.slice(15)
    return `Phase Bonus: ${phases.find((p) => p.slug === slug)?.name ?? slug}`
  }
  if (reason.startsWith('achievement:')) {
    return `Badge unlocked: ${reason.slice(12).replaceAll('-', ' ')}`
  }
  if (reason.startsWith('custom:')) {
    return 'Completed custom task'
  }
  return reason
}
