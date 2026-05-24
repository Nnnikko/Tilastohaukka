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

export interface Dataset {
  id: string
  title: string
  dimensions: Dimension[]
  observations: Observation[]
  meta: {
    source: string
    fetchedAt: number
    language: string
  }
}

export interface QueryParams {
  datasetId: string
  dimensionFilters: Record<string, string[]>
  language?: string
}

export type FetchDatasetFn = (params: QueryParams) => Promise<Dataset>
