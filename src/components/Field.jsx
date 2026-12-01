export function FormField({ id, label, error, hint, optional, children }) {
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
        {optional ? (
          <span className="ml-1 font-normal text-muted">(opsional)</span>
        ) : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export function Switch({ id, label, description, checked, onChange }) {
  const labelId = `${id}-label`
  const descriptionId = `${id}-description`

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <span id={labelId} className="text-sm font-semibold text-ink">
          {label}
        </span>
        <button
          id={id}
          type="button"
          role="switch"
          aria-checked={checked}
          aria-labelledby={labelId}
          aria-describedby={description ? descriptionId : undefined}
          onClick={() => onChange(!checked)}
          className="inline-flex h-11 w-14 shrink-0 items-center justify-center"
        >
          <span
            aria-hidden="true"
            className={`flex h-7 w-12 items-center rounded-full border transition-colors ${
              checked ? 'border-brand bg-brand' : 'border-line bg-[#e9e4d8]'
            }`}
          >
            <span
              className={`ml-0.5 h-5 w-5 rounded-full bg-surface shadow-sm transition-transform ${
                checked ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </span>
        </button>
      </div>
      {description ? (
        <p id={descriptionId} className="mt-1 text-sm leading-relaxed text-muted">
          {description}
        </p>
      ) : null}
    </div>
  )
}

export function Spinner({ className = '' }) {
  return <span className={`spinner ${className}`} aria-hidden="true" />
}
