import React from 'react'
import { timeAgo } from '../../../utils/format'

// user_suspended → User suspended
const actionLabel = (type = '') => {
  const words = type.replace(/_/g, ' ').replace(/\bkyc\b/, 'KYC')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

// The API falls back to raw JSON when an entry has no written description
const readable = (activity) => {
  const text = activity.description
  return text && text !== activity.type && !/^[[{]/.test(text) ? text : null
}

/** Latest admin actions as ruled rows. */
export default function RecentActivityCard({ activities }) {
  if (activities.length === 0) {
    return <p className="py-3 border-t border-line text-ink-soft">Admin actions will show here.</p>
  }

  return (
    <ul className="border-t border-line">
      {activities.map((activity, index) => (
        <li key={activity._id || index} className="flex items-baseline justify-between gap-6 py-3 border-b border-line">
          <div className="min-w-0">
            <p className="font-semibold text-ink break-words">{readable(activity) || actionLabel(activity.type)}</p>
            <p className="text-sm text-ink-soft">
              {readable(activity) && `${actionLabel(activity.type)} by `}
              {!readable(activity) && 'By '}
              {activity.adminName || 'Unknown'}
            </p>
          </div>
          <p className="text-sm text-ink-soft whitespace-nowrap">{timeAgo(activity.timestamp)}</p>
        </li>
      ))}
    </ul>
  )
}
