import React from 'react'
import { Search } from 'lucide-react'
import Button from './Button'

/** Ruled table. columns: [{ key, label, className, render(row) }] */
const Table = ({ columns, rows, rowKey = (row) => row._id, label, busy }) => (
  <div className={`overflow-x-auto transition-opacity ${busy ? 'opacity-50' : ''}`}>
    <table className="w-full text-left text-[15px]" aria-label={label} aria-busy={busy}>
      <thead>
        <tr className="border-b border-line-strong">
          {columns.map((column) => (
            <th key={column.key} scope="col" className={`py-2.5 pr-6 last:pr-0 text-sm font-semibold text-ink-soft whitespace-nowrap ${column.className || ''}`}>
              {column.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={rowKey(row)} className="border-b border-line hover:bg-wash">
            {columns.map((column) => (
              <td key={column.key} className={`py-3 pr-6 last:pr-0 align-baseline ${column.className || ''}`}>{column.render(row)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

export const SearchBox = ({ value, onChange, label }) => (
  <div className="relative flex-1 min-w-0 max-w-md">
    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft" aria-hidden="true" />
    <input
      type="search"
      aria-label={label}
      placeholder={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full h-11 pl-9 pr-3 rounded-lg border border-line-strong bg-white text-[15px] text-ink placeholder:text-ink-soft focus:outline-none focus:border-primary-600 focus:ring-1 focus:ring-primary-600"
    />
  </div>
)

export const Pager = ({ page, pageSize, total, busy, onPage }) => {
  const pages = Math.ceil(total / pageSize)
  if (pages <= 1) return null
  const from = (page - 1) * pageSize + 1
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
      <p className="text-ink-soft">{from} to {Math.min(total, page * pageSize)} of {total.toLocaleString()}</p>
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" disabled={page === 1 || busy} onClick={() => onPage(page - 1)}>Previous</Button>
        <Button size="sm" variant="secondary" disabled={page >= pages || busy} onClick={() => onPage(page + 1)}>Next</Button>
      </div>
    </div>
  )
}

export default Table
