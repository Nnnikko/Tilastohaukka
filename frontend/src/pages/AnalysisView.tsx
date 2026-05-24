import React, { useState } from 'react'
import { useHousingPriceDataset } from '../hooks/useDataset'
import DataTable from '../components/DataTable'
import ChartPanel from '../components/ChartPanel'

export default function AnalysisView() {
  const params = new URLSearchParams(window.location.search)
  const initialView = params.get('view') === 'chart' ? 'chart' : 'table'
  const [view, setView] = useState<'table' | 'chart'>(initialView)

  const datasetQuery = useHousingPriceDataset()
  const { data, isLoading, isError, error } = datasetQuery

  const updateView = (newView: 'table' | 'chart') => {
    const url = new URL(window.location.href)
    url.searchParams.set('view', newView)
    window.history.pushState({}, '', url)
    setView(newView)
  }

  return (
    <div style={{ padding: '24px', fontFamily: 'system-ui, sans-serif' }}>
      <h1>Asuntojen hintatilastot</h1>
      {data ? (
        <p>Viimeksi haettu: {new Date(data.meta.fetchedAt).toLocaleString('fi-FI')}</p>
      ) : (
        <p>Haetaan dataa...</p>
      )}

      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
        <button
          type="button"
          onClick={() => updateView('table')}
          style={{
            padding: '10px 16px',
            background: view === 'table' ? '#1976d2' : '#eee',
            color: view === 'table' ? '#fff' : '#000',
            border: 'none',
            cursor: 'pointer'
          }}
        >
          Taulukko
        </button>
        <button
          type="button"
          onClick={() => updateView('chart')}
          style={{
            padding: '10px 16px',
            background: view === 'chart' ? '#1976d2' : '#eee',
            color: view === 'chart' ? '#fff' : '#000',
            border: 'none',
            cursor: 'pointer'
          }}
        >
          Kaavio
        </button>
      </div>

      {view === 'table' ? (
        <DataTable data={data} isLoading={isLoading} isError={isError} error={error as Error | null} />
      ) : (
        <ChartPanel data={data} isLoading={isLoading} isError={isError} />
      )}
    </div>
  )
}
