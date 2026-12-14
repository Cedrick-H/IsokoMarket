import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error, info) { console.error('UI error:', error, info) }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <h1 className="text-2xl font-extrabold text-brand-dark">Something went wrong</h1>
        <p className="mt-2 max-w-md text-sm text-gray-600">We hit an unexpected problem. Please reload the page. If it keeps happening, contact us.</p>
        <button className="btn btn-primary mt-6" onClick={() => { this.setState({ error: null }); window.location.reload() }}>Reload page</button>
      </div>
    )
  }
}
