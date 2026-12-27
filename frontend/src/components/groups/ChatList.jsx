import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { SearchBox } from '../ui/Table'
import { initials, plural } from '../../utils/format'
import { groupStage } from '../../utils/rotation'

const ORDER = { active: 0, pending: 1, completed: 2, cancelled: 3 }

/** Searchable list of the member's group chats, active groups first. */
const ChatList = ({ groups, activeId }) => {
  const [search, setSearch] = useState('')

  const sorted = groups
    .filter((g) => g.name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => (ORDER[a.status] ?? 9) - (ORDER[b.status] ?? 9))

  return (
    <>
      <div className="px-4 pb-3 flex">
        <SearchBox label="Search chats" value={search} onChange={setSearch} />
      </div>
      {sorted.length === 0 ? (
        <p className="px-4 py-3 text-ink-soft">No chats match “{search}”.</p>
      ) : (
        <ul className="flex-1 min-h-0 overflow-y-auto px-2 pb-4">
          {sorted.map((group) => {
            const active = group._id === activeId
            return (
              <li key={group._id}>
                <Link
                  to={`/groups/${group._id}/chat`}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-3 px-2 py-2.5 rounded-lg ${active ? 'bg-primary-50' : 'hover:bg-wash'}`}
                >
                  <span className="w-10 h-10 rounded-full bg-primary-100 text-primary-800 text-sm font-bold flex items-center justify-center flex-shrink-0">
                    {initials(group.name)}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink truncate">{group.name}</span>
                    <span className="block text-sm text-ink-soft truncate">
                      {group.status === 'active' ? plural(group.members?.length ?? 0, 'member') : groupStage(group)}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

/** Fills the screen below the phone top bar and above the tab bar; full height on desktop. */
export const ChatFrame = ({ list, children, showListOnPhone }) => (
  <div className="flex h-[calc(100dvh-7.5rem)] md:h-dvh">
    <div className={`${showListOnPhone ? 'flex' : 'hidden'} lg:flex flex-col w-full lg:w-[300px] flex-shrink-0 min-h-0 lg:border-r border-line`}>
      <h1 className="px-4 pt-6 lg:pt-10 pb-4 text-[26px] leading-tight font-bold text-ink">Chats</h1>
      {list}
    </div>
    <div className={`${showListOnPhone ? 'hidden lg:flex' : 'flex'} flex-1 min-w-0 min-h-0 flex-col`}>{children}</div>
  </div>
)

export default ChatList
