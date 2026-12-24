import { useMemo, useState } from 'react'
import { TableCell, TableSortLabel } from '@mui/material'

interface Active { key: string; dir: 'asc' | 'desc' }

/** What a sortable table remembers: which column, and which way. Click: ascending, again: descending, again: back to normal. */
export interface SortState {
  sort: Active | null
  param: string | undefined     // "key,dir" for the server, or undefined for the normal order
  toggle: (key: string) => void
}

export function useSort(onChange?: () => void): SortState {
  const [sort, setSort] = useState<Active | null>(null)
  const toggle = (key: string) => {
    setSort((prev) => (!prev || prev.key !== key ? { key, dir: 'asc' } : prev.dir === 'asc' ? { key, dir: 'desc' } : null))
    onChange?.()
  }
  return { sort, param: sort ? `${sort.key},${sort.dir}` : undefined, toggle }
}

/** A column heading that sorts when clicked. */
export function SortCell({ k, s, align, children }: {
  k: string
  s: SortState
  align?: 'left' | 'right' | 'center'
  children: React.ReactNode
}) {
  const active = s.sort?.key === k
  return (
    <TableCell align={align} sortDirection={active && s.sort ? s.sort.dir : false} sx={{ whiteSpace: 'nowrap' }}>
      <TableSortLabel
        active={active}
        direction={active && s.sort ? s.sort.dir : 'asc'}
        onClick={() => s.toggle(k)}
        sx={align === 'right' ? { flexDirection: 'row-reverse' } : undefined}
      >
        {children}
      </TableSortLabel>
    </TableCell>
  )
}

type Cell = string | number | boolean | null | undefined

/** For short lists that are fully loaded (users, shops, reports): sorts the rows on screen. */
export function useLocalSort<T>(rows: T[], columns: Record<string, (row: T) => Cell>): { rows: T[]; s: SortState } {
  const s = useSort()
  const sorted = useMemo(() => {
    const get = s.sort ? columns[s.sort.key] : undefined
    if (!s.sort || !get) return rows
    const dir = s.sort.dir === 'asc' ? 1 : -1
    return [...rows].sort((a, b) => {
      const x = get(a)
      const y = get(b)
      if (x == null || x === '') return y == null || y === '' ? 0 : 1      // empty cells always last
      if (y == null || y === '') return -1
      if (typeof x === 'number' && typeof y === 'number') return (x - y) * dir
      return String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: 'base' }) * dir
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, s.sort])
  return { rows: sorted, s }
}
