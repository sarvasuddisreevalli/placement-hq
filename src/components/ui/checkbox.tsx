import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Checkbox({
  checked,
  onCheckedChange,
  className,
  label,
}: {
  checked?: boolean
  onCheckedChange?: (next: boolean) => void
  className?: string
  label?: string
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={() => onCheckedChange?.(!checked)}
      className={cn('inline-flex min-h-11 min-w-11 items-center gap-2', className)}
    >
      <span
        className={cn(
          'flex h-5 w-5 items-center justify-center rounded border transition-colors',
          checked ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background',
        )}
      >
        {checked ? <Check className="h-3.5 w-3.5" /> : null}
      </span>
      {label ? <span className="text-sm">{label}</span> : null}
    </button>
  )
}
