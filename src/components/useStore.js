import { useEffect, useState } from 'react'
import { getState, subscribe } from '../lib/habitStore.js'

/**
 * Re-render the calling component after every committed store mutation.
 * The lib is the source of truth; this hook only bridges it to React.
 */
export function useAppState() {
  const [state, setState] = useState(() => getState())

  useEffect(() => {
    setState(getState())
    const unsubscribe = subscribe(() => setState(getState()))
    return unsubscribe
  }, [])

  return state
}
