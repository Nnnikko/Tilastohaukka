import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { housingPriceDataset } from '../adapters/pxweb'
import { PxWebDatasetAdapter } from '../adapters/types'

function serializeFilters(filters: Record<string, string[]>) {
  const sortedKeys = Object.keys(filters).sort()
  return JSON.stringify(sortedKeys.reduce((acc, key) => ({ ...acc, [key]: filters[key] }), {}), null, 0)
}

export function useDataset(adapter: PxWebDatasetAdapter, filters?: Record<string, string[]>, enabled = true) {
  const queryFilters = useMemo(() => filters ?? adapter.defaultFilters, [filters, adapter.defaultFilters])
  const queryKey = useMemo(
    () => ['dataset', adapter.datasetId, adapter.language, serializeFilters(queryFilters)],
    [adapter.datasetId, adapter.language, queryFilters]
  )

  return useQuery({
    queryKey,
    queryFn: () => {
      console.log('[useDataset] fetching dataset', adapter.datasetId, queryFilters)
      return adapter.fetchDataset(queryFilters)
    },
    staleTime: 1000 * 60 * 30,
    enabled
  })
}

export function useHousingPriceDataset() {
  return useDataset(housingPriceDataset)
}
