import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'

const ToastCtx = createContext(null)
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const remove = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const push = useCallback((type, message) => {
    const id = Math.random().toString(36).slice(2)
    setToasts((t) => [...t.slice(-3), { id, type, message }])
    setTimeout(() => remove(id), type === 'error' ? 6000 : 3500)
  }, [remove])
  const api = useMemo(() => ({
    success: (m) => push('success', m), error: (m) => push('error', m), info: (m) => push('info', m),
  }), [push])
  const icons = { success: CheckCircle2, error: AlertCircle, info: Info }
  const tones = { success: 'border-brand text-brand-dark', error: 'border-red-500 text-red-700', info: 'border-blue-500 text-blue-700' }
  return (
    <ToastCtx.Provider value={api}>
      {children}
      <div className="fixed bottom-4 left-1/2 z-[100] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2 sm:left-auto sm:right-4 sm:translate-x-0" role="status" aria-live="polite">
        {toasts.map((t) => {
          const Icon = icons[t.type]
          return (
            <div key={t.id} className={`flex animate-fadeUp items-start gap-3 rounded-xl border-l-4 bg-white p-3 text-sm shadow-lift ${tones[t.type]}`}>
              <Icon size={18} className="mt-0.5 shrink-0" />
              <p className="flex-1 text-ink">{t.message}</p>
              <button onClick={() => remove(t.id)} aria-label="Dismiss" className="text-gray-400 hover:text-gray-700"><X size={16} /></button>
            </div>
          )
        })}
      </div>
    </ToastCtx.Provider>
  )
}
