import { useQuery } from '@tanstack/react-query'
import { fetchDataset, HOUSING_PRICE_DATASET } from '../adapters/pxweb'
import { QueryParams } from '../adapters/types'

export function useDataset(params: QueryParams) {
  return useQuery({
    queryKey: ['dataset', params.datasetId, params.language, params.dimensionFilters],
    queryFn: () => fetchDataset(params),
    staleTime: 1000 * 60 * 30,
    enabled: true
  })
}

export function useHousingPriceDataset() {
  return useDataset(HOUSING_PRICE_DATASET)
}
