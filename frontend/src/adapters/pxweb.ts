import { Dataset, Dimension, DimensionValue, Observation, QueryParams } from './types'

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

function getDimensionValues(dimension: any): DimensionValue[] {
  const category = dimension.category
  const index = category.index
  const labels = category.label

  const codes = Object.keys(index)
  const sortedCodes = codes.sort((a, b) => index[a] - index[b])

  return sortedCodes.map((code) => ({
    code,
    label: String(labels[code] ?? code)
  }))
}

export function normalizePxWeb(raw: unknown, datasetId: string): Dataset {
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
  const observations: Observation[] = []

  const strides = sizes.map((_, idx) => {
    return sizes.slice(idx + 1).reduce((acc, current) => acc * current, 1)
  })

  for (let i = 0; i < total; i += 1) {
    const coords: Record<string, string> = {}

    ids.forEach((dimensionId, dimIndex) => {
      const stride = strides[dimIndex]
      const position = Math.floor(i / stride) % sizes[dimIndex]
      const dimension = dimensionSource[dimensionId]
      const indexMap = dimension.category.index ?? {}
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
      language: 'fi'
    }
  }
}

export async function fetchDataset(params: QueryParams): Promise<Dataset> {
  const language = params.language ?? 'fi'
  const encodedPath = params.datasetId
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')
  const url = `/api/proxy/pxweb/${encodeURIComponent(language)}/${encodedPath}`
  const body = buildPxWebQuery(params.dimensionFilters)

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch dataset: ${response.status} ${response.statusText} ${url}`)
  }

  const raw = await response.json()
  return normalizePxWeb(raw, params.datasetId)
}

export const HOUSING_PRICE_DATASET: QueryParams = {
  datasetId: 'StatFin/ashi/statfin_ashi_pxt_12dg.px',
  language: 'fi',
  dimensionFilters: {
    Vuosi: ['2019', '2020', '2021', '2022', '2023'],
    Alue: ['091-1', '049-1', '837-1'],
    Tiedot: ['keskihinta_uudet']
  }
}

/*
 * ADDING A SECOND DATASET:
 * 1. Define a new QueryParams constant in this file (like HOUSING_PRICE_DATASET)
 * 2. Create a new convenience hook in hooks/useDataset.ts
 * 3. Create a new page or add a route that uses the new hook
 * 4. The normalizePxWeb function is reusable — no changes needed
 *
 * ADDING A SECOND DATA SOURCE (e.g. SYKE OGC API):
 * 1. Create adapters/syke.ts — export fetchDataset(params: QueryParams): Promise<Dataset>
 * 2. Add a proxy route in backend/src/server.ts for the SYKE endpoint
 * 3. The Dataset type, DataTable, and ChartPanel work without modification
 * 4. Do NOT create an adapter registry. Import the adapter directly where needed.
 */
