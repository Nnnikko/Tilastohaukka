import React from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from './lib/queryClient'
import AnalysisView from './pages/AnalysisView'
import ErrorBoundary from './components/ErrorBoundary'

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        <AnalysisView />
      </ErrorBoundary>
    </QueryClientProvider>
  )
}
