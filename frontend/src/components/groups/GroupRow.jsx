import React from 'react'
import { Link } from 'react-router-dom'
import { RotationStrip } from './Rotation'
import { capitalise, initials, naira, frequencyText, shortDate } from '../../utils/format'
import { groupStage, myStanding, isMyTurn } from '../../utils/rotation'

/** One group as a tile: name and stage, the amount and when it is due, its rotation. */
const GroupRow = ({ group, user }) => {
  const standing = myStanding(group, user)
  return (
    <li>
      <Link to={`/groups/${group._id}`} className="flex flex-col gap-3 h-full p-4 rounded-[14px] bg-wash hover:bg-primary-100 transition-colors">
        <span className="flex items-center gap-3">
          <span className="flex items-center justify-center flex-shrink-0 w-[42px] h-[42px] rounded-full bg-white text-primary-700 font-semibold" aria-hidden="true">{initials(group.name)}</span>
          <span className="flex-1 min-w-0">
            <span className="block font-medium text-ink truncate">{group.name}</span>
            <span className="block text-xs text-ink-soft">{groupStage(group)}</span>
          </span>
          <span className="text-right whitespace-nowrap">
            <span className="block font-semibold text-ink">{naira(group.contributionAmount)}</span>
            <span className="block text-xs text-ink-soft">
              {group.status === 'active' && group.nextContribution ? `Due ${shortDate(group.nextContribution)}` : capitalise(frequencyText(group.frequency))}
            </span>
          </span>
        </span>
        <RotationStrip group={group} user={user} />
        {standing && <span className={`text-xs ${isMyTurn(group, user) ? 'font-medium text-primary-600' : 'text-ink-soft'}`}>{standing}</span>}
      </Link>
    </li>
  )
}

/** Tiles under each other on phones, side by side when there is room */
export const GroupList = ({ groups, user, columns = 'sm:grid-cols-2' }) => (
  <ul className={`grid grid-cols-1 ${columns} gap-2.5`}>
    {groups.map((group) => <GroupRow key={group._id} group={group} user={user} />)}
  </ul>
)

export default GroupRow
