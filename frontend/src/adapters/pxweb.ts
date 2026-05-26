import {
  Dataset,
  DatasetMetadata,
  Dimension,
  DimensionValue,
  PxWebDatasetAdapter,
  PxWebDatasetConfig,
  QueryParams
} from './types'

const PROXY_BASE = '/api/proxy/pxweb'

function encodeDatasetId(datasetId: string) {
  return datasetId.split('/').map((segment) => encodeURIComponent(segment)).join('/')
}

export function buildPxWebQuery(filters: Record<string, string[]>): object {
  const query = Object.entries(filters).map(([code, values]) => ({
    code,
    selection: {
      filter: 'item',
      values
    }
  }))

  return {
    query,
    response: {
      format: 'JSON-stat2'
    }
  }
}

function parseDimensionValues(values: any[], labels: any[]): DimensionValue[] {
  return values.map((code, index) => ({
    code: String(code),
    label: String(labels?.[index] ?? code)
  }))
}

function getDimensionValues(dimension: any): DimensionValue[] {
  const category = dimension.category
  const index = category?.index ?? {}
  const labels = category?.label ?? {}

  const codes = Object.keys(index)
  const sortedCodes = codes.sort((a, b) => index[a] - index[b])

  return sortedCodes.map((code) => ({
    code,
    label: String(labels[code] ?? code)
  }))
}

const MAX_OBSERVATION_COUNT = 20000

function normalizePxWeb(raw: unknown, datasetId: string, language: string): Dataset {
  const data = raw as any
  const title = String(data.label ?? datasetId)
  const ids: string[] = Array.isArray(data.id) ? data.id : []
  const sizes: number[] = Array.isArray(data.size) ? data.size : []
  const dimensionSource = data.dimension ?? {}
  const values: Array<number | null> = Array.isArray(data.value) ? data.value : []

  const dimensions: Dimension[] = ids.map((id) => {
    const dimension = dimensionSource[id]
    return {
      id,
      label: String(dimension?.label ?? id),
      values: getDimensionValues(dimension)
    }
  })

  const total = sizes.reduce((acc, current) => acc * current, 1)
  console.log('[pxweb] normalizePxWeb totalObservations=', total, 'datasetId=', datasetId)
  if (total > MAX_OBSERVATION_COUNT) {
    throw new Error(`Dataset result too large (${total} observations). Narrow the filters.`)
  }

  const observations: Dataset['observations'] = []

  const strides = sizes.map((_, idx) => {
    return sizes.slice(idx + 1).reduce((acc, current) => acc * current, 1)
  })

  for (let i = 0; i < total; i += 1) {
    const coords: Record<string, string> = {}

    ids.forEach((dimensionId, dimIndex) => {
      const stride = strides[dimIndex]
      const position = Math.floor(i / stride) % sizes[dimIndex]
      const dimension = dimensionSource[dimensionId]
      const indexMap = dimension.category?.index ?? {}
      const codeAtPosition = Object.keys(indexMap).find((code) => indexMap[code] === position)
      coords[dimensionId] = codeAtPosition ?? String(position)
    })

    observations.push({
      coords,
      value: values[i] === null ? null : Number(values[i])
    })
  }

  return {
    id: datasetId,
    title,
    dimensions,
    observations,
    meta: {
      source: 'pxweb',
      fetchedAt: Date.now(),
      language
    }
  }
}

function normalizePxWebMetadata(raw: unknown, datasetId: string, language: string): DatasetMetadata {
  const data = raw as any
  const title = String(data.title ?? datasetId)
  const variables = Array.isArray(data.variables) ? data.variables : []

  const dimensions: Dimension[] = variables.map((variable: any) => ({
    id: String(variable.code ?? ''),
    label: String(variable.text ?? variable.code ?? ''),
    values: parseDimensionValues(variable.values ?? [], variable.valueTexts ?? [])
  }))

  return {
    id: datasetId,
    title,
    dimensions,
    meta: {
      source: 'pxweb',
      fetchedAt: Date.now(),
      language
    }
  }
}

async function fetchProxyJson(url: string, options?: RequestInit): Promise<any> {
  const response = await fetch(url, options)
  if (!response.ok) {
    throw new Error(`Proxy request failed: ${response.status} ${response.statusText} ${url}`)
  }
  return response.json()
}

export function createPxWebDataset(config: PxWebDatasetConfig): PxWebDatasetAdapter {
  const language = config.language ?? 'fi'
  const encodedDatasetId = encodeDatasetId(config.datasetId)
  const datasetUrl = `${PROXY_BASE}/${encodeURIComponent(language)}/${encodedDatasetId}`

  const adapter: PxWebDatasetAdapter = {
    datasetId: config.datasetId,
    language,
    defaultFilters: config.defaultFilters,

    buildQuery(filters: Record<string, string[]>) {
      return buildPxWebQuery(filters)
    },

    async fetchMetadata() {
      console.log('[pxweb] fetchMetadata', config.datasetId, language)
      const raw = await fetchProxyJson(datasetUrl)
      return normalizePxWebMetadata(raw, config.datasetId, language)
    },

    async fetchDataset(filters = config.defaultFilters) {
      console.log('[pxweb] fetchDataset', config.datasetId, { filters })
      const body = adapter.buildQuery(filters)
      const raw = await fetchProxyJson(datasetUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      })
      return normalizePxWeb(raw, config.datasetId, language)
    },

    async getBaseDataset() {
      return adapter.fetchDataset(config.defaultFilters)
    }
  }

  return adapter
}

export const housingPriceDataset = createPxWebDataset({
  datasetId: 'StatFin/ashi/statfin_ashi_pxt_12dg.px',
  language: 'fi',
  defaultFilters: {
    Vuosi: ['2019', '2020', '2021', '2022', '2023'],
    Alue: ['091-1', '049-1', '837-1'],
    Tiedot: ['keskihinta_uudet']
  }
})

export async function fetchDataset(params: QueryParams): Promise<Dataset> {
  return createPxWebDataset({
    datasetId: params.datasetId,
    language: params.language,
    defaultFilters: params.dimensionFilters
  }).fetchDataset(params.dimensionFilters)
}

/*
 * ADDING A SECOND DATASET:
 * 1. Call createPxWebDataset() with a new config object
 * 2. Create a new convenience hook in hooks/useDataset.ts
 * 3. Use the new adapter in a new page or view
 * 4. normalizePxWeb and normalizePxWebMetadata are reusable across datasets
 *
 * ADDING A SECOND DATA SOURCE (e.g. SYKE OGC API):
 * 1. Create adapters/syke.ts — export createSykeDataset(config)
 * 2. Add a matching proxy route in backend/src/server.ts for the SYKE endpoint
 * 3. The Dataset type, DataTable, and ChartPanel work without modification
 * 4. Do NOT create an adapter registry. Import the adapter directly where needed.
 */
