import React, { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'
import { IconButton } from './Button'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])'

/** Centred dialog on desktop, bottom sheet on phones. Closes on Escape or a click outside. */
const Modal = ({ open, title, description, onClose, children, footer, onSubmit }) => {
  const panelRef = useRef(null)
  const onCloseRef = useRef(onClose)
  const titleId = useId()

  useEffect(() => { onCloseRef.current = onClose }, [onClose])

  useEffect(() => {
    if (!open) return
    const returnTo = document.activeElement
    const panel = panelRef.current
    const first = panel.querySelector('[data-modal-body] input, [data-modal-body] select, [data-modal-body] textarea') || panel
    first.focus()

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.()
      if (e.key !== 'Tab') return
      const items = [...panel.querySelectorAll(FOCUSABLE)]
      if (!items.length) return
      const edge = e.shiftKey ? items[0] : items[items.length - 1]
      if (document.activeElement === edge) {
        e.preventDefault()
        ;(e.shiftKey ? items[items.length - 1] : items[0]).focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = overflow
      returnTo?.focus?.()
    }
  }, [open])

  if (!open) return null

  const Body = onSubmit ? 'form' : 'div'

  return (
    <div
      className="fixed inset-0 z-[60] bg-ink/40 flex items-end sm:items-center justify-center sm:p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.() }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="bg-white w-full sm:max-w-md max-h-[92dvh] flex flex-col rounded-t-2xl sm:rounded-xl focus:outline-none"
      >
        <div className="flex items-start justify-between gap-4 pl-5 pr-3 pt-4 pb-2">
          <div className="pt-1.5">
            <h2 id={titleId} className="text-lg font-bold text-ink leading-tight">{title}</h2>
            {description && <p className="mt-1 text-sm text-ink-soft">{description}</p>}
          </div>
          <IconButton icon={X} label="Close" onClick={onClose} />
        </div>
        <Body
          className="flex flex-col min-h-0"
          onSubmit={onSubmit ? (e) => { e.preventDefault(); onSubmit(e) } : undefined}
        >
          <div data-modal-body className="px-5 py-3 space-y-5 overflow-y-auto">{children}</div>
          {footer && <div className="px-5 pt-3 pb-5 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">{footer}</div>}
        </Body>
      </div>
    </div>
  )
}

export default Modal
