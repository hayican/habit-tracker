import { useRef, useState } from 'react'
import Dialog from './Dialog.jsx'
import { IconAlert } from './icons.jsx'
import { Spinner } from './Field.jsx'

export default function ConfirmDialog({
  title,
  description,
  children,
  confirmLabel = 'Hapus permanen',
  cancelLabel = 'Batal',
  onConfirm,
  onCancel,
  pending = false,
  requirePhrase = null,
}) {
  const [phrase, setPhrase] = useState('')
  const cancelRef = useRef(null)
  const phraseIsValid = requirePhrase ? phrase.trim() === requirePhrase : true

  return (
    <Dialog
      title={title}
      onClose={pending ? () => {} : onCancel}
      size="sm"
      initialFocusRef={cancelRef}
      footer={
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={pending}
            className="btn btn-secondary"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending || !phraseIsValid}
            className="btn btn-danger"
          >
            {pending ? <Spinner /> : null}
            {pending ? 'Memproses…' : confirmLabel}
          </button>
        </div>
      }
    >
      <div className="flex items-start gap-3 rounded-2xl border border-danger/15 bg-danger-soft px-4 py-3.5 text-danger">
        <IconAlert className="mt-0.5 h-5 w-5 shrink-0" />
        <div className="min-w-0 text-sm leading-relaxed">
          {description ? <p>{description}</p> : null}
          {children}
        </div>
      </div>

      {requirePhrase ? (
        <div className="mt-5">
          <label className="label" htmlFor="confirm-phrase">
            Ketik <span className="font-bold">{requirePhrase}</span> untuk
            melanjutkan
          </label>
          <input
            id="confirm-phrase"
            type="text"
            className="input"
            value={phrase}
            onChange={(event) => setPhrase(event.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
        </div>
      ) : null}
    </Dialog>
  )
}
