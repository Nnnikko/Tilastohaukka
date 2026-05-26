export interface DimensionValue {
  code: string
  label: string
}

export interface Dimension {
  id: string
  label: string
  values: DimensionValue[]
}

export interface Observation {
  coords: Record<string, string>
  value: number | null
}

export interface DatasetMetadata {
  id: string
  title: string
  dimensions: Dimension[]
  meta: {
    source: string
    fetchedAt: number
    language: string
  }
}

export interface Dataset extends DatasetMetadata {
  observations: Observation[]
}

export interface QueryParams {
  datasetId: string
  dimensionFilters: Record<string, string[]>
  language?: string
}

export interface PxWebDatasetConfig {
  datasetId: string
  language?: string
  defaultFilters: Record<string, string[]>
}

export interface PxWebDatasetAdapter {
  datasetId: string
  language: string
  defaultFilters: Record<string, string[]>
  fetchMetadata(): Promise<DatasetMetadata>
  fetchDataset(filters?: Record<string, string[]>): Promise<Dataset>
  getBaseDataset(): Promise<Dataset>
  buildQuery(filters: Record<string, string[]>): object
}

export type FetchDatasetFn = (params: QueryParams) => Promise<Dataset>
