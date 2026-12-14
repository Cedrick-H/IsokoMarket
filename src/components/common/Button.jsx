import { Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'

const variants = { primary: 'btn-primary', yellow: 'btn-yellow', outline: 'btn-outline', ghost: 'btn-ghost', danger: 'btn-danger' }

export default function Button({ variant = 'primary', size, loading, to, className = '', children, ...props }) {
  const cls = `btn ${variants[variant]} ${size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : ''} ${className}`
  if (to) return <Link to={to} className={cls} {...props}>{children}</Link>
  return (
    <button className={cls} disabled={loading || props.disabled} {...props}>
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  )
}
