import { AlertTriangle, Inbox, Loader2 } from 'lucide-react'

export const Spinner = ({ className = '' }) => <Loader2 className={`animate-spin text-brand ${className}`} />

export function PageLoader() {
  return <div className="flex min-h-[40vh] items-center justify-center"><Spinner size={32} /></div>
}

export function Skeleton({ className = '' }) { return <div className={`skeleton ${className}`} /> }

export function ProductGridSkeleton({ count = 8 }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card overflow-hidden p-0">
          <Skeleton className="aspect-square rounded-none" />
          <div className="space-y-2 p-3"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-4 w-1/2" /><Skeleton className="h-9 w-full" /></div>
        </div>
      ))}
    </div>
  )
}

export function EmptyState({ icon: Icon = Inbox, title, text, action }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-14 text-center">
      <div className="mb-4 rounded-full bg-brand/10 p-4 text-brand"><Icon size={32} /></div>
      <h3 className="text-lg font-bold">{title}</h3>
      {text && <p className="mt-1 text-sm text-gray-600">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="mx-auto my-8 flex max-w-lg flex-col items-center rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
      <AlertTriangle className="mb-2 text-red-600" />
      <p className="text-sm font-medium text-red-800">{message || 'Something went wrong.'}</p>
      {onRetry && <button onClick={onRetry} className="btn btn-outline btn-sm mt-4">Try again</button>}
    </div>
  )
}

export const FormError = ({ children }) =>
  children ? <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{children}</p> : null
