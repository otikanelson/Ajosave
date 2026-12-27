import React from 'react'
import { Link } from 'react-router-dom'
import { RotationStrip } from './Rotation'
import { naira, frequencyText, shortDate } from '../../utils/format'
import { groupStage, myStanding, isMyTurn } from '../../utils/rotation'

/** One group as a ruled row: name and stage, its rotation, the amount and when it is due. */
const GroupRow = ({ group, user }) => {
  const standing = myStanding(group, user)

  return (
    <li className="border-b border-line">
      <Link
        to={`/groups/${group._id}`}
        className="group grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_176px_132px] items-center gap-x-6 gap-y-3 py-4 -mx-3 px-3 rounded-lg hover:bg-wash"
      >
        <div className="min-w-0">
          <p className="font-bold text-ink truncate">{group.name}</p>
          <p className="text-sm text-ink-soft">
            {groupStage(group)}
            {standing && <span className={isMyTurn(group, user) ? 'font-semibold text-primary-700' : ''}>, {standing[0].toLowerCase() + standing.slice(1)}</span>}
          </p>
        </div>
        <div className="order-last col-span-2 sm:order-none sm:col-span-1">
          <RotationStrip group={group} user={user} className="max-w-none sm:max-w-[176px]" />
        </div>
        <div className="text-right">
          <p className="font-bold text-ink">{naira(group.contributionAmount)}</p>
          <p className="text-sm text-ink-soft">
            {group.status === 'active' && group.nextContribution ? `due ${shortDate(group.nextContribution)}` : frequencyText(group.frequency)}
          </p>
        </div>
      </Link>
    </li>
  )
}

export default GroupRow
