import { useRef, useState } from 'react'
import { saveReflection } from '../lib/habitStore.js'
import Dialog from './Dialog.jsx'
import { Spinner } from './Field.jsx'
import { useToast } from './Toasts.jsx'

const MOOD_OPTIONS = [
  { value: 'energized', label: 'Energik', hint: 'Punya tenaga' },
  { value: 'neutral', label: 'Biasa saja', hint: 'Jalan seperti biasa' },
  { value: 'struggling', label: 'Cukup berat', hint: 'Butuh usaha ekstra' },
]

export default function ReflectionPrompt({
  habitName,
  log,
  reflection,
  onClose,
}) {
  const toast = useToast()
  const firstMoodRef = useRef(null)
  const [note, setNote] = useState(reflection?.note ?? '')
  const [mood, setMood] = useState(reflection?.mood ?? null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  const canSave = note.trim().length > 0 || Boolean(mood)

  async function handleSubmit(event) {
    event.preventDefault()
    if (pending || !canSave) return

    setPending(true)
    setError('')

    try {
      const result = await saveReflection(log.id, {
        note: note.trim(),
        mood,
      })

      if (!result.ok) {
        setError(
          result.error?.message ||
            'Refleksi belum tersimpan. Coba lagi sebentar lagi.',
        )
        setPending(false)
        return
      }

      toast('Refleksi tersimpan.')
      onClose()
    } catch {
      setError('Refleksi belum tersimpan. Coba lagi sebentar lagi.')
      setPending(false)
    }
  }

  return (
    <Dialog
      title={reflection ? 'Ubah refleksi' : 'Bagaimana rasanya?'}
      eyebrow={habitName}
      description="Catatan singkat membantumu melihat pola tanpa harus menilai sempurna."
      onClose={pending ? () => {} : onClose}
      initialFocusRef={firstMoodRef}
      footer={
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className="btn btn-ghost"
          >
            {reflection ? 'Tutup' : 'Lewati'}
          </button>
          <button
            type="submit"
            form="reflection-form"
            disabled={pending || !canSave}
            className="btn btn-primary"
          >
            {pending ? <Spinner /> : null}
            {pending ? 'Menyimpan…' : 'Simpan refleksi'}
          </button>
        </div>
      }
    >
      <form id="reflection-form" onSubmit={handleSubmit} className="space-y-5">
        <fieldset>
          <legend className="label">
            Suasana hati
            <span className="ml-1 font-normal text-muted">(opsional)</span>
          </legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {MOOD_OPTIONS.map((option, index) => {
              const selected = mood === option.value
              return (
                <label
                  key={option.value}
                  className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm transition-colors focus-within:ring-2 focus-within:ring-brand focus-within:ring-offset-1 focus-within:ring-offset-surface ${
                    selected
                      ? 'border-brand bg-brand-soft text-brand-strong'
                      : 'border-line bg-surface text-ink hover:border-brand/40'
                  }`}
                >
                  <input
                    ref={index === 0 ? firstMoodRef : undefined}
                    type="radio"
                    name="mood"
                    value={option.value}
                    checked={selected}
                    onChange={() => setMood(option.value)}
                    className="h-4 w-4 shrink-0 accent-[var(--color-brand)]"
                  />
                  <span>
                    <span className="block font-semibold">{option.label}</span>
                    <span className="block text-xs text-muted">
                      {option.hint}
                    </span>
                  </span>
                </label>
              )
            })}
          </div>
          {mood ? (
            <button
              type="button"
              onClick={() => setMood(null)}
              className="mt-2 min-h-11 text-sm font-medium text-muted underline-offset-4 hover:text-ink hover:underline"
            >
              Bersihkan pilihan suasana hati
            </button>
          ) : null}
        </fieldset>

        <div>
          <label className="label" htmlFor="reflection-note">
            Catatan
            <span className="ml-1 font-normal text-muted">(opsional)</span>
          </label>
          <textarea
            id="reflection-note"
            className="input min-h-28 resize-y"
            maxLength={500}
            placeholder="Apa yang terasa mudah atau menantang hari ini?"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            aria-describedby="reflection-note-count"
          />
          <div className="mt-1.5 flex items-center justify-between gap-3 text-xs text-muted">
            <span>Minimal isi catatan atau pilih suasana hati.</span>
            <span id="reflection-note-count">{note.length}/500</span>
          </div>
        </div>

        {error ? (
          <p role="alert" className="text-sm font-medium text-danger">
            {error}
          </p>
        ) : null}
      </form>
    </Dialog>
  )
}
