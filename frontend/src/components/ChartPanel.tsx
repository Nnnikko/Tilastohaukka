import React from 'react'
import ReactECharts from 'echarts-for-react'
import { Dataset } from '../adapters/types'

interface ChartPanelProps {
  data: Dataset | undefined
  isLoading: boolean
  isError: boolean
}

function getLabel(dataset: Dataset, dimensionId: string, code: string) {
  const dimension = dataset.dimensions.find((d) => d.id === dimensionId)
  return dimension?.values.find((value) => value.code === code)?.label ?? code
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

  const [firstDimension, secondDimension] = data.dimensions
  const xLabels = firstDimension?.values.map((value) => value.label) ?? []

  if (!data.dimensions.length) {
    return null
  }

  let series = [] as Array<{ name: string; type: 'bar'; data: Array<number | null> }>

  if (data.dimensions.length < 2 || !secondDimension) {
    const singleData = data.observations
      .filter((obs) => obs.value !== null)
      .map((obs) => obs.value ?? 0)

    series = [
      {
        name: data.title,
        type: 'bar',
        data: singleData
      }
    ]
  } else {
    const grouped = new Map<string, Array<{ x: string; value: number | null }>>()

    data.observations.forEach((obs) => {
      const secondCode = obs.coords[secondDimension.id]
      const xCode = obs.coords[firstDimension.id]
      const xLabel = getLabel(data, firstDimension.id, xCode)
      const values = grouped.get(secondCode) ?? []
      values.push({ x: xLabel, value: obs.value })
      grouped.set(secondCode, values)
    })

    series = Array.from(grouped.entries()).map(([code, points]) => {
      const dataPoints = xLabels.map((label) => {
        const point = points.find((item) => item.x === label)
        return point?.value ?? null
      })
      return {
        name: getLabel(data, secondDimension.id, code),
        type: 'bar' as const,
        data: dataPoints
      }
    })
  }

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
