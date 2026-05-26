import React, { useMemo } from 'react'
import ReactECharts from 'echarts-for-react'
import { Dataset } from '../adapters/types'

interface ChartPanelProps {
  data: Dataset | undefined
  isLoading: boolean
  isError: boolean
}

export default function ChartPanel({ data, isLoading, isError }: ChartPanelProps) {
  if (isLoading) {
    return <div>Ladataan...</div>
  }

  if (isError) {
    return <div>Virhe datan latauksessa</div>
  }

  if (!data) {
    return null
  }

  const labelLookup = useMemo(() => {
    return data.dimensions.reduce((lookup, dimension) => {
      lookup[dimension.id] = dimension.values.reduce((acc, value) => {
        acc[value.code] = value.label
        return acc
      }, {} as Record<string, string>)
      return lookup
    }, {} as Record<string, Record<string, string>>)
  }, [data.dimensions])

  const [firstDimension, secondDimension] = data.dimensions
  const xLabels = useMemo(() => firstDimension?.values.map((value) => value.label) ?? [], [firstDimension])

  if (!data.dimensions.length) {
    return null
  }

  const series = useMemo(() => {
    if (data.dimensions.length < 2 || !secondDimension) {
      const singleData = data.observations.filter((obs) => obs.value !== null).map((obs) => obs.value ?? 0)
      return [
        {
          name: data.title,
          type: 'bar' as const,
          data: singleData
        }
      ]
    }

    const grouped = new Map<string, Record<string, number | null>>()

    data.observations.forEach((obs) => {
      const secondCode = obs.coords[secondDimension.id]
      const xCode = obs.coords[firstDimension.id]
      const xLabel = labelLookup[firstDimension.id]?.[xCode] ?? xCode
      const pointMap = grouped.get(secondCode) ?? {}
      pointMap[xLabel] = obs.value
      grouped.set(secondCode, pointMap)
    })

    return Array.from(grouped.entries()).map(([code, points]) => ({
      name: labelLookup[secondDimension.id]?.[code] ?? code,
      type: 'bar' as const,
      data: xLabels.map((label) => (points[label] ?? null))
    }))
  }, [data.dimensions, data.observations, firstDimension, secondDimension, labelLookup, xLabels])

  const option = {
    title: {
      text: data.title
    },
    tooltip: {
      trigger: 'axis'
    },
    legend: {
      type: 'scroll'
    },
    xAxis: {
      type: 'category',
      data: xLabels
    },
    yAxis: {
      type: 'value'
    },
    series
  }

  return <ReactECharts option={option} style={{ height: '400px', width: '100%' }} />
}
