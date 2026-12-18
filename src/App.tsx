import { HashRouter, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import type { State } from './lib/state'
import { StoreProvider } from './lib/store'
import { CaseDetail } from './pages/CaseDetail'
import { Dashboard } from './pages/Dashboard'
import { NewCase } from './pages/NewCase'
import { Queue } from './pages/Queue'

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="cases" element={<Queue />} />
        <Route path="cases/new" element={<NewCase />} />
        <Route path="cases/:id" element={<CaseDetail />} />
        <Route path="*" element={<Dashboard />} />
      </Route>
    </Routes>
  )
}

// Hash routing keeps deep links working on GitHub Pages, which has no SPA fallback.
export default function App({ initialState }: { initialState?: State }) {
  return (
    <StoreProvider initialState={initialState}>
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </StoreProvider>
  )
}
