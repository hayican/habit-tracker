import { IconSprout } from './icons.jsx'

export default function EmptyState({
  icon: Icon = IconSprout,
  title,
  description,
  children,
}) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-dashed border-line bg-surface/60 px-5 py-10 text-center sm:px-8 sm:py-12">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-brand">
        <Icon className="h-7 w-7" />
      </span>
      <h2 className="mt-4 text-xl text-ink sm:text-2xl">{title}</h2>
      {description ? (
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
          {description}
        </p>
      ) : null}
      {children ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {children}
        </div>
      ) : null}
    </div>
  )
}
