import { type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { TaskDraft } from '@/context/data-context'
import { useData } from '@/context/data-context'
import type { Difficulty, Priority, TaskStatus } from '@/types/database'

export function TaskEditorDialog({
  open,
  onOpenChange,
  draft,
  setDraft,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  draft: TaskDraft
  setDraft: (next: TaskDraft) => void
  onSave: (draft: TaskDraft) => Promise<void>
}) {
  const { phases, tracks } = useData()
  const isTopic = Boolean(draft.topic_id)
  const filteredTracks = draft.phase_id
    ? tracks.filter((t) => t.phase_id === draft.phase_id)
    : tracks

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogTitle>
          {isTopic ? 'Edit Roadmap Topic' : draft.id ? 'Edit Custom Task' : 'New Custom Task'}
        </DialogTitle>
        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            void onSave(draft).then(() => onOpenChange(false))
          }}
        >
          <Field label="Title">
            <Input
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              readOnly={isTopic}
              className={isTopic ? 'opacity-80' : ''}
              required
            />
          </Field>

          {!isTopic ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Phase (optional)">
                <Select
                  value={draft.phase_id ?? ''}
                  onChange={(e) => {
                    const phaseId = e.target.value || null
                    const validTrack = tracks.some(
                      (t) => t.id === draft.track_id && (!phaseId || t.phase_id === phaseId),
                    )
                    setDraft({
                      ...draft,
                      phase_id: phaseId,
                      track_id: validTrack ? draft.track_id : null,
                    })
                  }}
                >
                  <option value="">General / Custom</option>
                  {phases.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Track (optional)">
                <Select
                  value={draft.track_id ?? ''}
                  onChange={(e) => {
                    const trackId = e.target.value || null
                    const tr = tracks.find((t) => t.id === trackId)
                    setDraft({
                      ...draft,
                      track_id: trackId,
                      phase_id: tr?.phase_id ?? draft.phase_id ?? null,
                    })
                  }}
                >
                  <option value="">None</option>
                  {filteredTracks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          ) : null}

          <Field label="Description">
            <Textarea
              rows={2}
              placeholder="Goals, subtopics, or resources..."
              value={draft.description ?? ''}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Status">
              <Select
                value={draft.status}
                onChange={(e) => setDraft({ ...draft, status: e.target.value as TaskStatus })}
              >
                <option value="not_started">Not Started</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </Select>
            </Field>
            <Field label="Priority">
              <Select
                value={draft.priority}
                onChange={(e) => setDraft({ ...draft, priority: e.target.value as Priority })}
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </Select>
            </Field>
            <Field label="Difficulty">
              <Select
                value={draft.difficulty}
                onChange={(e) => setDraft({ ...draft, difficulty: e.target.value as Difficulty })}
              >
                <option value="normal">Normal (10 XP)</option>
                <option value="medium">Medium (20 XP)</option>
                <option value="hard">Hard (30 XP)</option>
              </Select>
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Start date">
              <Input
                type="date"
                value={draft.start_date ?? ''}
                onChange={(e) => setDraft({ ...draft, start_date: e.target.value || null })}
              />
            </Field>
            <Field label="Deadline">
              <Input
                type="date"
                value={draft.deadline ?? ''}
                onChange={(e) => setDraft({ ...draft, deadline: e.target.value || null })}
              />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Estimated hours">
              <Input
                type="number"
                min={0}
                step="0.5"
                value={draft.estimated_hours ?? 0}
                onChange={(e) => setDraft({ ...draft, estimated_hours: Number(e.target.value) })}
              />
            </Field>
            <Field label="Actual hours">
              <Input
                type="number"
                min={0}
                step="0.5"
                value={draft.actual_hours ?? 0}
                onChange={(e) => setDraft({ ...draft, actual_hours: Number(e.target.value) })}
              />
            </Field>
          </div>

          <Field label="Personal notes">
            <Textarea
              rows={3}
              placeholder="Key takeaways, links, interview prompts..."
              value={draft.notes ?? ''}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Save task</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <Label>{label}</Label>
      {children}
    </label>
  )
}
