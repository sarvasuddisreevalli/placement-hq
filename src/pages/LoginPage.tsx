import { Lock, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/context/auth-context'

export function LoginPage() {
  const { signIn, user, configured, loading } = useAuth()
  const [email, setEmail] = useState(import.meta.env.VITE_OWNER_EMAIL ?? '')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (!loading && user) return <Navigate to="/" replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const message = await signIn(email, password)
    setError(message)
    setBusy(false)
  }

  return (
    <div className="flex min-h-svh items-center justify-center px-4 py-8">
      <Card className="w-full max-w-md border-primary/25 p-6 sm:p-7">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          <ShieldCheck className="h-3.5 w-3.5" />
          Private Single-Owner Workspace
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">Sreevalli's Placement HQ</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Personal placement roadmap, execution planner, and analytics. Public sign-up is disabled.
        </p>

        {!configured ? (
          <div className="mt-6 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm text-amber-300">
            Configure <code className="font-mono text-xs">VITE_SUPABASE_URL</code> and{' '}
            <code className="font-mono text-xs">VITE_SUPABASE_ANON_KEY</code> in{' '}
            <code className="font-mono text-xs">.env.local</code>, then restart the dev server.
          </div>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={(e) => void onSubmit(e)}>
            <div className="space-y-1.5">
              <Label htmlFor="email">Owner Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="username"
                placeholder="sreevalli@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {error ? (
              <p className="rounded-md bg-destructive/15 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <Button type="submit" className="w-full" disabled={busy}>
              <Lock className="h-4 w-4" />
              {busy ? 'Signing in…' : 'Sign in to Placement HQ'}
            </Button>
          </form>
        )}
      </Card>
    </div>
  )
}
