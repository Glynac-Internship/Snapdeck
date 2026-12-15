import { useEffect, useState } from 'react'
import Dialog from '../../components/ui/Dialog'
import type { Project } from '../../types/document'
import { listProjects } from './projectRepository'

export default function ProjectDialog({ name, onClose, onSave, onOpen, onNew }: {
  name: string; onClose: () => void; onSave: (name: string) => Promise<void>; onOpen: (id: string) => Promise<void>; onNew: () => void
}) {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    listProjects().then((result) => { if (active) setProjects(result) })
      .catch(() => { if (active) setError('Saved projects could not be listed.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    try { await action(); onClose() }
    catch (error) { setError(error instanceof Error ? error.message : 'The project operation failed.') }
    finally { setBusy(false) }
  }

  return <Dialog title="Projects" onClose={onClose} busy={busy}>
    <form className="control-form" onSubmit={(event) => {
      event.preventDefault()
      const title = String(new FormData(event.currentTarget).get('name')).trim()
      if (title) void run(() => onSave(title))
    }}>
      <label>Project name<input name="name" defaultValue={name} maxLength={100} required /></label>
      <div className="form-actions">
        <button className="button primary" disabled={busy}>Save locally</button>
        <button className="button secondary" type="button" disabled={busy} onClick={onNew}>New project</button>
      </div>
    </form>
    <section className="saved-projects">
      <h3>Saved on this device</h3>
      {loading ? <p role="status">Loading projects…</p> : projects.length === 0 ? <p className="muted">No saved projects yet.</p> : (
        <ul>{projects.map((project) => <li key={project.id}>
          <button className="button secondary" disabled={busy} onClick={() => void run(() => onOpen(project.id))}>{project.name}</button>
        </li>)}</ul>
      )}
    </section>
    {error && <p role="alert">{error}</p>}
  </Dialog>
}
