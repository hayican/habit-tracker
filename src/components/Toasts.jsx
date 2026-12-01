import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { IconAlert, IconCheck, IconInfo, IconX } from './icons.jsx'

const ToastContext = createContext(() => {})

let nextToastId = 0

const tones = {
  success: {
    className: 'border-brand/20 bg-brand-soft text-brand-strong',
    icon: IconCheck,
  },
  error: {
    className: 'border-danger/25 bg-danger-soft text-danger',
    icon: IconAlert,
  },
  info: {
    className: 'border-line bg-surface text-ink',
    icon: IconInfo,
  },
}

export function ToastProvider({ children, sessionKey = null }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())
  const sessionRef = useRef(sessionKey)

  useLayoutEffect(() => {
    if (sessionRef.current === sessionKey) return
    sessionRef.current = sessionKey
    timers.current.forEach((timer) => window.clearTimeout(timer))
    timers.current.clear()
    setToasts([])
  }, [sessionKey])

  const dismiss = useCallback((id) => {
    const timer = timers.current.get(id)
    if (timer) {
      window.clearTimeout(timer)
      timers.current.delete(id)
    }
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const push = useCallback(
    (message, tone = 'success') => {
      const id = ++nextToastId
      setToasts((current) => [...current.slice(-2), { id, message, tone }])
      const timer = window.setTimeout(() => dismiss(id), 4500)
      timers.current.set(id, timer)
    },
    [dismiss],
  )

  useEffect(() => {
    const activeTimers = timers.current
    return () => {
      activeTimers.forEach((timer) => window.clearTimeout(timer))
      activeTimers.clear()
    }
  }, [])

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-40 flex flex-col items-center gap-2 px-4 sm:bottom-6"
      >
        {toasts.map((toast) => {
          const tone = tones[toast.tone] ?? tones.info
          const ToneIcon = tone.icon
          return (
            <div
              key={toast.id}
              role={toast.tone === 'error' ? 'alert' : 'status'}
              className={`toast-item pointer-events-none flex w-full max-w-md items-start gap-3 rounded-2xl border px-4 py-3 text-sm shadow-lg ${tone.className}`}
            >
              <ToneIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <p className="min-w-0 flex-1 leading-snug">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                className="pointer-events-auto -mr-1 -mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full opacity-70 hover:bg-black/5 hover:opacity-100"
                aria-label="Tutup notifikasi"
              >
                <IconX className="h-4 w-4" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
