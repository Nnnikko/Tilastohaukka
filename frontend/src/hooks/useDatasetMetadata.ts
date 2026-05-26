import { useQuery } from '@tanstack/react-query'
import { DatasetMetadata, PxWebDatasetAdapter } from '../adapters/types'

export function useDatasetMetadata(adapter: PxWebDatasetAdapter) {
  return useQuery<DatasetMetadata, Error>({
    queryKey: ['datasetMetadata', adapter.datasetId, adapter.language],
    queryFn: () => adapter.fetchMetadata(),
    staleTime: 1000 * 60 * 60,
    refetchOnWindowFocus: false
  })
}
