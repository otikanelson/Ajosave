import React from 'react'
import { Check, X } from 'lucide-react'
import { shortDate } from '../../utils/format'
import { memberIndex, turnDate } from '../../utils/rotation'

/**
 * The rotation, drawn like the thrift card an ajo collector ticks off:
 * one box per member in turn order, ticked once that member has collected.
 */

const seatState = (group, index) => {
  if (group.status === 'completed') return 'completed'
  return group.membersList?.[index]?.status || 'open'
}

/** Columns that leave the fewest empty boxes in the last row: 8 members make two rows of 4, not 7 and 1. */
const columnsFor = (count, max) => {
  if (count <= max && (count <= 3 || max > 4)) return count
  const min = Math.max(3, max - 3)
  let best = max
  for (let c = max; c >= min; c--) {
    const blanks = (n) => (n - (count % n)) % n
    if (blanks(c) < blanks(best)) best = c
  }
  return best
}

/** Full card with names and dates. */
export const RotationCard = ({ group, user, size = 'full' }) => {
  const seats = Array.from({ length: group.maxMembers }, (_, i) => i)
  const mine = memberIndex(group, user)
  const compact = size === 'mini' || group.maxMembers > 24
  return (
    <div className="rounded-[10px] border border-primary-200 overflow-hidden bg-white">
    <ol
      aria-label="Turn order"
      style={compact ? (group.maxMembers <= 24 ? { gridTemplateColumns: `repeat(${Math.min(7, group.maxMembers)}, minmax(0, 1fr))` } : undefined) : { '--cols': columnsFor(group.maxMembers, 4), '--cols-sm': columnsFor(group.maxMembers, 7) }}
      className={`grid -mb-px -mr-px ${compact
        ? 'grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))]'
        : 'grid-cols-[repeat(var(--cols),minmax(0,1fr))] sm:grid-cols-[repeat(var(--cols-sm),minmax(0,1fr))]'}`}
    >
      {seats.map((i) => {
        const member = group.membersList?.[i]
        const state = seatState(group, i)
        const isMe = i === mine
        const current = state === 'current'
        const done = state === 'completed'
        const missed = state === 'missed'
        const date = turnDate(group, i)
        const name = isMe ? 'You' : member?.name?.split(' ')[0]

        const note = done ? 'Collected'
          : current ? 'This round'
          : missed ? 'Missed'
          : member ? (date ? shortDate(date) : '')
          : ''

        return (
          <li
            key={i}
            aria-current={current ? 'step' : undefined}
            title={member?.name}
            className={`relative -ml-px -mt-px border border-primary-200 ${compact ? 'h-11 px-1.5 py-1' : 'min-h-[84px] px-2.5 py-2 flex flex-col'} ${
              current ? 'bg-primary-600 text-white border-primary-600 z-[1]' : done ? 'bg-primary-50' : 'bg-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-[13px] font-medium ${current ? 'text-white' : 'text-ink-soft'}`}>{i + 1}</span>
              {done && <Check className="w-4 h-4 text-primary-600" strokeWidth={3} aria-label="Collected" />}
              {missed && <X className="w-4 h-4 text-bad" strokeWidth={3} aria-label="Missed" />}
            </div>
            {compact
              ? isMe && <span className={`block text-[11px] font-semibold leading-none ${current ? '' : 'text-primary-700'}`}>You</span>
              : (
                <div className="mt-auto min-w-0">
                  <p className={`truncate text-sm leading-tight ${isMe ? 'font-semibold' : 'font-medium'} ${member ? '' : 'font-normal text-ink-soft'}`}>
                    {name || 'Open'}
                  </p>
                  <p className={`truncate text-[13px] leading-snug min-h-[18px] ${current ? 'text-white' : missed ? 'text-bad' : 'text-ink-soft'}`}>{note}</p>
                </div>
              )}
            {isMe && !current && <span className="absolute inset-x-0 bottom-0 h-[3px] bg-primary-600" aria-hidden="true" />}
          </li>
        )
      })}
    </ol>
    </div>
  )
}

/** The same card shrunk to fit a list row. The words beside it carry the meaning. */
export const RotationStrip = ({ group, user, className = '' }) => {
  const mine = memberIndex(group, user)
  const fine = group.maxMembers > 16
  return (
    <span className={`flex h-2.5 w-full ${fine ? 'gap-px' : 'gap-1'} ${className}`} aria-hidden="true">
      {Array.from({ length: group.maxMembers }, (_, i) => {
        const state = seatState(group, i)
        return (
          <span
            key={i}
            className={`relative flex-1 min-w-0 rounded overflow-hidden ${
              state === 'current' ? 'bg-primary-600' : state === 'completed' ? 'bg-primary-300' : 'bg-[#DCE3EE]'
            }`}
          >
            {i === mine && state !== 'current' && <span className="absolute inset-x-0 bottom-0 h-1 bg-primary-600" />}
          </span>
        )
      })}
    </span>
  )
}
