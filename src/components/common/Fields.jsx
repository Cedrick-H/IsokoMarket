export function Field({ label, hint, error, children, className = '' }) {
  return (
    <div className={className}>
      {label && <label className="label">{label}</label>}
      {children}
      {hint && !error && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  )
}

export const Input = ({ label, hint, error, className = '', ...p }) => (
  <Field label={label} hint={hint} error={error} className={className}><input className="input" {...p} /></Field>
)
export const Textarea = ({ label, hint, error, className = '', rows = 3, ...p }) => (
  <Field label={label} hint={hint} error={error} className={className}><textarea rows={rows} className="input" {...p} /></Field>
)
export const Select = ({ label, hint, error, className = '', children, ...p }) => (
  <Field label={label} hint={hint} error={error} className={className}><select className="input" {...p}>{children}</select></Field>
)
export const Checkbox = ({ label, className = '', ...p }) => (
  <label className={`flex cursor-pointer items-center gap-2 text-sm font-medium ${className}`}>
    <input type="checkbox" className="h-4 w-4 rounded border-gray-300 text-brand focus:ring-brand" {...p} />{label}
  </label>
)
