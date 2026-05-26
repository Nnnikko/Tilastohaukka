import React, { useMemo } from 'react'
import { useReactTable, getCoreRowModel, getSortedRowModel, getPaginationRowModel, ColumnDef, CellContext, flexRender } from '@tanstack/react-table'
import { Dataset } from '../adapters/types'

interface DataTableProps {
  data: Dataset | undefined
  isLoading: boolean
  isError: boolean
  error: Error | null
}

export default function DataTable({ data, isLoading, isError, error }: DataTableProps) {
  if (isLoading) {
    return <div>Ladataan...</div>
  }

  if (isError) {
    return <div>Virhe: {error?.message ?? 'Tuntematon virhe'}</div>
  }

  if (!data) {
    return <div>Ei dataa</div>
  }

  const labelMaps = useMemo(() => {
    const map: Record<string, Record<string, string>> = {}
    data.dimensions.forEach((dimension) => {
      map[dimension.id] = dimension.values.reduce((acc, value) => {
        acc[value.code] = value.label
        return acc
      }, {} as Record<string, string>)
    })
    return map
  }, [data.dimensions])

  const rows = useMemo(
    () =>
      data.observations.map((observation, index) => {
        const coords: Record<string, string | number | null> = {}
        Object.entries(observation.coords).forEach(([dimensionId, code]) => {
          coords[dimensionId] = labelMaps[dimensionId]?.[code] ?? code
        })

        return {
          id: index,
          ...coords,
          value: observation.value
        }
      }),
    [data.observations, labelMaps]
  )

  const columns: ColumnDef<typeof rows[number]>[] = useMemo(
    () => [
      ...data.dimensions.map((dimension) => ({
        accessorKey: dimension.id,
        header: dimension.label,
        cell: ({ getValue }: CellContext<typeof rows[number], unknown>) => String(getValue())
      })),
      {
        accessorKey: 'value',
        header: 'Arvo',
        cell: ({ getValue }: CellContext<typeof rows[number], unknown>) => {
          const value = getValue() as number | null
          return value === null || value === undefined ? '–' : String(value)
        }
      }
    ],
    [data.dimensions]
  )

  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 20 } }
  })

  return (
    <div>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '16px' }}>
        <thead>
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <th
                  key={header.id}
                  style={{
                    padding: '8px',
                    borderBottom: '1px solid #ccc',
                    textAlign: 'left',
                    cursor: header.column.getCanSort() ? 'pointer' : 'default'
                  }}
                  onClick={header.column.getToggleSortingHandler()}
                >
                  {flexRender(header.column.columnDef.header, header.getContext())}
                  {{ asc: ' ▲', desc: ' ▼' }[header.column.getIsSorted() as string] ?? null}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id}>
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} style={{ padding: '8px', borderBottom: '1px solid #eee' }}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
        <span>
          Sivu {table.getState().pagination.pageIndex + 1} / {table.getPageCount()}
        </span>
        <div>
          <button
            type="button"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            style={{ marginRight: '8px' }}
          >
            Prev
          </button>
          <button
            type="button"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  )
}
