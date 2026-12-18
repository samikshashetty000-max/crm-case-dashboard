import { createContext, useContext, useEffect, useReducer, useState, type ReactNode } from 'react'
import { loadState, reducer, STORAGE_KEY, type Action, type State } from './state'

interface StoreValue {
  state: State
  dispatch: (action: Action) => void
  now: number
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children, initialState }: { children: ReactNode; initialState?: State }) {
  const [state, dispatch] = useReducer(reducer, initialState, (init) => init ?? loadState())
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Storage full or blocked (private mode): the app still works in memory.
    }
  }, [state])

  return <StoreContext.Provider value={{ state, dispatch, now }}>{children}</StoreContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore(): StoreValue {
  const value = useContext(StoreContext)
  if (!value) throw new Error('useStore must be used inside <StoreProvider>')
  return value
}
