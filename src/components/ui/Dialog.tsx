import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'

export default function Dialog({ title, onClose, busy, children }: {
  title: string; onClose: () => void; busy?: boolean; children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const label = useId()
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return <dialog ref={ref} className="editor-dialog" aria-labelledby={label} onCancel={(event) => {
    event.preventDefault()
    if (!busy) onClose()
  }}>
    <div className="dialog-heading"><h2 id={label}>{title}</h2><button className="button quiet" disabled={busy} onClick={onClose}>Close</button></div>
    {children}
  </dialog>
}
