import { useEffect, useRef, useState, type ReactNode } from 'react'

/** A dotted word. Pressing it opens a small note above it, or with `below` a wide one under it. */
export function Term({ children, note, below }: { children: string; note: ReactNode; below?: boolean }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!open) return
    const press = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', press); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', press); document.removeEventListener('keydown', key) }
  }, [open])
  return (
    <span ref={box} className="ck-plans-term" data-below={below || undefined} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{children}</button>
      <span className="ck-plans-pop" data-open={open || undefined} role="status">{note}</span>
    </span>
  )
}
