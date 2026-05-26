import React, { useEffect, useMemo, useState } from 'react'
import { useDataset } from '../hooks/useDataset'
import { useDatasetMetadata } from '../hooks/useDatasetMetadata'
import { housingPriceDataset } from '../adapters/pxweb'
import DataTable from '../components/DataTable'
import ChartPanel from '../components/ChartPanel'

export default function AnalysisView() {
  const params = new URLSearchParams(window.location.search)
  const initialView = params.get('view') === 'chart' ? 'chart' : 'table'
  const [view, setView] = useState<'table' | 'chart'>(initialView)
  const [draftFilters, setDraftFilters] = useState<Record<string, string[]>>(housingPriceDataset.defaultFilters)
  const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>(housingPriceDataset.defaultFilters)
  const [expandedDimensions, setExpandedDimensions] = useState<Record<string, boolean>>({})

  const metadataQuery = useDatasetMetadata(housingPriceDataset)
  const { data: metadata, isLoading: isMetadataLoading, isError: isMetadataError, error: metadataError } = metadataQuery

  const datasetQuery = useDataset(housingPriceDataset, activeFilters, Boolean(metadata))
  const { data, isLoading, isError, error } = datasetQuery

  useEffect(() => {
    if (!metadata) {
      return
    }

    setDraftFilters((prev) => {
      const next = { ...prev }
      let updated = false

      metadata.dimensions.forEach((dimension) => {
        if (!next[dimension.id] || next[dimension.id].length === 0) {
          next[dimension.id] = housingPriceDataset.defaultFilters[dimension.id] ?? [dimension.values[0]?.code ?? '']
          updated = true
        }
      })

      return updated ? next : prev
    })
  }, [metadata])

  const updateView = (newView: 'table' | 'chart') => {
    const url = new URL(window.location.href)
    url.searchParams.set('view', newView)
    window.history.pushState({}, '', url)
    setView(newView)
  }

  const handleFilterChange = (dimensionId: string, values: string[]) => {
    setDraftFilters((prev) => ({ ...prev, [dimensionId]: values }))
  }

  const applyFilters = () => {
    console.log('[AnalysisView] applyFilters', draftFilters)
    setActiveFilters(draftFilters)
  }

  const areFiltersEqual = (left: Record<string, string[]>, right: Record<string, string[]>) => {
    const leftKeys = Object.keys(left).sort()
    const rightKeys = Object.keys(right).sort()
    if (leftKeys.length !== rightKeys.length) return false
    return leftKeys.every((key, index) => {
      const rightKey = rightKeys[index]
      if (key !== rightKey) return false
      const leftValues = left[key] ?? []
      const rightValues = right[rightKey] ?? []
      return leftValues.length === rightValues.length && leftValues.every((value, idx) => value === rightValues[idx])
    })
  }

  const isApplyDisabled = useMemo(() => areFiltersEqual(draftFilters, activeFilters), [draftFilters, activeFilters])

  const MAX_FILTER_OPTIONS = 25

  return (
    <div style={{ padding: '24px', fontFamily: 'system-ui, sans-serif' }}>
      <h1>Asuntojen hintatilastot</h1>

      {metadata ? (
        <p>Viimeksi haettu: {new Date(data?.meta.fetchedAt ?? metadata.meta.fetchedAt).toLocaleString('fi-FI')}</p>
      ) : (
        <p>Haetaan dataa...</p>
      )}

      <section style={{ marginBottom: '24px', padding: '16px', border: '1px solid #ddd', borderRadius: '8px' }}>
        <h2>Suodattimet</h2>

        {isMetadataLoading && <p>Ladataan suodattimia...</p>}
        {isMetadataError && <p>Virhe suodattimien latauksessa: {metadataError?.message}</p>}

        {metadata && (
          <div style={{ display: 'grid', gap: '16px' }}>
            {metadata.dimensions.map((dimension) => {
              const expanded = expandedDimensions[dimension.id] ?? false
              const valuesToShow = expanded ? dimension.values : dimension.values.slice(0, MAX_FILTER_OPTIONS)
              const showExpand = dimension.values.length > MAX_FILTER_OPTIONS

              return (
                <div key={dimension.id}>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: 600 }}>
                    {dimension.label}
                  </label>
                  <select
                    multiple
                    size={Math.min(8, valuesToShow.length)}
                    value={draftFilters[dimension.id] ?? []}
                    onChange={(event) => {
                      const selected = Array.from(event.target.selectedOptions, (option) => option.value)
                      handleFilterChange(dimension.id, selected)
                    }}
                    style={{ width: '100%' }}
                  >
                    {valuesToShow.map((value) => (
                      <option key={value.code} value={value.code}>
                        {value.label}
                      </option>
                    ))}
                  </select>
                  {showExpand && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedDimensions((prev) => ({
                          ...prev,
                          [dimension.id]: !expanded
                        }))
                      }
                      style={{ marginTop: '8px', fontSize: '0.9rem' }}
                    >
                      {expanded ? 'Näytä vähemmän' : `Näytä kaikki (${dimension.values.length})`}
                    </button>
                  )}
                </div>
              )
            })}

            <button
              type="button"
              onClick={applyFilters}
              disabled={isApplyDisabled}
              style={{
                padding: '10px 16px',
                background: isApplyDisabled ? '#ccc' : '#1976d2',
                color: '#fff',
                border: 'none',
                cursor: isApplyDisabled ? 'not-allowed' : 'pointer'
              }}
            >
              Hae data
            </button>
          </div>
        )}
      </section>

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
