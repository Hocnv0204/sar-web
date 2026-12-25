import { useEffect, useRef, type ReactNode } from 'react'

/** Dùng <dialog> gốc của trình duyệt: tự giữ tiêu điểm bên trong, Esc để đóng, trả tiêu điểm khi đóng. */
export function Dialog({ label, className = '', onClose, children }: { label: string; className?: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    const opener = document.activeElement as HTMLElement | null
    if (!d.open) d.showModal()
    return () => {
      d.close()
      opener?.focus?.({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={`dialog ${className}`}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="dialog-body">{children}</div>
    </dialog>
  )
}
