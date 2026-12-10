import { useEffect, useState } from 'react'

export default function RequestReasonModal({
  open,
  disabled = false,
  title,
  reasonLabel,
  confirmLabel,
  onConfirm,
  onClose,
}) {
  const [reason, setReason] = useState('')

  useEffect(() => {
    if (open) setReason('')
  }, [open])

  if (!open) return null

  const trimmedReason = reason.trim()
  const submit = event => {
    event.preventDefault()
    if (trimmedReason.length < 3 || disabled) return
    onConfirm(trimmedReason)
  }

  return (
    <div className="modal-backdrop">
      <form className="modal" onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="request-reason-title">
        <h3 id="request-reason-title">{title}</h3>
        <label htmlFor="request-reason">
          {reasonLabel}
          <textarea
            id="request-reason"
            className="modal-input modal-reason"
            value={reason}
            onChange={event => setReason(event.target.value)}
            placeholder="Explain why this request is being closed."
            minLength={3}
            maxLength={1000}
            required
          />
        </label>
        <small>Enter at least 3 non-space characters. This reason will be visible to the requester.</small>
        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onClose}>Close</button>
          <button type="submit" className="danger-button" disabled={trimmedReason.length < 3 || disabled}>{confirmLabel}</button>
        </div>
      </form>
    </div>
  )
}
