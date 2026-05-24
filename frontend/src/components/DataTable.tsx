import React from 'react'
import { useReactTable, getCoreRowModel, getSortedRowModel, getPaginationRowModel, ColumnDef, flexRender } from '@tanstack/react-table'
import { Dataset, Observation } from '../adapters/types'

interface DataTableProps {
  data: Dataset | undefined
  isLoading: boolean
  isError: boolean
  error: Error | null
}

function getValueLabel(dataset: Dataset, dimensionId: string, code: string) {
  const dimension = dataset.dimensions.find((d) => d.id === dimensionId)
  return dimension?.values.find((value) => value.code === code)?.label ?? code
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

  const rows = data.observations.map((observation, index) => ({
    id: index,
    ...observation.coords,
    value: observation.value
  }))

  const columns: ColumnDef<typeof rows[number]>[] = [
    ...data.dimensions.map((dimension) => ({
      accessorKey: dimension.id,
      header: dimension.label,
      cell: ({ getValue }) => {
        const code = String(getValue())
        return getValueLabel(data, dimension.id, code)
      }
    })),
    {
      accessorKey: 'value',
      header: 'Arvo',
      cell: ({ getValue }) => {
        const value = getValue() as number | null
        return value === null || value === undefined ? '–' : String(value)
      }
    }
  ]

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
