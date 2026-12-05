import { Download, KeyRound, LogOut, RotateCcw, ShieldAlert, SunMoon, User } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { useAuth } from '@/context/auth-context'
import { useData } from '@/context/data-context'
import type { ThemeMode } from '@/types/database'

export function SettingsPage() {
  const { signOut, updatePassword, user } = useAuth()
  const { profile, topics, tracks, phases, tasks, updateProfile, exportPayload, resetProgress } = useData()
  const [name, setName] = useState(() => profile?.display_name ?? 'Sreevalli')
  const [password, setPassword] = useState('')
  const [confirmReset, setConfirmReset] = useState('')
  const [pwMessage, setPwMessage] = useState<{ text: string; isError: boolean } | null>(null)
  const [busyPw, setBusyPw] = useState(false)

  function download(kind: 'json' | 'csv') {
    const payload = exportPayload()
    if (kind === 'json') {
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
      saveBlob(blob, 'sreevalli-placement-hq-backup.json')
      return
    }
    const header = [
      'type',
      'phase',
      'track',
      'title',
      'status',
      'priority',
      'difficulty',
      'deadline',
      'completion_date',
      'estimated_hours',
      'actual_hours',
      'notes',
    ]
    const topicRows = topics.map((topic) => {
      const task = tasks.find((t) => t.topic_id === topic.id)
      const track = tracks.find((tr) => tr.id === topic.track_id)
      const phase = phases.find((p) => p.id === track?.phase_id)
      return [
        'roadmap',
        phase?.name ?? '',
        track?.name ?? '',
        topic.title,
        task?.status ?? 'not_started',
        task?.priority ?? 'medium',
        task?.difficulty ?? topic.default_difficulty,
        task?.deadline ?? '',
        task?.completion_date ?? '',
        String(task?.estimated_hours ?? 0),
        String(task?.actual_hours ?? 0),
        task?.notes ?? '',
      ]
    })
    const customRows = tasks
      .filter((t) => t.is_custom || !t.topic_id)
      .map((t) => {
        const track = tracks.find((tr) => tr.id === t.track_id)
        const phase = phases.find((p) => p.id === t.phase_id)
        return [
          'custom',
          phase?.name ?? 'Custom',
          track?.name ?? 'Custom',
          t.title,
          t.status,
          t.priority,
          t.difficulty,
          t.deadline ?? '',
          t.completion_date ?? '',
          String(t.estimated_hours ?? 0),
          String(t.actual_hours ?? 0),
          t.notes ?? '',
        ]
      })

    const lines = [
      header.join(','),
      ...[...topicRows, ...customRows].map((row) => row.map((cell) => csv(cell)).join(',')),
    ]
    saveBlob(new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' }), 'sreevalli-placement-hq-progress.csv')
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Settings</h2>
        <p className="text-sm text-muted-foreground">Signed in as {user?.email}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-primary" />
            <CardTitle>Profile</CardTitle>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="name">Display name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <Button
            onClick={() => void updateProfile({ display_name: name.trim() || 'Sreevalli' })}
          >
            Save profile
          </Button>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <SunMoon className="h-4 w-4 text-accent" />
            <CardTitle>Theme</CardTitle>
          </div>
          <CardDescription>Default is deep navy dark mode. Synced to your Supabase profile.</CardDescription>
          <Select
            value={profile?.theme ?? 'dark'}
            onChange={(e) => void updateProfile({ theme: e.target.value as ThemeMode })}
          >
            <option value="dark">Dark (Default)</option>
            <option value="light">Light</option>
          </Select>
        </Card>
      </div>

      <Card className="space-y-3">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-primary" />
          <CardTitle>Change Password</CardTitle>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            type="password"
            placeholder="New password (min 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
          />
          <Button
            disabled={busyPw || password.length < 6}
            onClick={async () => {
              setBusyPw(true)
              const err = await updatePassword(password)
              setPwMessage(
                err ? { text: err, isError: true } : { text: 'Password updated successfully.', isError: false },
              )
              if (!err) setPassword('')
              setBusyPw(false)
            }}
          >
            {busyPw ? 'Updating…' : 'Update password'}
          </Button>
        </div>
        {pwMessage ? (
          <p className={`text-sm ${pwMessage.isError ? 'text-destructive' : 'text-emerald-400'}`}>
            {pwMessage.text}
          </p>
        ) : null}
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center gap-2">
          <Download className="h-4 w-4 text-accent" />
          <CardTitle>Export & Backup</CardTitle>
        </div>
        <CardDescription>
          Export your complete roadmap progress, custom tasks, study sessions, XP ledger, and badges. Supabase remains your primary database.
        </CardDescription>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => download('json')}>
            Export JSON Backup
          </Button>
          <Button variant="outline" onClick={() => download('csv')}>
            Export CSV Report
          </Button>
        </div>
      </Card>

      <Card className="space-y-3 border-destructive/30">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-destructive" />
          <CardTitle className="text-destructive">Reset Progress</CardTitle>
        </div>
        <CardDescription>
          Permanently deletes your task statuses, daily planner items, study sessions, XP transactions, badges, and specialization choices. Type <strong>RESET</strong> to confirm.
        </CardDescription>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            placeholder="Type RESET to confirm"
            value={confirmReset}
            onChange={(e) => setConfirmReset(e.target.value)}
          />
          <Button
            variant="destructive"
            disabled={confirmReset !== 'RESET'}
            onClick={() => {
              void resetProgress()
              setConfirmReset('')
            }}
          >
            <RotateCcw className="h-4 w-4" />
            Reset all progress
          </Button>
        </div>
      </Card>

      <div className="pt-2">
        <Button variant="outline" onClick={() => void signOut()}>
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      </div>
    </div>
  )
}

function csv(value: string) {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replaceAll('"', '""')}"`
  }
  return value
}

function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}
