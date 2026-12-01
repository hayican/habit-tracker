import { useId, useMemo, useRef, useState } from 'react'
import {
  createHabit,
  getHabitReminder,
  updateHabit,
} from '../lib/habitStore.js'
import { weekdayLong } from './format.js'
import Dialog from './Dialog.jsx'
import { FormField, Spinner } from './Field.jsx'
import { IconCheck } from './icons.jsx'
import { useToast } from './Toasts.jsx'

const REST_DAY_OPTIONS = [1, 2, 3, 4, 5, 6, 7]

export default function HabitFormModal({ habit, onClose }) {
  const toast = useToast()
  const uid = useId()
  const nameId = `habit-name-${uid}`
  const targetId = `habit-target-${uid}`
  const reminderId = `habit-reminder-${uid}`
  const nameRef = useRef(null)

  const existingReminder = useMemo(() => {
    if (!habit) return null
    try {
      return getHabitReminder(habit.id)
    } catch {
      return null
    }
  }, [habit])

  const [name, setName] = useState(habit?.name ?? '')
  const [weeklyTarget, setWeeklyTarget] = useState(habit?.weeklyTarget ?? 3)
  const [restDays, setRestDays] = useState(() =>
    [...(habit?.restDays ?? [])].sort((a, b) => a - b),
  )
  const [reminderTime, setReminderTime] = useState(
    existingReminder?.reminderTime ?? '',
  )
  const [nameTouched, setNameTouched] = useState(false)
  const [pending, setPending] = useState(false)
  const [serverError, setServerError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  const trimmedName = name.trim()
  const maxTarget = 7 - restDays.length
  const targetTooHigh = weeklyTarget > maxTarget
  const localNameError =
    nameTouched && trimmedName.length === 0
      ? 'Nama habit tidak boleh kosong.'
      : ''
  const nameError = fieldErrors.name || localNameError
  const targetError =
    fieldErrors.weeklyTarget ||
    (targetTooHigh
      ? `Target maksimal ${maxTarget} hari karena ada ${restDays.length} hari istirahat.`
      : '')
  const canSubmit =
    trimmedName.length > 0 && !targetTooHigh && trimmedName.length <= 60

  function toggleRestDay(day) {
    const selected = restDays.includes(day)
    if (!selected && restDays.length >= 6) return

    const next = selected
      ? restDays.filter((value) => value !== day)
      : [...restDays, day].sort((a, b) => a - b)

    setRestDays(next)
    setWeeklyTarget((current) => Math.min(current, 7 - next.length))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (pending) return

    if (!trimmedName) {
      setNameTouched(true)
      nameRef.current?.focus()
      return
    }
    if (targetTooHigh) return

    setPending(true)
    setServerError('')
    setFieldErrors({})

    const payload = {
      name: trimmedName,
      weeklyTarget,
      restDays,
      reminderTime: reminderTime || null,
    }

    try {
      const result = habit
        ? await updateHabit(habit.id, payload)
        : await createHabit(payload)

      if (!result.ok) {
        setServerError(
          result.error?.message || 'Habit belum tersimpan. Coba lagi.',
        )
        setFieldErrors(result.error?.fields ?? {})
        setPending(false)
        return
      }

      toast(habit ? 'Habit diperbarui.' : 'Habit baru dibuat.')
      onClose()
    } catch {
      setServerError('Habit belum tersimpan. Coba lagi sebentar lagi.')
      setPending(false)
    }
  }

  return (
    <Dialog
      title={habit ? 'Edit habit' : 'Habit baru'}
      eyebrow="Rencana mingguan"
      description="Pilih target yang masuk akal dengan jadwalmu. Hari istirahat tidak mengurangi target, hanya menandai hari yang boleh dilewati."
      onClose={pending ? () => {} : onClose}
      initialFocusRef={nameRef}
      size="md"
      footer={
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className="btn btn-secondary"
          >
            Batal
          </button>
          <button
            type="submit"
            form="habit-form"
            disabled={pending || !canSubmit}
            className="btn btn-primary"
          >
            {pending ? <Spinner /> : <IconCheck className="h-4 w-4" />}
            {pending ? 'Menyimpan…' : habit ? 'Simpan perubahan' : 'Buat habit'}
          </button>
        </div>
      }
    >
      <form id="habit-form" noValidate onSubmit={handleSubmit} className="space-y-5">
        {serverError ? (
          <p
            role="alert"
            className="rounded-xl border border-danger/20 bg-danger-soft px-3.5 py-3 text-sm text-danger"
          >
            {serverError}
          </p>
        ) : null}

        <FormField
          id={nameId}
          label="Nama habit"
          error={nameError}
          hint={`1–60 karakter · ${name.length}/60`}
        >
          <input
            id={nameId}
            ref={nameRef}
            type="text"
            className="input"
            placeholder="Contoh: Membaca 10 halaman"
            maxLength={60}
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setNameTouched(true)
            }}
            aria-invalid={Boolean(nameError)}
            aria-describedby={nameError ? `${nameId}-error` : `${nameId}-hint`}
          />
        </FormField>

        <div>
          <p className="label" id={targetId}>
            Target per minggu
          </p>
          <div
            className="flex items-center gap-3"
            role="group"
            aria-labelledby={targetId}
          >
            <button
              type="button"
              onClick={() =>
                setWeeklyTarget((current) => Math.max(1, current - 1))
              }
              disabled={weeklyTarget <= 1}
              aria-label="Kurangi target mingguan"
              className="btn-icon border border-line bg-surface text-ink hover:bg-paper"
            >
              <span aria-hidden="true" className="text-xl leading-none">
                −
              </span>
            </button>
            <div className="min-w-0 flex-1 rounded-xl border border-line bg-paper/60 px-3 py-2 text-center">
              <p className="font-display text-2xl leading-none text-ink">
                {weeklyTarget}
                <span className="ml-1 font-sans text-sm font-normal text-muted">
                  × per minggu
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setWeeklyTarget((current) =>
                  Math.min(maxTarget, current + 1),
                )
              }
              disabled={weeklyTarget >= maxTarget}
              aria-label="Tambah target mingguan"
              className="btn-icon border border-line bg-surface text-ink hover:bg-paper"
            >
              <span aria-hidden="true" className="text-xl leading-none">
                +
              </span>
            </button>
          </div>
          <p
            id={`${targetId}-hint`}
            className={`mt-1.5 text-sm ${
              targetError ? 'font-medium text-danger' : 'text-muted'
            }`}
            aria-live="polite"
          >
            {targetError ||
              `Maksimal ${maxTarget} hari per minggu${
                restDays.length
                  ? ` karena ${restDays.length} hari istirahat`
                  : ''
              }.`}
          </p>
        </div>

        <fieldset
          aria-describedby={
            fieldErrors.restDays ? 'habit-rest-days-error' : 'habit-rest-days-hint'
          }
        >
          <legend className="label">
            Hari istirahat
            <span className="ml-1 font-normal text-muted">(opsional)</span>
          </legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {REST_DAY_OPTIONS.map((day) => {
              const checked = restDays.includes(day)
              const disabled = !checked && restDays.length >= 6
              return (
                <label
                  key={day}
                  className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-sm transition-colors focus-within:ring-2 focus-within:ring-brand focus-within:ring-offset-1 focus-within:ring-offset-surface ${
                    checked
                      ? 'border-brand bg-brand-soft font-semibold text-brand-strong'
                      : 'border-line bg-surface text-ink hover:border-brand/40'
                  } ${disabled ? 'cursor-not-allowed opacity-45' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={() => toggleRestDay(day)}
                    className="h-4 w-4 shrink-0 accent-[var(--color-brand)]"
                  />
                  {weekdayLong(day)}
                </label>
              )
            })}
          </div>
          <p
            id="habit-rest-days-hint"
            className="mt-1.5 text-sm text-muted"
          >
            Maksimal 6 hari. Check-in di hari istirahat tetap dihitung.
          </p>
          {fieldErrors.restDays ? (
            <p
              id="habit-rest-days-error"
              className="mt-1 text-sm font-medium text-danger"
            >
              {fieldErrors.restDays}
            </p>
          ) : null}
        </fieldset>

        <FormField
          id={reminderId}
          label="Jam pengingat"
          optional
          error={fieldErrors.reminderTime}
          hint="Kosongkan jika tidak ingin diingatkan. Banner hanya muncul di dashboard hari ini."
        >
          <input
            id={reminderId}
            type="time"
            className="input max-w-40"
            value={reminderTime}
            onChange={(event) => setReminderTime(event.target.value)}
            aria-invalid={Boolean(fieldErrors.reminderTime)}
            aria-describedby={
              fieldErrors.reminderTime
                ? `${reminderId}-error`
                : `${reminderId}-hint`
            }
          />
        </FormField>
      </form>
    </Dialog>
  )
}
