import { useCallback, useEffect, useRef, useState } from 'react'

/** Run an async loader and track loading / error / data. Re-runs when deps change. */
export default function useAsync(fn, deps = [], { immediate = true } = {}) {
  const [state, setState] = useState({ data: null, loading: immediate, error: null })
  const alive = useRef(true)
  const run = useCallback(async (...args) => {
    setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const data = await fn(...args)
      if (alive.current) setState({ data, loading: false, error: null })
      return data
    } catch (e) {
      if (alive.current) setState((s) => ({ ...s, loading: false, error: e.message || 'Something went wrong' }))
      return null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(() => {
    alive.current = true
    if (immediate) run()
    return () => { alive.current = false }
  }, [run, immediate])
  return { ...state, reload: run, setData: (data) => setState((s) => ({ ...s, data })) }
}
