import { useEffect } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { Toaster } from 'sonner'
import { useAuth } from '@/context/auth-context'
import { useData } from '@/context/data-context'
import { DataProvider } from '@/context/DataContext'

export function ProtectedRoute() {
  const { user, loading, configured } = useAuth()
  if (loading) return <Boot />
  if (!configured || !user) return <Navigate to="/login" replace />
  return (
    <DataProvider>
      <ThemedShell />
    </DataProvider>
  )
}

function ThemedShell() {
  const { loading, profile } = useData()
  const theme = profile?.theme ?? 'dark'

  useEffect(() => {
    const dark = theme === 'dark'
    document.documentElement.classList.toggle('dark', dark)
    document.documentElement.classList.toggle('light', !dark)
  }, [theme])

  if (loading) return <Boot />
  return (
    <>
      <Outlet />
      <Toaster theme={theme} position="top-right" richColors />
    </>
  )
}

function Boot() {
  return (
    <div className="grid min-h-svh place-items-center text-sm text-muted-foreground">
      Loading Sreevalli's Placement HQ…
    </div>
  )
}
